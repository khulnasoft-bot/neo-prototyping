# Backend Server Documentation

## Overview

The `src/server/index.ts` file implements the Express backend server that handles agent execution, data persistence, and real-time streaming to the frontend via Server-Sent Events (SSE).

## Architecture

### Core Components

#### Express Server Setup
- **Port**: 3001 (configurable via `PORT` env var)
- **Middleware**: CORS, JSON body parser
- **CORS Policy**: Allows multiple origins, supports localhost development

#### Data Persistence Layer
- **Storage Format**: JSONL (JSON Lines)
- **Run Storage**: `data/runs.jsonl`
- **Feedback Storage**: `data/feedback.jsonl`
- **Agent Storage**: `data/agents.jsonl`
- **Auto-creation**: Data directory created on startup

## API Endpoints

### Health Check
```typescript
GET /health
Response: { status: 'ok', timestamp: string }
```

### Agent Execution
```typescript
POST /runs
Body: {
  agentName?: string
  description?: string
  systemPrompt: string (required)
  instructions?: string
  userPrompt: string (required)
  agentRuntime?: string
  toolsConfig?: string
  toolsSnapshot?: object
  mcpServers?: string[]
  agentId?: string              // Associate with agent
  agentVersion?: string         // Agent version
  agentVersionId?: string       // Version content hash
}
Response: SSE stream
```

### Run History
```typescript
GET /runs?limit=50
Response: RunSummary[]
```

### Run Details
```typescript
GET /runs/:id
Response: CompleteRun | 404
```

### Feedback Submission
```typescript
POST /runs/:id/feedback
Body: { rating: 'pass' | 'fail', comment: string }
Response: { success: true }
```

### Agent Management

#### List Agents
```typescript
GET /agents?allVersions=false&name=AgentName&order=desc
Query Parameters:
  allVersions: boolean (false = latest only, true = all versions)
  name: string (filter by exact name)
  order: 'asc' | 'desc' (sort by creation date)
Response: AgentSummary[]
```

#### Get Agent by ID
```typescript
GET /agents/:agentId
Response: Agent (latest version) | 404
```

#### Get Agent by Version
```typescript
GET /agents/version/:agentVersionId
Response: Agent (specific version) | 404
```

#### Create Agent
```typescript
POST /agents
Body: {
  name: string (required)
  description?: string
  systemPrompt?: string
  instructions?: string
  runtime?: string
  toolsConfig?: string
  toolsSnapshot?: object
  mcpServers?: string[]
  version?: string           // Specific version (auto-bumps if collision)
  versionBump?: 'major' | 'minor' | 'patch'  // For new versions
}
Response: Agent
```

## SSE Streaming Protocol

### Message Types
```typescript
// System messages
{ type: 'system', subtype: 'init', runId, agentVersionId }
{ type: 'system', subtype: 'close' }

// Content messages
{ type: 'user', content: string }
{ type: 'assistant', content: string }

// Tool messages
{ type: 'tool_use', name, input }
{ type: 'tool_result', output }

// Error messages
{ type: 'error', error: string }
```

### SSE Event Format
```
data: {"type":"assistant","content":"Hello..."}

data: {"type":"tool_use","name":"Read","input":{...}}

data: {"type":"system","subtype":"close"}
```

## Claude CLI Integration

### Spawning Process
```typescript
const claudeProcess = spawn(CLAUDE_CODE_BIN, [
  '--output-format', 'stream-json',
  '--max-turns', CLAUDE_MAX_TURNS,
  systemPrompt,
  userPrompt
], {
  env: { ...process.env, ANTHROPIC_API_KEY }
})
```

### Output Processing
1. Parse JSON lines from stdout
2. Transform to frontend-friendly format
3. Stream via SSE
4. Store messages in run record
5. Handle errors and cleanup

### Process Management
- Timeout handling (default: 120 seconds)
- Graceful shutdown on client disconnect
- Process cleanup on errors
- Signal handling (SIGTERM)

## Data Models

### Run Record
```typescript
interface Run {
  runId: string                    // UUID v4
  startedAt: string                // ISO timestamp
  completedAt?: string             // ISO timestamp
  durationMs?: number              // Execution time
  agentId?: string                 // Stable agent ID
  agentVersion?: string            // Semantic version
  agentVersionId: string           // SHA-256 hash
  snapshot: {
    snapshotVersion: number
    runtime: string
    agent: { name, description }
    prompts: { systemPrompt, instructions, userPrompt }
    tools: { enabledTools, toolConfigs, toolsConfig }
    mcpServers: string[]
  }
  messages: Message[]              // All streamed messages
  error?: string
  usedTools?: string[]            // Extracted tool names
}
```

### Agent Record
```typescript
interface Agent {
  recordType: 'agent'
  agentId: string                  // Stable hash of name
  agentVersionId: string           // Content hash
  name: string
  version: string                  // Semantic version (e.g., "1.2.3")
  createdAt: string                // ISO timestamp
  snapshot: {
    snapshotVersion: number
    runtime: string
    agent: { name, description }
    prompts: { systemPrompt, instructions, userPrompt }
    tools: { enabledTools, toolConfigs, toolsConfig }
    mcpServers: string[]
  }
}
```

### Feedback Record
```typescript
interface Feedback {
  feedbackId: string              // UUID v4
  runId: string                   // Reference to run
  rating: 'pass' | 'fail'
  comment: string
  submittedAt: string             // ISO timestamp
}
```

## Helper Functions

### JSONL Operations
```typescript
appendJsonlTo(filePath, record)  // Append record to JSONL file
readJsonl(filePath)               // Read all records from JSONL
getRunById(runId)                 // Find specific run
```

### Utility Functions
```typescript
computeHash(obj)                  // SHA-256 hash for versioning
extractUsedTools(messages)        // Extract tool names from messages
```

### Agent Management Functions
```typescript
stableAgentId(name)               // Generate stable ID from agent name
parseSemver(version)              // Parse semantic version string
bumpSemver(base, bump)           // Increment version (major/minor/patch)
readAgents()                      // Read all agents from JSONL
latestByName(agents)              // Get latest version of each agent
```

## Error Handling

### API Key Validation
- Check for `ANTHROPIC_API_KEY` on startup
- Return clear error message if missing
- Stream error via SSE if not configured

### Process Errors
- Handle spawn failures
- Catch parsing errors
- Timeout after configured duration
- Clean up on unexpected exits

### Client Disconnections
- Detect SSE connection close
- Kill running Claude process
- Clean up resources
- Mark run as incomplete

## Performance Considerations

### Streaming Optimizations
- Immediate SSE flush after each message
- No buffering of output
- Keepalive messages every 30 seconds

### Data Storage
- Append-only JSONL for fast writes
- Read from end for recent runs
- No database overhead
- File-based persistence

### Memory Management
- Stream processing (no full buffering)
- Cleanup event listeners
- Process termination on disconnect

## Security Considerations

### API Key Handling
- Server-side only storage
- Never exposed to frontend
- Passed via environment to subprocess

### Input Validation
- Required field checking
- Type validation
- Safe process spawning
- Path sanitization

### CORS Configuration
- Explicit origin allowlist
- Localhost development support
- Credentials enabled for cookies

## Configuration

### Environment Variables
```env
PORT=3001                          # Server port
ANTHROPIC_API_KEY=sk-...          # Required
CLAUDE_CODE_BIN=/path/to/claude    # Required
FRONTEND_URL=http://localhost:3000 # CORS origins
DATA_DIR=./data                    # Storage location
RUNS_PATH=./data/runs.jsonl       # Runs file
FEEDBACK_PATH=./data/feedback.jsonl # Feedback file
AGENTS_PATH=./data/agents.jsonl   # Agents file
CLAUDE_MAX_TURNS=3                 # Max conversation turns
CLAUDE_TIMEOUT_MS=120000          # Process timeout
```

## Testing Strategy

### Unit Tests
- JSONL operations
- Hash computation
- Tool extraction
- Error handling

### Integration Tests
- API endpoint responses
- SSE streaming
- Process spawning
- Data persistence

### E2E Tests
- Full agent execution flow
- Feedback submission
- Run history retrieval
- Error scenarios

## Future Improvements

### Scalability
- Database integration for large-scale storage
- Message queuing for multiple concurrent runs
- Worker processes for agent execution
- Caching layer for frequently accessed runs

### Features
- WebSocket support as SSE alternative
- Batch execution API
- Run comparison endpoints
- Export functionality (CSV, JSON)
- Metrics and analytics endpoints

### Monitoring
- Prometheus metrics
- Structured logging
- Performance tracking
- Error reporting integration