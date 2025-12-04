# Documentation Architecture - Duo Agent Sandbox

This project uses a **3-tier documentation system** that organizes knowledge by stability and scope, enabling efficient AI context loading and scalable development.

## How the 3-Tier System Works

**Tier 1 (Foundation)**: Stable, system-wide documentation that rarely changes - architectural principles, technology decisions, cross-component patterns, and core development protocols.

**Tier 2 (Component)**: Architectural charters for major components - high-level design principles, integration patterns, and component-wide conventions without feature-specific details.

**Tier 3 (Feature-Specific)**: Granular documentation co-located with code - specific implementation patterns, technical details, and local architectural decisions that evolve with features.

This hierarchy allows AI agents to load targeted context efficiently while maintaining a stable foundation of core knowledge.

## Documentation Principles
- **Co-location**: Documentation lives near relevant code
- **Documentation-First**: Create CONTEXT.md before implementation
- **AI-First**: Optimized for efficient AI context loading and machine-readable patterns
- **RepoPrompt Integration**: Use MCP for context gathering and documentation updates

## Tier 1: Foundational Documentation (System-Wide)

- **[Master Context](/CLAUDE.md)** - *Essential for every session.* Coding standards, security requirements, RepoPrompt workflows, and development protocols
- **[Project Structure](/docs/ai-context/project-structure.md)** - *REQUIRED reading.* Complete technology stack, file tree, and system architecture. Must be attached to Gemini consultations
- **[System Integration](/docs/ai-context/system-integration.md)** - *For cross-component work.* SSE communication patterns, Claude Code SDK integration, error handling strategies
- **[Deployment Infrastructure](/docs/ai-context/deployment-infrastructure.md)** - *Infrastructure patterns.* Local development setup, environment configuration, optional LangSmith integration
- **[Task Management](/docs/ai-context/handoff.md)** - *Session continuity.* Current tasks, documentation system progress, and next session goals

## Tier 2: Component-Level Documentation

### Backend Components
- **[Backend Context](/src/backend/CONTEXT.md)** - *Server implementation.* Express/Fastify patterns, middleware architecture, service layer design, SSE streaming approach
  - **Status**: To be created in Task 2A

### Frontend Components
- **[Frontend Context](/src/frontend/CONTEXT.md)** - *Client implementation.* Single-page architecture, EventSource management, DOM manipulation patterns, state management approach
  - **Status**: To be created in Task 5A

## Tier 3: Feature-Specific Documentation

### Backend Feature Documentation
- **[API Layer](/src/backend/api/CONTEXT.md)** - *API patterns.* POST /runs endpoint design, SSE message format, request validation, error response patterns
  - **Status**: To be created in Task 3A
  
- **[Services Layer](/src/backend/services/CONTEXT.md)** - *Business logic patterns.* Claude Code SDK integration, agent configuration, streaming implementation, optional tracing
  - **Status**: To be created with implementation

- **[Configuration](/src/backend/config/CONTEXT.md)** - *Config patterns.* Environment variable management, agent settings, server configuration
  - **Status**: To be created with implementation

### Frontend Feature Documentation
- **[Client Layer](/src/frontend/js/client/CONTEXT.md)** - *Client patterns.* SSE connection management, reconnection logic, message parsing, error handling
  - **Status**: To be created in Task 6A

- **[UI Components](/src/frontend/js/components/CONTEXT.md)** - *UI patterns.* Terminal view rendering, prompt field management, status indicators, control buttons
  - **Status**: To be created with implementation

## Task Master Integration

### Documentation Tasks (Create CONTEXT.md files)
- **Task 2A**: Document Backend Architecture → Creates `/src/backend/CONTEXT.md`
- **Task 3A**: Document API Patterns → Creates `/src/backend/api/CONTEXT.md`
- **Task 5A**: Document Frontend Architecture → Creates `/src/frontend/CONTEXT.md`
- **Task 6A**: Document Client Patterns → Creates `/src/frontend/js/client/CONTEXT.md`

### Implementation Tasks (Use CONTEXT.md for context)
- **Task 2B**: Implement Backend Server → Uses backend documentation
- **Task 3B**: Implement /runs Endpoint → Uses API documentation
- **Task 5B**: Build Frontend Shell → Uses frontend documentation
- **Task 6B**: Implement SSE Client → Uses client documentation

## RepoPrompt Workflow for Documentation

### Creating New Documentation (Doc Tasks)
1. Clear previous context: `mcp__RepoPrompt__manage_selection action="clear"`
2. Search for patterns: `mcp__RepoPrompt__search pattern="<relevant terms>"`
3. Analyze structure: `mcp__RepoPrompt__get_code_structure paths=[...]`
4. Create CONTEXT.md from template with discovered patterns
5. Clear selection when complete

### Using Documentation (Implementation Tasks)
1. Select relevant CONTEXT.md files: `mcp__RepoPrompt__manage_selection action="add" paths=["src/backend/CONTEXT.md", ...]`
2. Check token count: `mcp__RepoPrompt__manage_selection action="list" include_stats=true`
3. Load context: `mcp__RepoPrompt__read_selected_files`
4. Implement following loaded patterns

### Updating Documentation
1. Select implementation files: `mcp__RepoPrompt__manage_selection action="add" paths=[...]`
2. Compare with documentation: `mcp__RepoPrompt__read_file path="CONTEXT.md"`
3. Update if needed: `mcp__RepoPrompt__apply_edits path="CONTEXT.md"`

## Adding New Documentation

### New Component
1. Create documentation task in Task Master
2. Use `/docs/init-context <component-path>` command
3. Fill in CONTEXT.md from Tier 2 template
4. Add entry to this file under appropriate section

### New Feature
1. Create documentation subtask if needed
2. Use `/docs/init-context <feature-path>` command
3. Fill in CONTEXT.md from Tier 3 template
4. Reference parent component patterns

### Deprecating Documentation
1. Remove obsolete CONTEXT.md files
2. Update this mapping document
3. Check for broken references in other docs

---

*This documentation architecture is optimized for the Duo Agent Sandbox project. It will evolve as components are implemented through Task Master tasks.*