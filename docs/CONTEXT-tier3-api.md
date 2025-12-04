# API Layer Documentation (Tier 3)

*This file documents API patterns, endpoint specifications, and SSE implementation within the backend component.*

## API Architecture Overview

### POST /runs Endpoint Design

**Context**: The core endpoint that receives prompts and establishes an SSE connection for streaming Claude Code agent responses.

**Decision**: Implement as a POST endpoint that upgrades to SSE for response streaming.

**Reasoning**:
- **POST for Request**: Allows sending complex prompt data in request body
- **SSE for Response**: Enables real-time streaming without WebSocket complexity
- **Stateless Design**: Each request is independent, simplifying scaling
- **Standard HTTP**: Works with existing infrastructure and tools

**Consequences**:
- Simple client implementation using EventSource API
- Natural integration with HTTP middleware
- Easy debugging with standard HTTP tools
- Automatic reconnection handled by EventSource

## SSE Implementation Patterns

### Message Format Specification

**Standard Message Structure**:
```json
{
  "type": "message|error|result|heartbeat",
  "data": {
    // Type-specific payload
  },
  "timestamp": "2024-01-01T00:00:00.000Z",
  "sequence": 1
}
```

**Message Types**:
- `message`: Regular agent output during execution
- `error`: Error conditions (recoverable)
- `result`: Final result when agent completes
- `heartbeat`: Keep-alive ping every 30 seconds

### Connection Lifecycle Management

**Connection Flow**:
```
1. Client POST → /runs with prompts
2. Server validates request
3. Server sets SSE headers
4. Server initiates Claude Code SDK query
5. Server streams messages as they arrive
6. Server sends 'result' message and closes
```

**SSE Headers Configuration**:
```typescript
// Essential SSE headers
const SSE_HEADERS = {
  'Content-Type': 'text/event-stream',
  'Cache-Control': 'no-cache, no-transform',
  'Connection': 'keep-alive',
  'X-Accel-Buffering': 'no', // Disable Nginx buffering
  'Access-Control-Allow-Origin': 'http://localhost:3000'
};
```

### Request/Response Schemas

**Request Schema**:
```typescript
interface RunRequest {
  systemPrompt: string;  // Required, max 4000 chars
  userPrompt: string;    // Required, max 10000 chars
  options?: {
    timeout?: number;    // Max execution time in ms
    temperature?: number; // Model temperature (0-1)
  };
}
```

**Response Event Format**:
```typescript
// SSE event structure
interface SSEEvent {
  event?: string;  // Optional event type
  data: string;    // JSON stringified message
  id?: string;     // Optional event ID for resumption
  retry?: number;  // Reconnection delay in ms
}
```

### Error Handling Patterns

**Error Response via SSE**:
```typescript
function sendError(res: Response, error: Error, code: string) {
  const errorMessage = {
    type: 'error',
    data: {
      code,
      message: error.message,
      recoverable: isRecoverable(error)
    },
    timestamp: new Date().toISOString()
  };
  
  res.write(`data: ${JSON.stringify(errorMessage)}\n\n`);
}
```

**Error Codes**:
- `AUTH_ERROR`: Invalid or missing API key
- `VALIDATION_ERROR`: Invalid request parameters
- `SDK_ERROR`: Claude Code SDK error
- `TIMEOUT_ERROR`: Execution timeout exceeded
- `RATE_LIMIT_ERROR`: Too many requests

## Implementation Examples

### Express Implementation

```typescript
// routes/runs.ts
import { Router } from 'express';
import { AgentService } from '../services/agentService';

const router = Router();

router.post('/runs', async (req, res) => {
  // Validate request
  const { systemPrompt, userPrompt } = req.body;
  if (!systemPrompt || !userPrompt) {
    return res.status(400).json({ 
      error: 'Missing required prompts' 
    });
  }
  
  // Set SSE headers
  res.writeHead(200, SSE_HEADERS);
  
  // Initialize sequence counter
  let sequence = 0;
  
  // Heartbeat interval
  const heartbeat = setInterval(() => {
    res.write(`data: ${JSON.stringify({
      type: 'heartbeat',
      timestamp: new Date().toISOString(),
      sequence: sequence++
    })}\n\n`);
  }, 30000);
  
  try {
    // Query Claude Code SDK
    const agent = new AgentService();
    const stream = await agent.query(systemPrompt, userPrompt);
    
    // Stream messages
    for await (const message of stream) {
      res.write(`data: ${JSON.stringify({
        type: 'message',
        data: message,
        timestamp: new Date().toISOString(),
        sequence: sequence++
      })}\n\n`);
    }
    
    // Send completion
    res.write(`data: ${JSON.stringify({
      type: 'result',
      data: { status: 'completed' },
      timestamp: new Date().toISOString(),
      sequence: sequence++
    })}\n\n`);
    
  } catch (error) {
    sendError(res, error, 'SDK_ERROR');
  } finally {
    clearInterval(heartbeat);
    res.end();
  }
  
  // Handle client disconnect
  req.on('close', () => {
    clearInterval(heartbeat);
    agent.cancel();
  });
});

export default router;
```

### Fastify Implementation

```typescript
// routes/runs.ts
import { FastifyPluginAsync } from 'fastify';

const runsRoute: FastifyPluginAsync = async (fastify) => {
  fastify.post('/runs', {
    schema: {
      body: {
        type: 'object',
        required: ['systemPrompt', 'userPrompt'],
        properties: {
          systemPrompt: { type: 'string', maxLength: 4000 },
          userPrompt: { type: 'string', maxLength: 10000 }
        }
      }
    }
  }, async (request, reply) => {
    const { systemPrompt, userPrompt } = request.body;
    
    // Set SSE headers
    reply.raw.writeHead(200, SSE_HEADERS);
    
    // Implementation similar to Express version
    // ...
    
    return reply;
  });
};

export default runsRoute;
```

## Middleware Configuration

### CORS Middleware
```typescript
// middleware/cors.ts
export const corsConfig = {
  origin: 'http://localhost:3000',
  credentials: true,
  methods: ['POST'],
  allowedHeaders: ['Content-Type']
};
```

### Validation Middleware
```typescript
// middleware/validation.ts
export function validateRunRequest(req, res, next) {
  const { systemPrompt, userPrompt } = req.body;
  
  const errors = [];
  if (!systemPrompt) errors.push('systemPrompt is required');
  if (!userPrompt) errors.push('userPrompt is required');
  if (systemPrompt?.length > 4000) errors.push('systemPrompt too long');
  if (userPrompt?.length > 10000) errors.push('userPrompt too long');
  
  if (errors.length > 0) {
    return res.status(400).json({ errors });
  }
  
  next();
}
```

### Rate Limiting
```typescript
// middleware/rateLimiter.ts
import rateLimit from 'express-rate-limit';

export const runLimiter = rateLimit({
  windowMs: 60 * 1000, // 1 minute
  max: 10, // 10 requests per minute
  message: 'Too many requests, please try again later',
  standardHeaders: true,
  legacyHeaders: false
});
```

## Performance & Optimization Details

### Connection Management
**Optimization**: Limit concurrent SSE connections per client
- Track active connections by client IP
- Implement connection pooling
- Graceful degradation when at capacity

### Memory Management
**Optimization**: Stream large responses efficiently
- Use Node.js streams for backpressure handling
- Implement message queuing for slow clients
- Clear buffers on client disconnect

## Error Handling & Edge Cases

### Client Disconnect
**Scenario**: Client closes connection mid-stream
**Handling**: Detect 'close' event and cancel SDK query
**Recovery**: Clean up resources and log partial completion

### Timeout Handling
**Edge Case**: Agent execution exceeds timeout
**Solution**: Send timeout error via SSE, then close connection
**Validation**: Test with long-running prompts

### Network Interruption
**Edge Case**: Network drops during streaming
**Solution**: Client auto-reconnects, server resumes from last message ID
**Implementation**: Track message IDs for resumption

---

*This feature documentation provides detailed API implementation context for AI-assisted development. For broader component context, see the backend CONTEXT.md file.*