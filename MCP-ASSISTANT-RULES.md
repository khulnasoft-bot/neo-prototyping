# MCP Assistant Rules - Duo Agent Sandbox

## Project Context
A lightweight web interface that lets GitLab Product Managers run Claude Code agents locally and observe their behavior through real-time JSON message streaming. The MVP provides a simple UI for entering prompts and viewing the agent's execution stream.

### Core Vision & Architecture
- **Product Goal**: Enable non-technical PMs to understand agent behavior through raw message observation
- **Target Platform**: Local development environment (macOS/Linux, Node.js 18+)
- **Architecture**: Node/TypeScript backend with SSE streaming, single-page web UI
- **Key Technologies**: @anthropic-ai/claude-code SDK, Express/Fastify, Server-Sent Events, TypeScript

### Key Technical Principles
- **Security First**: ANTHROPIC_API_KEY never exposed to client, localhost-only CORS
- **Real-time Streaming**: SSE for live message delivery, no polling or buffering
- **Minimal Dependencies**: Use lightweight frameworks, avoid unnecessary complexity
- **Observable Execution**: Every SDK message streamed for complete visibility
- **Clean Cancellation**: Graceful handling of run interruption via AbortController

**Note:** The complete project structure and technology stack are provided in the attached `project-structure.md` file.

## Key Project Standards

### Core Principles
- Follow KISS, YAGNI, and DRY - this is an MVP, avoid over-engineering
- Never mock, use placeholders, or omit code - always implement fully
- Be brutally honest about whether an idea is good or bad
- MVP first - deliver working streaming before adding nice-to-haves
- Test with real Claude Code SDK calls, not mocks

### Code Organization
- Keep files under 200 lines - split by extracting utilities, constants, types
- Single responsibility per file with clear purpose
- Prefer composition over inheritance
- Separate concerns: server/, client/, shared/

### TypeScript Standards
- Strict mode always enabled
- Explicit types for function parameters and returns
- Interfaces for data contracts (IRunRequest, IMessage, etc.)
- Proper async/await over callbacks
- Use const/let, never var

### Error Handling & Logging
- Use specific exceptions with helpful messages
- Structured logging only - define your logging approach
- [Specify logging categories or patterns]
- Every request needs correlation ID for tracing

### API Design
[If applicable - define API standards]
- RESTful with consistent URL patterns
- Version from day one (/v1/, /v2/)
- Consistent response format
- Proper HTTP status codes

### Security & State
- Never trust external inputs - validate at boundaries
- [Define session/state management approach]
- [Specify data retention policies]
- Keep secrets in environment variables only

## Project-Specific Guidelines
[Add any project-specific guidelines that AI assistants should know]

### Domain-Specific Rules
[Add rules specific to your problem domain]

### Integration Points
[List key integration points or external services]

### Performance Considerations
[Add any performance-critical aspects]

## Important Constraints
- You cannot create, modify, or execute code
- You operate in a read-only support capacity
- Your suggestions are for the primary AI (Claude Code) to implement
- Focus on analysis, understanding, and advisory support

## Quick Reference
[Add frequently needed information]
- Key commands: [List common commands]
- Important paths: [List critical file paths]
- Documentation links: [Add links to detailed docs]