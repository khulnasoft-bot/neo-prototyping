import express from 'express'
import cors from 'cors'
import dotenv from 'dotenv'
import { spawn } from 'child_process'
import fs from 'fs'
import path from 'path'
import { randomUUID, createHash } from 'crypto'

dotenv.config()

// Data persistence paths
const DATA_DIR = process.env.DATA_DIR || path.resolve(process.cwd(), 'data')
const RUNS_PATH = process.env.RUNS_PATH || path.join(DATA_DIR, 'runs.jsonl')
const FEEDBACK_PATH = process.env.FEEDBACK_PATH || path.join(DATA_DIR, 'feedback.jsonl')
const AGENTS_PATH = process.env.AGENTS_PATH || path.join(DATA_DIR, 'agents.jsonl')
fs.mkdirSync(DATA_DIR, { recursive: true })

const app = express()
const PORT = process.env.PORT || 3001

const ALLOWED_ORIGINS = (process.env.FRONTEND_URLS || process.env.FRONTEND_URL || 'http://localhost:3000,http://localhost:3002')
  .split(',')
  .map(s => s.trim())
  .filter(Boolean);

app.use(cors({
  origin: (origin, callback) => {
    // Allow server-to-server (no origin) and explicitly allowed local dev origins
    if (!origin) return callback(null, true)
    const allowed = ALLOWED_ORIGINS.includes(origin)
    const localhostOk = /^http:\/\/localhost:\d+$/.test(origin)
    callback(null, allowed || localhostOk)
  },
  credentials: true
}))

app.use(express.json())

// JSONL helpers and utilities
async function appendJsonlTo(filePath: string, record: unknown): Promise<void> {
  const line = JSON.stringify(record) + '\n'
  await fs.promises.appendFile(filePath, line)
}

async function readJsonl(filePath: string): Promise<any[]> {
  try {
    const content = await fs.promises.readFile(filePath, 'utf8')
    return content
      .split('\n')
      .filter(l => l.trim().length > 0)
      .map(l => JSON.parse(l))
  } catch (err: any) {
    if (err.code === 'ENOENT') return []
    throw err
  }
}

async function getRunById(runId: string): Promise<any | null> {
  const runs = await readJsonl(RUNS_PATH)
  for (let i = runs.length - 1; i >= 0; i--) {
    if (runs[i]?.runId === runId) return runs[i]
  }
  return null
}

function computeHash(obj: any): string {
  return createHash('sha256').update(JSON.stringify(obj)).digest('hex')
}

function extractUsedTools(messages: any[]): string[] {
  const names = new Set<string>()
  for (const m of messages) {
    if (!m) continue
    if (m.type === 'tool_use' && m.name) names.add(m.name)
    if ((m).tool?.name) names.add((m).tool.name)
    if ((m).tool_name) names.add((m).tool_name)
  }
  return Array.from(names)
}

// Agents helpers (prototype-simple)
function stableAgentId(name: string): string {
  return createHash('sha256')
    .update(String(name || '').trim().toLowerCase())
    .digest('hex')
}

type Semver = { major: number; minor: number; patch: number }

function parseSemver(v?: string): Semver {
  const [ma = NaN, mi = NaN, pa = NaN] = String(v || '1.0.0')
    .split('.')
    .map(n => parseInt(n, 10))
  return {
    major: Number.isFinite(ma) ? ma : 1,
    minor: Number.isFinite(mi) ? mi : 0,
    patch: Number.isFinite(pa) ? pa : 0,
  }
}

function bumpSemver(base: string, bump: 'major'|'minor'|'patch' = 'patch'): string {
  const s = parseSemver(base)
  if (bump === 'major') return `${s.major + 1}.0.0`
  if (bump === 'minor') return `${s.major}.${s.minor + 1}.0`
  return `${s.major}.${s.minor}.${s.patch + 1}`
}

async function readAgents(): Promise<any[]> {
  const all = await readJsonl(AGENTS_PATH)
  return all.filter((r: any) => r && r.recordType === 'agent')
}

function latestByName(agents: any[]): any[] {
  const byName = new Map<string, any[]>()
  for (const a of agents) {
    const key = String(a.name || '').trim().toLowerCase()
    if (!byName.has(key)) byName.set(key, [])
    byName.get(key)!.push(a)
  }
  const latest: any[] = []
  for (const [, list] of byName) {
    list.sort((a, b) => {
      const at = new Date(a.createdAt || 0).getTime()
      const bt = new Date(b.createdAt || 0).getTime()
      return at - bt
    })
    latest.push(list[list.length - 1])
  }
  return latest
}

// Health endpoints
function healthHandler(_req: express.Request, res: express.Response) {
  res.status(200).json({ status: 'ok', timestamp: new Date().toISOString() })
}
app.get('/health', healthHandler)
app.get('/healthz', healthHandler)

// POST /runs endpoint with SSE streaming
app.post('/runs', async (req, res) => {
  // Extract configuration from request body
  const { agentName, description, systemPrompt, instructions, userPrompt } = req.body

  // Validate required fields
  if (!systemPrompt || !userPrompt) {
    res.status(400).json({ 
      error: 'Missing required fields: systemPrompt and userPrompt are required' 
    })
    return
  }

  // Validate ANTHROPIC_API_KEY is available
  if (!process.env.ANTHROPIC_API_KEY) {
    // Set SSE headers first
    res.writeHead(200, {
      'Content-Type': 'text/event-stream; charset=utf-8',
      'Cache-Control': 'no-cache, no-transform',
      'Connection': 'keep-alive',
      'X-Accel-Buffering': 'no'
    })
    res.flushHeaders?.()
    
    // Send error via SSE
    const errorMessage = {
      type: 'error',
      error: 'API key missing: Please set ANTHROPIC_API_KEY in your .env file'
    }
    res.write(`data: ${JSON.stringify(errorMessage)}\n\n`)
    res.end()
    return
  }

  // Validate CLI is available
  const cliBin = process.env.CLAUDE_CODE_BIN || 'claude'
  
  // Test CLI availability
  try {
    const testProcess = spawn(cliBin, ['--version'], { stdio: 'pipe' })
    testProcess.kill()
  } catch (error) {
    res.status(500).json({
      error: 'Claude CLI not found. Set CLAUDE_CODE_BIN or ensure claude is in PATH'
    })
    return
  }

  // Set SSE headers
  res.writeHead(200, {
    'Content-Type': 'text/event-stream; charset=utf-8',
    'Cache-Control': 'no-cache, no-transform',
    'Connection': 'keep-alive',
    'X-Accel-Buffering': 'no' // Disable nginx buffering if present
  })
  res.flushHeaders?.()

  // Add keep-alive pings every 15 seconds
  const keepAlive = setInterval(() => {
    res.write(': keep-alive\n\n') // comment to keep connection alive
    res.flushHeaders?.()
  }, 15000)

  // Track run metadata and accumulation buffers
  const startedAt = new Date()
  const runId = randomUUID()
  let agentVersionId: string | null = null
  const responseMessages: any[] = []
  const logLines: string[] = []
  const stderrLines: string[] = []

  // Store reference to Claude CLI process for cleanup
  let claudeProcess: any = null
  let hasResponded = false
  let processTimeout: NodeJS.Timeout | null = null

  // Handle client disconnect - but let Claude process finish
  req.on('close', () => {
    console.log('Client disconnected, but allowing Claude process to complete')
    clearInterval(keepAlive)
    // Don't kill Claude process immediately - let it finish naturally
    // This prevents premature termination when curl disconnects early
  })

  try {
    // Build snapshot and emit init SSE
    const snapshot = {
      snapshotVersion: 1,
      runtime: req.body.agentRuntime || 'claude-code',
      agent: { name: agentName, description },
      prompts: { systemPrompt, instructions, userPrompt },
      tools: {
        enabledTools: req.body.toolsSnapshot?.enabledTools || [],
        toolConfigs: req.body.toolsSnapshot?.toolConfigs || {},
        toolsConfig: req.body.toolsConfig || ''
      },
      mcpServers: Array.isArray(req.body.mcpServers) ? req.body.mcpServers : [],
      claudeSettings: req.body.claudeSettings || undefined
    }
    agentVersionId = req.body.agentVersionId || computeHash(snapshot)
    res.write(`data: ${JSON.stringify({ type: 'system', subtype: 'init', runId, agentVersionId, agentId: req.body.agentId || null, agentVersion: req.body.agentVersion || null })}\n\n`)
    res.flushHeaders?.()

    // Emit synthetic user message to make user prompt part of the canonical record
    if (userPrompt && typeof userPrompt === 'string') {
      const userMsg = {
        type: 'user',
        message: {
          role: 'user',
          content: [{ type: 'text', text: userPrompt }]
        }
      }
      responseMessages.push(userMsg)
      res.write(`data: ${JSON.stringify(userMsg)}\n\n`)
      res.flushHeaders?.()
    }

    // Build Claude CLI arguments
    const cliArgs = [
      '--print',
      '--output-format', 'stream-json',
      '--verbose',
      '--allowed-tools', 'Read,Write,Edit,Bash,Grep',
      '--permission-mode', 'plan'
    ]

    // Add system prompt if provided
    if (systemPrompt) {
      cliArgs.push('--append-system-prompt', systemPrompt)
    }

    // Add instructions to system prompt if provided
    if (instructions) {
      const combinedSystemPrompt = systemPrompt ? `${systemPrompt}\n\n${instructions}` : instructions
      cliArgs[cliArgs.indexOf('--append-system-prompt') + 1] = combinedSystemPrompt
    }

    // Add user prompt as the main argument
    cliArgs.push(userPrompt)

    console.log('Spawning Claude CLI with args:', { bin: cliBin, args: cliArgs })

    // Spawn Claude CLI process
    claudeProcess = spawn(cliBin, cliArgs, {
      stdio: ['ignore', 'pipe', 'pipe'],  // ignore stdin since CLI doesn't need it in --print mode
      env: { ...process.env }
    })

    console.log('Claude CLI process spawned, PID:', claudeProcess.pid)

    // Set a timeout for the Claude process (5 minutes)
    processTimeout = setTimeout(() => {
      if (claudeProcess && !hasResponded) {
        console.log('Claude CLI process timed out after 5 minutes')
        const errorMessage = {
          type: 'error',
          error: 'Claude CLI timed out - the request took too long to complete'
        }
        res.write(`data: ${JSON.stringify(errorMessage)}\n\n`)
        claudeProcess.kill('SIGTERM')
      }
    }, 5 * 60 * 1000) // 5 minutes

    // Robust stdout line buffering for CLI JSON stream
    let buffer = ''
    claudeProcess.stdout.on('data', (chunk: Buffer) => {
      hasResponded = true
      buffer += chunk.toString()
      const lines = buffer.split('\n')
      buffer = lines.pop() || ''  // Keep incomplete line in buffer
      
      for (const line of lines) {
        const trimmed = line.trim()
        if (!trimmed) continue
        
        try {
          // Parse CLI JSON message and forward as SSE
          const message = JSON.parse(trimmed)
          responseMessages.push(message)
          res.write(`data: ${JSON.stringify(message)}\n\n`)
          res.flushHeaders?.() // Force flush after each message
          
          // Check for completion (CLI uses different message types)
          if (message.type === 'result' || message.type === 'done' || message.final) {
            console.log('Received completion message, stream will close')
          }
        } catch (parseError) {
          // Forward as log line if not valid JSON
          logLines.push(trimmed)
          res.write(`event: log\ndata: ${JSON.stringify({ line: trimmed })}\n\n`)
          res.flushHeaders?.() // Force flush for log messages too
        }
      }
    })

    // Handle Claude CLI stderr (errors/debug)
    claudeProcess.stderr.on('data', (data: Buffer) => {
      const msg = data.toString()
      console.error('Claude CLI stderr:', msg)
      
      // Check for specific error patterns
      let errorText = `Claude CLI error: ${msg}`
      if (msg.includes('ANTHROPIC_API_KEY') || msg.includes('API key') || msg.includes('authentication')) {
        errorText = 'Invalid or missing ANTHROPIC_API_KEY. Please check your API key in the .env file'
        hasResponded = true // Mark as responded to prevent duplicate errors
        
        // Send error as SSE data event
        const errorMessage = {
          type: 'error',
          error: errorText
        }
        res.write(`data: ${JSON.stringify(errorMessage)}\n\n`)
        res.flushHeaders?.()
      } else {
        // Forward stderr as debug event for other messages
        stderrLines.push(msg)
        res.write(`event: stderr\ndata: ${JSON.stringify({ stderr: msg })}\n\n`)
        res.flushHeaders?.()
        
        if (!hasResponded) {
          const errorMessage = {
            type: 'error',
            error: errorText
          }
          res.write(`data: ${JSON.stringify(errorMessage)}\n\n`)
        }
      }
    })

    // Handle Claude CLI process exit
    claudeProcess.on('close', async (code: number | null) => {
      clearInterval(keepAlive)
      if (processTimeout) clearTimeout(processTimeout)
      console.log(`Claude CLI process exited with code ${code}`)
      
      // Process any remaining buffered output
      if (buffer.trim()) {
        try {
          const message = JSON.parse(buffer)
          responseMessages.push(message)
          res.write(`data: ${JSON.stringify(message)}\n\n`)
        } catch {
          logLines.push(buffer.trim())
          res.write(`event: log\ndata: ${JSON.stringify({ line: buffer.trim() })}\n\n`)
        }
      }
      
      if (code !== 0 && !hasResponded) {
        let errorText = `Claude CLI failed with exit code ${code}`
        
        // Provide specific error messages for common exit codes
        switch(code) {
          case 1:
            errorText = 'Claude CLI error: General failure - check your configuration and API key'
            break
          case 2:
            errorText = 'Claude CLI error: Invalid arguments or configuration'
            break
          case 127:
            errorText = 'Claude CLI error: Command not found - ensure Claude CLI is properly installed'
            break
          case 130:
            errorText = 'Claude CLI error: Process interrupted by user'
            break
        }
        
        const errorMessage = {
          type: 'error',
          error: errorText
        }
        res.write(`data: ${JSON.stringify(errorMessage)}\n\n`)
        res.flushHeaders?.()
      }
      // Persist run record before closing the SSE stream to reduce eventual-consistency window
      try {
        const completedAt = new Date()
        const usedTools = extractUsedTools(responseMessages)
        const runRecord = {
          recordType: 'run',
          runId,
          agentVersionId,
          agentId: req.body.agentId || null,
          agentVersion: req.body.agentVersion || null,
          timestamps: { startedAt: startedAt.toISOString(), completedAt: completedAt.toISOString(), durationMs: completedAt.getTime() - startedAt.getTime() },
          snapshot,
          request: { cli: { bin: cliBin, args: cliArgs }, body: req.body },
          response: { exitCode: code ?? null, messages: responseMessages, stderr: stderrLines, logs: logLines },
          usedTools,
          meta: { env: process.env.NODE_ENV || 'development', pid: claudeProcess?.pid }
        }
        await appendJsonlTo(RUNS_PATH, runRecord)
      } catch (err) {
        console.error('Failed to persist run record:', err)
      }
      res.end()
    })

    // Handle Claude CLI process errors
    claudeProcess.on('error', (error: Error) => {
      clearInterval(keepAlive)
      if (processTimeout) clearTimeout(processTimeout)
      console.error('Failed to start Claude CLI process:', error)
      if (!hasResponded) {
        let errorText = `Failed to start Claude CLI: ${error.message}`
        
        // Provide more helpful error messages for common issues
        if (error.message.includes('ENOENT')) {
          errorText = 'Claude CLI not found. Please ensure claude is installed and in PATH, or set CLAUDE_CODE_BIN environment variable'
        } else if (error.message.includes('EACCES')) {
          errorText = 'Permission denied to execute Claude CLI. Please check file permissions'
        }
        
        const errorMessage = {
          type: 'error',
          error: errorText
        }
        res.write(`data: ${JSON.stringify(errorMessage)}\n\n`)
        res.flushHeaders?.()
      }
      res.end()
    })

  } catch (error) {
    clearInterval(keepAlive)
    console.error('Error in /runs endpoint:', error)
    
    // Send error via SSE if stream is still open
    if (!res.headersSent) {
      res.status(500).json({ error: 'Failed to process request' })
      return
    } else {
      // Send error event via SSE
      const errorMessage = {
        type: 'error',
        error: error instanceof Error ? error.message : 'Unknown error occurred'
      }
      res.write(`data: ${JSON.stringify(errorMessage)}\n\n`)
      res.end()
    }
  }
})

app.get('/runs', async (req, res) => {
  try {
    const limit = Number.parseInt(String(req.query.limit ?? '50'), 10)
    const order = String(req.query.order ?? 'desc')
    const runs = await readJsonl(RUNS_PATH)
    runs.sort((a: any, b: any) => {
      const at = new Date(a?.timestamps?.startedAt || 0).getTime()
      const bt = new Date(b?.timestamps?.startedAt || 0).getTime()
      return at - bt
    })
    if (order === 'desc') runs.reverse()
    const limited = runs.slice(0, Number.isFinite(limit) ? limit : 50)
    const summaries = limited.map((r: any) => ({
      runId: r.runId,
      startedAt: r.timestamps?.startedAt,
      completedAt: r.timestamps?.completedAt,
      durationMs: r.timestamps?.durationMs,
      agentVersionId: r.agentVersionId,
      agentId: r.agentId ?? null,
      agentVersion: r.agentVersion ?? null,
      runtime: r.snapshot?.runtime,
      agentName: r.snapshot?.agent?.name,
      userPrompt: (r.snapshot?.prompts?.userPrompt || '').slice(0, 160),
      hasError: r.response?.exitCode !== 0
    }))
    res.json(summaries)
  } catch (err) {
    console.error('GET /runs failed:', err)
    res.status(500).json({ error: 'Failed to list runs' })
  }
})

// Basic UUID v4 validation helper (non-strict; good enough for IDs we generate)
function isUuidV4(id: string): boolean {
  return /^[0-9a-f]{8}-[0-9a-f]{4}-[1-5][0-9a-f]{3}-[89ab][0-9a-f]{3}-[0-9a-f]{12}$/i.test(id)
}

app.get('/runs/:runId', async (req, res) => {
  try {
    const runId = String(req.params.runId || '')
    if (!isUuidV4(runId)) {
      res.status(400).json({ error: 'Invalid runId' })
      return
    }

    const run = await getRunById(runId)
    if (!run) {
      res.status(404).json({ error: 'Run not found' })
      return
    }
    res.json(run)
  } catch (err) {
    console.error('GET /runs/:runId failed:', err)
    res.status(500).json({ error: 'Failed to fetch run' })
  }
})

app.post('/runs/:runId/feedback', async (req, res) => {
  try {
    const { rating, comment } = req.body || {}
    if (!rating || !['pass','fail'].includes(rating)) {
      res.status(400).json({ error: 'rating must be "pass" or "fail"' })
      return
    }
    const run = await getRunById(req.params.runId)
    if (!run) {
      res.status(404).json({ error: 'Run not found' })
      return
    }
    const record = {
      recordType: 'feedback',
      runId: run.runId,
      agentVersionId: run.agentVersionId,
      timestamp: new Date().toISOString(),
      feedback: { rating, comment: comment || '' },
      run
    }
    await appendJsonlTo(FEEDBACK_PATH, record)
    res.json({ ok: true })
  } catch (err) {
    console.error('POST /runs/:runId/feedback failed:', err)
    res.status(500).json({ error: 'Failed to save feedback' })
  }
})

app.get('/feedback', async (req, res) => {
  try {
    const limit = Number.parseInt(String(req.query.limit ?? '50'), 10)
    const order = String(req.query.order ?? 'desc')
    const filterRunId = req.query.runId ? String(req.query.runId) : null
    let items = await readJsonl(FEEDBACK_PATH)
    if (filterRunId) {
      items = items.filter((r: any) => r.runId === filterRunId)
    }
    items.sort((a: any, b: any) => {
      const at = new Date(a?.timestamp || 0).getTime()
      const bt = new Date(b?.timestamp || 0).getTime()
      return at - bt
    })
    if (order === 'desc') items.reverse()
    const limited = items.slice(0, Number.isFinite(limit) ? limit : 50)
    res.json(limited)
  } catch (err) {
    console.error('GET /feedback failed:', err)
    res.status(500).json({ error: 'Failed to list feedback' })
  }
})

/**
 * Agents API (prototype)
 */

// List agents (latest per name or all versions)
app.get('/agents', async (req, res) => {
  try {
    const all = await readAgents()
    const allVersions = String(req.query.allVersions ?? 'false') === 'true'
    const nameFilter = req.query.name ? String(req.query.name).trim().toLowerCase() : null
    const order = String(req.query.order ?? 'desc')

    let items = all
    if (nameFilter) {
      items = items.filter((a: any) => String(a.name || '').trim().toLowerCase() === nameFilter)
    }

    if (!allVersions) {
      items = latestByName(items)
    }

    items.sort((a: any, b: any) => {
      const at = new Date(a.createdAt || 0).getTime()
      const bt = new Date(b.createdAt || 0).getTime()
      return at - bt
    })
    if (order === 'desc') items.reverse()

    const summaries = items.map((a: any) => ({
      agentId: a.agentId,
      agentVersionId: a.agentVersionId,
      name: a.name,
      version: a.version,
      createdAt: a.createdAt
    }))

    res.json(summaries)
  } catch (err) {
    console.error('GET /agents failed:', err)
    res.status(500).json({ error: 'Failed to list agents' })
  }
})

// Get latest agent by agentId
app.get('/agents/:agentId', async (req, res) => {
  try {
    const all = await readAgents()
    const matches = all.filter((a: any) => a.agentId === req.params.agentId)
    if (!matches.length) {
      res.status(404).json({ error: 'Agent not found' })
      return
    }
    matches.sort((a: any, b: any) => {
      const at = new Date(a.createdAt || 0).getTime()
      const bt = new Date(b.createdAt || 0).getTime()
      return at - bt
    })
    const latest = matches[matches.length - 1]
    res.json(latest)
  } catch (err) {
    console.error('GET /agents/:agentId failed:', err)
    res.status(500).json({ error: 'Failed to fetch agent' })
  }
})

// Get agent by version content hash
app.get('/agents/version/:agentVersionId', async (req, res) => {
  try {
    const all = await readAgents()
    const found = all.find((a: any) => a.agentVersionId === req.params.agentVersionId)
    if (!found) {
      res.status(404).json({ error: 'Agent version not found' })
      return
    }
    res.json(found)
  } catch (err) {
    console.error('GET /agents/version/:agentVersionId failed:', err)
    res.status(500).json({ error: 'Failed to fetch agent version' })
  }
})

// Create agent (new or new version)
app.post('/agents', async (req, res) => {
  try {
    const { name, description, systemPrompt, instructions, runtime, toolsConfig, toolsSnapshot, mcpServers, version, versionBump } = req.body || {}
    if (!name || !String(name).trim()) {
      res.status(400).json({ error: 'name required' })
      return
    }

    const snapshot = {
      snapshotVersion: 1,
      runtime: runtime || 'claude-code',
      agent: { name, description: description || '' },
      prompts: { systemPrompt: systemPrompt || '', instructions: instructions || '', userPrompt: '' },
      tools: {
        enabledTools: toolsSnapshot?.enabledTools || [],
        toolConfigs: toolsSnapshot?.toolConfigs || {},
        toolsConfig: toolsConfig || ''
      },
      mcpServers: Array.isArray(mcpServers) ? mcpServers : []
    }
    const agentVersionId = computeHash(snapshot)
    const agentId = stableAgentId(name)

    const existing = (await readAgents()).filter((a: any) => stableAgentId(a.name) === agentId)
    let finalVersion = '1.0.0'

    if (version) {
      const collides = existing.some((e: any) => e.version === version)
      finalVersion = collides ? bumpSemver(version, 'patch') : version
    } else if (existing.length) {
      existing.sort((a: any, b: any) => {
        const at = new Date(a.createdAt || 0).getTime()
        const bt = new Date(b.createdAt || 0).getTime()
        return at - bt
      })
      const last = existing[existing.length - 1]
      finalVersion = bumpSemver(last?.version || '1.0.0', (versionBump) || 'patch')
    }

    const record = {
      recordType: 'agent',
      agentId,
      agentVersionId,
      name,
      version: finalVersion,
      createdAt: new Date().toISOString(),
      snapshot
    }
    await appendJsonlTo(AGENTS_PATH, record)
    res.json(record)
  } catch (err) {
    console.error('POST /agents failed:', err)
    res.status(500).json({ error: 'Failed to save agent' })
  }
})

app.listen(PORT, () => {
  console.log(`Server running on http://localhost:${PORT}`)
})
