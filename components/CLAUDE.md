# Components Documentation

## Overview

The components directory contains all React components for the Duo Agent Sandbox UI. The architecture follows a three-panel resizable layout with agent management capabilities and clear separation of concerns.

## Component Architecture

### Layout Components

#### `prompt-engineering-layout.tsx`
**Purpose**: Main orchestrator component managing the three-panel layout, agent management, and state coordination.

**Key Responsibilities**:
- Manages global application state (running status, messages, output)
- Coordinates communication between panels
- Handles SSE connection and message processing
- Manages run ID and agent version tracking
- Orchestrates feedback submission
- **Agent management** (load, save, version control)
- **Agent persistence** via localStorage
- **Agent switcher integration**

**State Management**:
```typescript
- config: AgentConfig (name, description, prompts)
- isRunning: boolean
- output: string
- messages: Message[]
- executionStatus: 'ready' | 'initializing' | 'executing' | 'completed' | 'failed'
- runId: string | null
- agentVersionId: string | null
- selectedAgent: { agentId, agentVersion, agentVersionId, name } | null
- agentsLatest: AgentSummary[]
- agentsAll: AgentSummary[]
- openAgentSwitcher: boolean
```

**Agent Management Functions**:
```typescript
fetchAgents()                    // Load available agents
applyAgentSnapshot(rec)           // Apply agent configuration
loadAgentById(agentId)           // Load specific agent
loadAgentByVersion(versionId)    // Load specific version
createNewAgent(name)             // Create new agent
saveAsNewVersion(bump)           // Save as new version (patch/minor/major)
```

### Panel Components

#### `resources-panel.tsx` (Left Panel)
**Purpose**: Manage agent runtime selection, tools configuration, MCP servers, and run history.

**Features**:
- Agent runtime selector dropdown
- Native tools toggle switches with configuration
- MCP servers connection status
- Run history list with load functionality
- Configuration export (Markdown/YAML)

**Props**:
```typescript
interface ResourcesPanelProps {
  onConfigChange?: (config: string) => void
  onAgentRuntimeChange?: (runtime: string) => void
  onMCPServersChange?: (servers: string[]) => void
  onToolsStateChange?: (snapshot: ToolsSnapshot) => void
  onSelectRun?: (runId: string) => void
  loadedSnapshot?: LoadedSnapshot
  refreshKey?: number
}
```

#### `agent-config-panel.tsx` (Middle Panel)
**Purpose**: Agent configuration form with all input fields.

**Features**:
- Agent name and description inputs
- System prompt textarea
- Instructions textarea
- User prompt textarea
- Run/Stop agent button with loading states

**Props**:
```typescript
interface AgentConfigPanelProps {
  config: AgentConfig
  onChange: (config: AgentConfig) => void
  onRun: () => void
  onStop?: () => void
  isRunning?: boolean
}
```

#### `output-panel.tsx` (Right Panel)
**Purpose**: Display agent execution output and collect feedback.

**Features**:
- Status indicator with color coding
- Elapsed time counter
- Formatted/Raw output toggle
- Copy to clipboard functionality
- Feedback collection (pass/fail + comments)
- Agent runner logs section

**Props**:
```typescript
interface OutputPanelProps {
  output: string
  isRunning?: boolean
  messages?: Message[]
  executionStatus?: ExecutionStatus
  startTime?: Date | null
  runId?: string | null
  onSubmitFeedback?: (rating: 'pass' | 'fail', comment: string) => void
}
```

### Supporting Components

#### `global-header.tsx`
**Purpose**: Global header bar with agent selection and status display.

**Features**:
- Agent switcher button
- Current agent badge display
- Agent version display
- Disabled state during runs

**Props**:
```typescript
interface GlobalHeaderProps {
  selectedAgent?: { name: string; version?: string } | null
  isRunning?: boolean
  onOpenAgentSwitcher: () => void
}
```

#### `agent-switcher.tsx`
**Purpose**: Command palette interface for agent selection and management.

**Features**:
- Search/filter agents by name
- View all agent versions
- Create new agents
- Save as new version (patch/minor/major)
- Expandable version history
- Real-time search

**Props**:
```typescript
interface AgentSwitcherProps {
  open: boolean
  onOpenChange: (open: boolean) => void
  agentsLatest: AgentSummary[]
  agentsAll: AgentSummary[]
  currentConfig: AgentConfiguration
  isRunning?: boolean
  onSelectAgentId: (agentId: string) => void
  onSelectAgentVersion: (agentVersionId: string) => void
  onCreateNewAgent: (name: string) => void
  onSaveNewVersion: (bump?: "patch" | "minor" | "major") => void
}
```

#### `tool-config-field.tsx`
**Purpose**: Render configuration fields for Claude Code tools.

**Field Types Supported**:
- Text inputs
- Textareas
- Select dropdowns
- Boolean switches
- Checkbox lists with paired text fields

#### `tool-config-synced.tsx`
**Purpose**: Synchronize checkbox selections with textarea content for tool configurations.

## Component Communication Patterns

### State Flow
1. **User Input** → `AgentConfigPanel` → `PromptEngineeringLayout`
2. **Tool Config** → `ResourcesPanel` → `PromptEngineeringLayout` → Backend
3. **Run History** → `ResourcesPanel` → `PromptEngineeringLayout` → All Panels
4. **Feedback** → `OutputPanel` → `PromptEngineeringLayout` → Backend

### Event Handling
- **Run Agent**: ConfigPanel → Layout → Backend (SSE)
- **Load Run**: ResourcesPanel → Layout → Update all panels
- **Submit Feedback**: OutputPanel → Layout → Backend (POST)
- **Stop Agent**: ConfigPanel → Layout → Close SSE
- **Open Agent Switcher**: GlobalHeader → Layout → AgentSwitcher
- **Select Agent**: AgentSwitcher → Layout → Load agent → Update panels
- **Create Agent**: AgentSwitcher → Layout → Backend → Refresh agents
- **Save Version**: AgentSwitcher → Layout → Backend → Refresh agents

## UI Components Library (shadcn/ui)

The project uses shadcn/ui components in the `ui/` subdirectory:
- `badge.tsx` - Status indicators
- `button.tsx` - Action buttons
- `card.tsx` - Panel containers
- `command.tsx` - Command palette (used by agent switcher)
- `input.tsx` - Text inputs
- `label.tsx` - Form labels
- `scroll-area.tsx` - Scrollable regions
- `select.tsx` - Dropdowns
- `separator.tsx` - Visual dividers
- `sheet.tsx` - Drawer/sheet component
- `switch.tsx` - Toggle switches
- `tabs.tsx` - Tab navigation
- `textarea.tsx` - Multi-line inputs

## Styling Approach

- **Tailwind CSS** for utility-first styling
- **CSS Variables** for theme customization
- **Responsive Design** with breakpoint utilities
- **Dark Mode Support** via CSS variables

## Best Practices

### Component Guidelines
1. Keep components focused on single responsibilities
2. Use TypeScript interfaces for all props
3. Implement proper error boundaries
4. Handle loading and error states explicitly
5. Memoize expensive computations

### State Management
1. Lift state up to `PromptEngineeringLayout` for shared data
2. Keep local state for UI-only concerns
3. Use controlled components for forms
4. Implement proper cleanup in useEffect hooks

### Performance Considerations
1. Use React.memo for expensive components
2. Implement virtualization for long lists (run history)
3. Debounce user input where appropriate
4. Lazy load heavy components if needed

## Testing Approach

Components should be tested for:
1. Rendering with different prop combinations
2. User interaction handlers
3. State updates and side effects
4. Error boundary behavior
5. Accessibility compliance

## Future Enhancements

Potential areas for component improvements:
1. Add keyboard shortcuts for common actions
2. Implement drag-and-drop for file uploads
3. Add more visualization for agent thinking process
4. Create reusable hook for SSE connections
5. Add component-level error boundaries