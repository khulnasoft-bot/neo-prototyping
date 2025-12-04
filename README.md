# Duo Agent Sandbox MVP

A web interface for GitLab PMs to run Claude Code agents locally and see the output. Features a three-panel layout for configuring and running AI agents with full run history and feedback capabilities.

## Overview

This project provides a comprehensive agent testing interface with:
- Three-panel resizable UI for agent configuration and execution
- Real-time streaming of agent output via SSE
- Run history with load/restore capability
- Feedback collection system (pass/fail ratings + comments)
- Agent management with semantic versioning
- Agent switcher for easy configuration selection
- Tool configuration with markdown/YAML export

## Tech Stack

- **Backend**: Node.js + TypeScript + Express (HTTP server with SSE)
- **Frontend**: Next.js + shadcn/ui + react-resizable-panels
- **Streaming**: Server-Sent Events (SSE) for real-time output
- **Agent Integration**: Direct Claude CLI (spawned with `--output-format stream-json`)
- **Data Persistence**: JSONL files for run history and feedback

## Prerequisites

- Node.js 18+ 
- pnpm 8+
- Anthropic API key
- Claude CLI binary (get the path with `which claude`)

## Installation

1. Clone the repository
2. Install dependencies:
   ```bash
   pnpm install
   ```

3. Copy the environment variables:
   ```bash
   cp .env.sample .env
   ```

4. Configure your `.env` file:
```env
# Required
ANTHROPIC_API_KEY=your_api_key_here
CLAUDE_CODE_BIN=/path/to/claude  # Get with: which claude
 
# Optional
PORT=3001
FRONTEND_URL=http://localhost:3000
# Frontend API base URL (used by the Next.js client). Should point to the backend.
NEXT_PUBLIC_API_URL=http://localhost:3001
DATA_DIR=./data
CLAUDE_MAX_TURNS=3
CLAUDE_TIMEOUT_MS=120000
```

## Development

Run both frontend and backend in development mode:

```bash
pnpm dev                # Runs both frontend and backend
# or separately:
pnpm dev:server        # Backend on :3001
pnpm dev:client        # Frontend on :3000
```

This will start:
- Frontend on http://localhost:3000
- Backend on http://localhost:3001

## Features

### UI Components
- **Global Header**: Agent switcher and status display
- **Three-Panel Layout**: Resizable panels for resources, configuration, and output
- **Agent Switcher**: Command palette for agent selection and management
- **Tool Configuration**: Toggle and configure Claude Code tools with visual feedback
- **Run History**: View and load previous agent runs with full configuration restore
- **Feedback System**: Rate runs as pass/fail with optional comments
- **Real-time Output**: Live streaming of agent responses and tool usage

### Agent Management
- **Version Control**: Semantic versioning (major.minor.patch) for agents
- **Agent Persistence**: Save and load agent configurations
- **Version History**: Browse all versions of an agent
- **Auto-save**: Remembers last selected agent across sessions

### Backend Capabilities
- **Agent Execution**: Direct Claude CLI integration with configurable parameters
- **Data Persistence**: JSONL-based storage for runs, feedback, and agents
- **SSE Streaming**: Real-time output streaming to frontend
- **Version Tracking**: SHA-256 hashing for agent configuration reproducibility

## Scripts

- `pnpm dev` - Start development servers
- `pnpm build` - Build for production
- `pnpm start` - Start production servers
- `pnpm lint` - Run ESLint
- `pnpm typecheck` - Run TypeScript type checking
- `pnpm format` - Format code with Prettier

## Project Structure

```
.
├── app/              # Next.js app router
├── components/       # React components
│   ├── ui/          # shadcn/ui components
│   └── *.tsx        # Feature components
├── lib/             # Utility functions
├── src/
│   └── server/      # Express backend
├── data/            # JSONL data storage
└── .taskmaster/     # Task management
```

## API Endpoints

### Agent Execution
- `POST /runs` - Execute a Claude Code agent run
- `GET /runs` - List recent agent runs
- `GET /runs/:id` - Get specific run details
- `POST /runs/:id/feedback` - Submit feedback for a run

### Agent Management
- `GET /agents` - List available agents (latest or all versions)
- `GET /agents/:agentId` - Get latest version of agent
- `GET /agents/version/:agentVersionId` - Get specific agent version
- `POST /agents` - Create new agent or version

### System
- `GET /health` - Health check endpoint
- `GET /healthz` - Alias of /health for compatibility

## Architecture Documentation

For detailed implementation documentation, see:
- **Main**: [CLAUDE.md](./CLAUDE.md) - Project overview and configuration
- **Components**: [components/CLAUDE.md](./components/CLAUDE.md) - UI component architecture
- **Backend**: [src/CLAUDE.md](./src/CLAUDE.md) - Server implementation details
- **Libraries**: [lib/CLAUDE.md](./lib/CLAUDE.md) - Utility functions and tools

## Security

- API keys are kept server-side only
- CORS configured for specific origins
- Input validation on all endpoints
- Process isolation for agent execution
- No sensitive data in frontend code

## License

Private project - not for public distribution