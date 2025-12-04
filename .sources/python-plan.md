Summary of what these changes accomplish
- Introduces a streaming /runs endpoint (SSE) in src/server/index.ts that spawns a Python subprocess to run a Claude Code agent.
- Adds a Python bridge script src/server/claude-agent.py that uses claude-code-sdk to drive the agent and stream JSON messages over stdout.
- Provides environment scaffolding (.env.sample and a richer .env.example) and local CLAUDE settings.

This is a solid direction for bridging the Express server to Claude Code’s agent tooling while the TS SDK is unavailable.

Critical issues to address
1) Import-time CLI detection in claude-code-sdk will still fail
- Problem: from claude_code_sdk import ... at top-level likely triggers import-time checks that look for a CLI on PATH (e.g., checking claude/claude-code via shutil.which). Your current approach sets CLAUDE_CODE_BIN in the subprocess env, but the SDK probably doesn’t consult it during import-time detection.
- Impact: You can get “Claude Code not found. Install with: npm install -g @anthropic-ai/claude-code” even when CLAUDE_CODE_BIN is set.
- Fix:
  - Ensure the CLI directory is on PATH before importing claude_code_sdk (in the Python process), and delay importing the SDK until after PATH is patched.
  - Also set PYTHONUNBUFFERED to ensure reliable streaming.

2) Misuse of internal SubprocessCLITransport
- You import claude_code_sdk._internal.transport.subprocess_cli.SubprocessCLITransport and instantiate it as SubprocessCLITransport(cli_path=...), but you noted the constructor signature is (self, prompt, options, cli_path=None). Passing only cli_path is incorrect and will break.
- Recommendation: Avoid internal APIs entirely. Patch PATH and use the public query(...) API. If you must use SubprocessCLITransport, pass prompt and options as required, but this is fragile and more likely to break with updates.

3) Hard-coded local CLI path in server
- In src/server/index.ts you hard-code CLAUDE_CODE_BIN: '/Users/ben/.claude/local/claude', which makes the service non-portable and conflicts with your .env.example intent.
- Fix: Respect process.env.CLAUDE_CODE_BIN and, if set, prepend its directory to PATH for the Python subprocess. Do not hardcode.

4) Overly strict API key gating in /runs
- The server currently requires ANTHROPIC_API_KEY. That prevents CLI-authenticated flows (where the CLI holds auth) from running.
- Fix: Allow either an API key or a configured CLI path. If neither is present, return a configuration error. Pass through ANTHROPIC_API_KEY if set, but don’t require it.

5) SSE parsing can drop partial JSON lines
- stdout.on('data') splits on '\n' and attempts JSON.parse per line. The stream may split a JSON object across chunks, causing parse errors and data loss.
- Fix: Add a buffer accumulator to carry incomplete lines across data events.

6) CORS origin hardcoded
- CORS origin is hardcoded to http://localhost:3000 while .env.sample defines FRONTEND_URL. This will surprise deployers.
- Fix: Use process.env.FRONTEND_URL with a safe default.

7) Security exposure from agent tools
- The agent is allowed to run Bash, Write, WebSearch, etc. With a public-facing server, this is a serious risk.
- Short term: restrict allowed_tools to a minimum or gate by server-side policy; longer term: sandbox executions.

Minor improvements
- Spawn Python with -u or set PYTHONUNBUFFERED=1 to guarantee unbuffered stdout.
- Clearer typing for pythonProcess (ChildProcessWithoutNullStreams) improves readability.
- Send keep-alive comments on SSE every 15s to keep proxies from closing idle connections.
- Forward stderr messages as SSE “log” or “error” events even if hasResponded is true (use a distinct event type to not confuse clients).
- Remove unused imports in claude-agent.py (AssistantMessage, TextBlock).
- Consider closing the SSE after an explicit completion message to reduce reliance on child process exit.

What’s done well
- Good separation of concerns (Node for HTTP/SSE, Python for agent).
- SSE headers and client disconnect handling are set up properly and the Python process is terminated on disconnect.
- The Python script uses flush=True to support streaming.
- .env.example is comprehensive and documents options/helpful defaults.

Proposed concrete fixes (server)
Replace the env setup and SSE parsing in src/server/index.ts with the following adjustments:

- Use FRONTEND_URL env.
- Don’t require ANTHROPIC_API_KEY if CLAUDE_CODE_BIN is set or CLI is on PATH.
- Patch PATH for the Python subprocess if CLAUDE_CODE_BIN is provided.
- Spawn python3 -u and set PYTHONUNBUFFERED.
- Buffer stdout lines.

Example patch (illustrative):

// CORS
app.use(cors({
  origin: process.env.FRONTEND_URL || 'http://localhost:3000',
  credentials: true,
}))

// ...

app.post('/runs', async (req, res) => {
  const { systemPrompt, instructions, userPrompt } = req.body

  if (!systemPrompt || !userPrompt) {
    return res.status(400).json({ error: 'Missing required fields: systemPrompt and userPrompt are required' })
  }

  // Validate configuration: allow either API key or CLI
  const hasApiKey = !!process.env.ANTHROPIC_API_KEY
  const cliBin = process.env.CLAUDE_CODE_BIN
  if (!hasApiKey && !cliBin) {
    return res.status(500).json({
      error: 'Server configuration error: set ANTHROPIC_API_KEY or CLAUDE_CODE_BIN',
    })
  }

  res.writeHead(200, {
    'Content-Type': 'text/event-stream; charset=utf-8',
    'Cache-Control': 'no-cache, no-transform',
    'Connection': 'keep-alive',
    'X-Accel-Buffering': 'no',
  })
  res.flushHeaders?.()

  const keepAlive = setInterval(() => {
    res.write(':\n\n') // comment to keep connection alive
  }, 15000)

  let pythonProcess: import('child_process').ChildProcessWithoutNullStreams | null = null
  let hasResponded = false

  req.on('close', () => {
    clearInterval(keepAlive)
    if (pythonProcess) pythonProcess.kill('SIGTERM')
  })

  try {
    const __filename = fileURLToPath(import.meta.url)
    const __dirname = path.dirname(__filename)
    const pythonScriptPath = path.join(__dirname, 'claude-agent.py')

    const env = { ...process.env, PYTHONUNBUFFERED: '1' }

    // If CLI path provided, export it and prepend its directory to PATH
    if (cliBin) {
      env.CLAUDE_CODE_BIN = cliBin
      const cliDir = path.dirname(cliBin)
      env.PATH = `${cliDir}:${env.PATH || ''}`
    }

    pythonProcess = spawn('python3', ['-u', pythonScriptPath], { env })

    // Send input to Python
    pythonProcess.stdin.write(JSON.stringify({ userPrompt, systemPrompt, instructions }))
    pythonProcess.stdin.end()

    // Robust stdout line buffering
    let buffer = ''
    pythonProcess.stdout.on('data', (chunk) => {
      hasResponded = true
      buffer += chunk.toString()
      const lines = buffer.split('\n')
      buffer = lines.pop() || ''
      for (const line of lines) {
        const trimmed = line.trim()
        if (!trimmed) continue
        try {
          const message = JSON.parse(trimmed)
          res.write(`data: ${JSON.stringify(message)}\n\n`)
        } catch {
          // forward as log line if not valid JSON
          res.write(`event: log\ndata: ${JSON.stringify({ line: trimmed })}\n\n`)
        }
      }
    })

    pythonProcess.stderr.on('data', (data) => {
      const msg = data.toString()
      // always forward stderr as "log" to aid debugging
      res.write(`event: stderr\ndata: ${JSON.stringify({ stderr: msg })}\n\n`)
      if (!hasResponded) {
        res.write(`data: ${JSON.stringify({ type: 'error', error: `Python error: ${msg}` })}\n\n`)
      }
    })

    pythonProcess.on('close', (code) => {
      clearInterval(keepAlive)
      if (buffer.trim()) {
        try {
          const message = JSON.parse(buffer)
          res.write(`data: ${JSON.stringify(message)}\n\n`)
        } catch {
          res.write(`event: log\ndata: ${JSON.stringify({ line: buffer.trim() })}\n\n`)
        }
      }
      if (code !== 0 && !hasResponded) {
        res.write(`data: ${JSON.stringify({ type: 'error', error: `Python process failed with exit code ${code}` })}\n\n`)
      }
      res.end()
    })

    pythonProcess.on('error', (error) => {
      clearInterval(keepAlive)
      if (!hasResponded) {
        res.write(`data: ${JSON.stringify({ type: 'error', error: `Failed to start Python agent: ${error.message}` })}\n\n`)
      }
      res.end()
    })
  } catch (error) {
    clearInterval(keepAlive)
    if (!res.headersSent) {
      return res.status(500).json({ error: 'Failed to process request' })
    }
    res.write(`data: ${JSON.stringify({ type: 'error', error: error instanceof Error ? error.message : 'Unknown error' })}\n\n`)
    res.end()
  }
})

Proposed concrete fixes (Python)
Restructure src/server/claude-agent.py to:
- Prepend the CLI’s directory to PATH if CLAUDE_CODE_BIN is set.
- Import claude_code_sdk only after PATH is patched.
- Avoid internal API usage; rely on query and default transport.

Example:

#!/usr/bin/env python3
import asyncio
import json
import sys
import os

def ensure_cli_on_path():
    cli_path = os.environ.get('CLAUDE_CODE_BIN')
    if cli_path and os.path.isfile(cli_path):
        cli_dir = os.path.dirname(cli_path)
        # Prepend to PATH so SDK import-time checks can find the CLI
        os.environ['PATH'] = f"{cli_dir}:{os.environ.get('PATH', '')}"
        return cli_path
    return None

async def handle_request(user_prompt, system_prompt, instructions=None):
    try:
        from claude_code_sdk import query, ClaudeCodeOptions  # import after PATH setup
    except Exception as e:
        print(json.dumps({"type": "error", "error": f"Failed to import claude_code_sdk: {e}"}), flush=True)
        return

    # SDK options
    max_turns = int(os.environ.get('CLAUDE_MAX_TURNS', '1'))
    options = ClaudeCodeOptions(
        system_prompt=system_prompt,
        append_system_prompt=instructions if instructions else None,
        max_turns=max_turns,
        allowed_tools=["Read", "Write", "Bash", "Grep", "Edit"]  # consider removing WebSearch unless configured
    )

    try:
        async for message in query(prompt=user_prompt, options=options):
            if hasattr(message, "model_dump"):
                payload = message.model_dump()
            else:
                payload = {"type": type(message).__name__, "content": str(message)}
            print(json.dumps(payload), flush=True)
    except Exception as e:
        print(json.dumps({"type": "error", "error": str(e)}), flush=True)

async def main():
    # Ensure CLI path is visible to import-time checks
    ensure_cli_on_path()

    try:
        data = sys.stdin.read()
        input_data = json.loads(data)
    except json.JSONDecodeError as e:
        print(json.dumps({"type": "error", "error": f"Invalid JSON input: {e}"}), flush=True)
        return

    user_prompt = input_data.get("userPrompt", "")
    system_prompt = input_data.get("systemPrompt", "You are a helpful assistant")
    instructions = input_data.get("instructions")

    await handle_request(user_prompt, system_prompt, instructions)

if __name__ == "__main__":
    # Make sure Python buffers don’t interfere with streaming (also use -u in spawn)
    os.environ.setdefault("PYTHONUNBUFFERED", "1")
    asyncio.run(main())

Alternative approach (if SDK remains brittle)
If the SDK still fails due to import-time checks:
- Call the CLI directly from Node (or Python) with JSON streaming flags and parse STDOUT.
- Pros: Avoids SDK import-time coupling. Direct control over CLI path and flags. No Python layer required unless you prefer it.
- Cons: You lose the Python SDK’s object model; need to encode options (system prompt, allowed tools, turns) via CLI flags. You’ll need to confirm CLI syntax (e.g., --system-prompt, --max-turns, --allowed-tools, --json-stream).

Hidden env/config to look for
- CLAUDE_CODE_BIN is a good guess, but the SDK’s import-time may not consult it. Patching PATH is typically how such SDKs find CLIs (via which).
- Check if the SDK honors CLAUDE_CODE_CLI, CLAUDE_CODE_PATH, or CLAUDE_CLI_BIN (no guarantees). Since you observed constructor cli_path, PATH patching is the safest approach.

Potential regressions and side effects
- Removing strict API key requirement changes behavior for users who relied on the 500 guard. Document the new behavior: either API key or CLI path is accepted.
- Buffering stdout and sending stderr to SSE adds more output; ensure the UI tolerates “event: stderr/log” messages or filter them client-side.

Missing test coverage
- Unit test the /runs endpoint with:
  - CLI-only configuration (no ANTHROPIC_API_KEY, valid CLAUDE_CODE_BIN) to verify import and stream.
  - API-key-enabled configuration.
  - Invalid JSON from Python to verify robust SSE error handling.
  - Large outputs to ensure chunk buffering works.
- Integration tests that simulate client disconnect, verifying the Python process is terminated.

Acknowledgements
- Good use of SSE and subprocess orchestration.
- Clean separation of responsibilities.
- Helpful .env.example with model and runtime tuning tips.

Next steps
1) Apply the PATH-patching and lazy-import changes to claude-agent.py and the env/CLI handling changes in index.ts.
2) Verify the CLI binary path is correct (it might be .../bin/claude or .../bin/claude-code). Update .env.example accordingly.
3) Relax API key gating and rely on either API key or CLI path.
4) Improve SSE stdout buffering and add keep-alives.
5) Consider tightening allowed_tools and adding a simple authorization gate on the server to prevent untrusted clients from invoking Bash/Write.

With these changes, the /runs endpoint should be able to locate the CLI reliably, stream agent events via SSE, and avoid the import-time failure you’re seeing.m