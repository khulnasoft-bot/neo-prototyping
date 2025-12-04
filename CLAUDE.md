# Claude Code Instructions

## Project: Duo Agent Sandbox MVP

A web interface for GitLab PMs to run Claude Code agents locally and see the output. The UI features a three-panel layout designed for configuring and running AI agents with full run history and feedback capabilities.

## Tech Stack
- **Backend**: Node.js + TypeScript + Express (HTTP server with SSE)
- **Frontend**: Next.js + shadcn/ui + react-resizable-panels
- **Streaming**: Server-Sent Events (SSE) for real-time output
- **Agent Integration**: Direct Claude CLI (spawned with `--output-format stream-json`)
- **Data Persistence**: JSONL files for run history and feedback
- **Tool Configuration**: Dynamic Claude Code tools management

## Features

### Core Functionality
- Three-panel resizable UI for agent configuration and execution
- Real-time streaming of agent output via SSE
- Run history with load/restore capability
- Feedback collection system (pass/fail ratings + comments)
- Agent snapshot versioning for reproducibility
- Tool configuration with markdown/YAML export
- Multiple frontend origins support

### Agent Management
- **Agent Versioning**: Semantic versioning (major.minor.patch)
- **Agent Switcher**: Command palette for agent selection
- **Version Control**: Save configurations as new versions
- **Agent Persistence**: Store and retrieve agent configurations
- **Version History**: Browse all versions of an agent
- **Auto-save**: Remembers last selected agent

### Data Persistence
- **Runs**: Stored in `data/runs.jsonl` with full agent snapshots
- **Feedback**: Stored in `data/feedback.jsonl` linked to run IDs
- **Agents**: Stored in `data/agents.jsonl` with version history
- **Agent Versioning**: SHA-256 hashing of configuration for reproducibility

## UI Layout

### Global Header
- **Agent Switcher Button**: Opens command palette for agent management
- **Current Agent Badge**: Shows selected agent name and version
- **Status Indicators**: Running state display

### Left Panel: Resources & History
- **Agent Runtime** selector (Claude Code, GitLab Duo Agent)
- **Native Tools** section with toggle controls
  - File operations (Read, Write, Edit)
  - Search tools (Grep, Glob)
  - Execution tools (Bash, Task)
  - Web tools (WebFetch, WebSearch)
- **MCP Servers** section (connected servers)
- **Run History** panel with:
  - Recent runs list with timestamps
  - Agent version IDs
  - Load button to restore configurations
  - Refresh capability

### Middle Panel: Agent Configuration
- **Basic Information**
  - Agent Name field
  - Description field
- **System Prompt** (defines agent behavior)
- **Instructions** (specific task instructions)
- **User Prompt** (task input)
- **Configuration Export** (Markdown/YAML toggle)
- **Run Agent** button with loading states

### Right Panel: Agent Output & Feedback
- **Status Indicator** (Ready/Initializing/Executing/Completed/Failed)
- **Execution Timer** with elapsed time display
- **Output Display**
  - Formatted view with syntax highlighting
  - Raw JSON view toggle
  - Copy to clipboard functionality
- **Agent Runner** section (execution logs)
- **Feedback Section** (post-run)
  - Pass/Fail rating buttons
  - Comment textarea
  - Submit feedback button

## API Endpoints

### POST /runs
- **Purpose**: Execute Claude Code agent with configuration
- **Body**: `{ agentName, description, systemPrompt, instructions, userPrompt, agentRuntime, toolsConfig, toolsSnapshot, mcpServers, agentVersionId }`
- **Response**: SSE stream with real-time execution output
- **Features**: Auto-generates run ID, stores snapshot, streams JSON messages

### GET /runs
- **Purpose**: List recent agent runs
- **Query**: `?limit=50` (optional)
- **Response**: Array of run summaries with metadata

### GET /runs/:id
- **Purpose**: Retrieve full run details including snapshot
- **Response**: Complete run object with configuration snapshot

### POST /runs/:id/feedback
- **Purpose**: Submit feedback for a completed run
- **Body**: `{ rating: 'pass'|'fail', comment: string }`
- **Response**: Success confirmation

### GET /agents
- **Purpose**: List available agents (latest or all versions)
- **Query**: `?allVersions=false&name=AgentName&order=desc`
- **Response**: Array of agent summaries with version info

### GET /agents/:agentId
- **Purpose**: Get latest version of specific agent
- **Response**: Complete agent configuration

### GET /agents/version/:agentVersionId
- **Purpose**: Get specific agent version by content hash
- **Response**: Complete agent configuration

### POST /agents
- **Purpose**: Create new agent or save new version
- **Body**: Agent configuration with optional version bump
- **Response**: Created agent with version info

## Environment Variables

```env
# Required
ANTHROPIC_API_KEY=your_api_key_here      # Claude API access
CLAUDE_CODE_BIN=/path/to/claude          # Path to Claude CLI binary

# Optional
PORT=3001                                 # Backend server port
FRONTEND_URL=http://localhost:3000       # Frontend origin(s) for CORS
DATA_DIR=./data                          # Data storage directory
RUNS_PATH=./data/runs.jsonl              # Run history file
FEEDBACK_PATH=./data/feedback.jsonl      # Feedback storage file
AGENTS_PATH=./data/agents.jsonl          # Agent storage file
CLAUDE_MAX_TURNS=3                       # Max conversation turns
CLAUDE_TIMEOUT_MS=120000                 # CLI execution timeout
```

## Development Workflow

### Starting Development
```bash
pnpm dev                 # Runs both frontend and backend
# or separately:
pnpm dev:server         # Backend on :3001
pnpm dev:client         # Frontend on :3000
```

### Task Management
1. Run `task-master next` to get the current task
2. Implement the task following existing patterns
3. Test the implementation
4. Mark complete: `task-master set-status --id=X --status=done`

### Testing Features
1. Configure agent settings in UI
2. Run agent and monitor real-time output
3. Review run history and load previous configurations
4. Submit feedback on completed runs

## Architecture & Key Points

### Backend Architecture
- Express server with TypeScript
- Direct Claude CLI spawning (not SDK)
- SSE for real-time streaming
- JSONL persistence for data storage
- SHA-256 hashing for agent version IDs

### Frontend Architecture
- Next.js with App Router
- shadcn/ui component library
- react-resizable-panels for layout
- Real-time SSE consumption
- State management via React hooks

### Security & Best Practices
- ANTHROPIC_API_KEY stays server-side only
- CORS configured for specific origins
- Input validation on all endpoints
- Error boundaries for graceful failures
- Comprehensive error handling

## Module Documentation

For detailed implementation documentation, see:
- **Components**: [components/CLAUDE.md](./components/CLAUDE.md) - UI component architecture
- **Backend**: [src/CLAUDE.md](./src/CLAUDE.md) - Server implementation details
- **Libraries**: [lib/CLAUDE.md](./lib/CLAUDE.md) - Utility functions and tools configuration

## Task Master AI Instructions
**Import Task Master's development workflow commands and guidelines, treat as if import is in the main CLAUDE.md file.**
@./.taskmaster/CLAUDE.md

## RepoPrompt Context Gathering Workflow
**Import the RepoPrompt + Task Master integrated workflow for efficient context management.**
@./.taskmaster/WORKFLOW.md
