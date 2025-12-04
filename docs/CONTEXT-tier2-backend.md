# Backend Component - Component Context (Tier 2)

> **Note**: This is component-specific context. See root **CLAUDE.md** for master project context and coding standards.

## Purpose
The backend component serves as the core server for the Duo Agent Sandbox, handling HTTP requests, managing Claude Code SDK interactions, and streaming agent responses to the frontend via Server-Sent Events (SSE).

## Current Status: Planning 📋
Initial architecture defined, awaiting implementation of core server foundation and API endpoints.

## Component-Specific Development Guidelines
- **Framework**: [Express/Fastify - TO BE DECIDED]
- **Architecture Pattern**: Service-oriented with clear separation between API, services, and utilities
- **Code Organization**: Modular structure with dedicated directories for routes, services, middleware, and configuration
- **Integration Patterns**: SSE for real-time streaming, REST for control endpoints
- **Quality Standards**: TypeScript strict mode, comprehensive error handling, structured logging

## Key Component Structure

### Core Modules (`src/backend/`)
- **api/** - API route definitions and handlers
  - **routes.ts** - Route configuration and mounting
  - **handlers/runs.ts** - POST /runs endpoint implementation
  - **middleware/** - Request processing and validation
- **services/** - Business logic and external integrations
  - **agentService.ts** - Claude Code SDK wrapper and agent management
  - **sseService.ts** - SSE streaming implementation
  - **traceService.ts** - Optional LangSmith tracing
- **config/** - Configuration management
  - **server.ts** - Express/Fastify server configuration
  - **agent.ts** - Claude Code SDK configuration
- **utils/** - Helper functions and utilities
  - **logger.ts** - Structured logging with levels
  - **validators.ts** - Input validation functions
  - **errors.ts** - Custom error classes

### Static File Serving
- Serve frontend assets from `src/frontend/`
- Configure appropriate MIME types
- Enable development-friendly caching headers

## Implementation Highlights

### SSE Streaming Pattern
- **Connection Lifecycle**: Open → Stream messages → Send completion → Close
- **Message Format**: JSON with `type` and `data` fields
- **Heartbeat**: Keep-alive ping every 30 seconds
- **Error Handling**: Stream errors as messages, not HTTP errors

### Claude Code SDK Integration
- **Configuration**: Centralized in config/agent.ts
- **Streaming**: Use SDK's async iterator pattern
- **Context Management**: Maintain conversation state server-side
- **Error Recovery**: Graceful fallbacks with user-friendly messages

### Security Implementation
- **API Keys**: Load from environment, never expose to client
- **CORS**: Localhost-only for development
- **Input Validation**: Sanitize all user inputs
- **Rate Limiting**: Implement request throttling

## Critical Implementation Details

### Express vs Fastify Decision
**Decision Criteria**: 
- Express: Mature ecosystem, extensive middleware
- Fastify: Better performance, built-in schema validation

```typescript
// Express example
import express from 'express';
import cors from 'cors';

const app = express();
app.use(cors({ origin: 'http://localhost:3000' }));
app.use(express.json());

// Fastify example
import fastify from 'fastify';
import cors from '@fastify/cors';

const app = fastify();
await app.register(cors, { origin: 'http://localhost:3000' });
```

### SSE Implementation Pattern
**Server-Sent Events Setup**:

```typescript
// SSE response headers
res.writeHead(200, {
  'Content-Type': 'text/event-stream',
  'Cache-Control': 'no-cache',
  'Connection': 'keep-alive',
  'X-Accel-Buffering': 'no' // Disable Nginx buffering
});

// Message sending
function sendSSE(res: Response, data: any) {
  res.write(`data: ${JSON.stringify(data)}\n\n`);
}
```

### Error Handling Pattern
**Centralized Error Management**:

```typescript
class AppError extends Error {
  constructor(
    public statusCode: number,
    public message: string,
    public isOperational = true
  ) {
    super(message);
  }
}

// Global error handler middleware
app.use((err: Error, req: Request, res: Response, next: NextFunction) => {
  if (err instanceof AppError && err.isOperational) {
    res.status(err.statusCode).json({ error: err.message });
  } else {
    console.error('Unexpected error:', err);
    res.status(500).json({ error: 'Internal server error' });
  }
});
```

## Development Notes

### Environment Variables Required
- `ANTHROPIC_API_KEY` - Claude Code SDK authentication
- `PORT` - Server port (default: 3000)
- `NODE_ENV` - Environment setting
- `LOG_LEVEL` - Logging verbosity

### Testing Strategy
- Unit tests for services with mocked dependencies
- Integration tests for API endpoints
- E2E tests for SSE streaming flow
- Load tests for concurrent connections

### Performance Considerations
- Connection pooling for concurrent SSE streams
- Memory management for long-running connections
- Graceful shutdown handling
- Request queuing for rate limiting

---

*This component documentation provides context for AI-assisted development within the backend. For system-wide patterns and standards, reference the master CLAUDE.md file.*