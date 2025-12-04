# Library Documentation

## Overview

The `lib/` directory contains utility functions and configuration systems for the Duo Agent Sandbox, primarily focused on Claude Code tools management and general utilities.

## Files

### `claude-code-tools.ts`

#### Purpose
Defines the complete Claude Code tools configuration system, including tool definitions, categories, and configuration field types.

#### Key Exports

##### Interfaces
```typescript
interface ConfigOption {
  id: string
  label: string
  value: string
  comment?: string
  checked?: boolean
}

interface ClaudeCodeTool {
  id: string
  name: string
  description: string
  category: 'file' | 'search' | 'execution' | 'web' | 'workflow' | 'mcp'
  icon: LucideIcon
  enabled: boolean
  configurable?: boolean
  config?: {
    type: 'permissions' | 'patterns' | 'commands' | 'settings'
    fields?: ConfigField[]
  }
}
```

##### Tool Categories

**File Operations**
- `Read` - Read files with path patterns
- `Write` - Write files with path restrictions
- `Edit` - Edit files with pattern matching
- `MultiEdit` - Multiple edits in single operation

**Search Tools**
- `Grep` - Content search with regex
- `Glob` - File pattern matching
- `TodoWrite` - Task management

**Execution Tools**
- `Bash` - Command execution with restrictions
- `Task` - Agent task execution

**Web Tools**
- `WebFetch` - Fetch and process web content
- `WebSearch` - Search the web with AI

**Workflow Tools**
- `ExitPlanMode` - Exit planning mode
- `BashOutput` - Read background shell output
- `KillBash` - Terminate shell processes

##### Configuration Functions

```typescript
// Generate markdown configuration
generateClaudeCodeConfig(
  tools: ClaudeCodeTool[],
  mcpServers: MCPServer[],
  customConfigs: Record<string, any>
): string

// Generate YAML configuration
generateClaudeCodeYaml(
  tools: ClaudeCodeTool[],
  mcpServers: MCPServer[],
  customConfigs: Record<string, any>
): string
```

#### Configuration Field Types

##### Text Fields
- Simple text input for values
- Used for paths, patterns, URLs

##### Textarea Fields
- Multi-line text input
- Used for allowed paths lists
- Synchronized with checkboxes

##### Select Fields
- Dropdown selection
- Used for predefined options
- Example: Permission modes

##### Boolean Fields
- Toggle switches
- Enable/disable features
- Example: planMode, verbose

##### Checkbox Lists
- Multiple selection with text sync
- Pre-defined common patterns
- Custom additions supported

#### Tool Configuration Patterns

##### Path-based Permissions
```typescript
{
  type: 'checkbox-list',
  options: [
    { id: 'home', label: 'Home Directory', value: '/Users/**' },
    { id: 'downloads', label: 'Downloads', value: '/Users/*/Downloads/**' },
    { id: 'project', label: 'Project Files', value: './**' }
  ]
}
```

##### Command Restrictions
```typescript
{
  type: 'checkbox-list',
  options: [
    { id: 'git', label: 'Git Commands', value: 'git:*' },
    { id: 'npm', label: 'NPM Commands', value: 'npm:*' },
    { id: 'python', label: 'Python', value: 'python*:*' }
  ]
}
```

### `utils.ts`

#### Purpose
General utility functions for the application.

#### Key Functions

##### Class Name Utility
```typescript
cn(...inputs: ClassValue[]): string
```
- Combines class names
- Handles conditional classes
- Integrates with clsx and tailwind-merge

##### Example Usage
```typescript
cn(
  'base-class',
  isActive && 'active-class',
  { 'conditional-class': someCondition },
  className // prop override
)
```

## Configuration Export Formats

### Markdown Format
The markdown configuration generator creates a human-readable format:

```markdown
# Claude Code Tool Configuration

This configuration defines allowed tools and their permissions for Claude Code.

## Allowed Tools

### File Operations
- Read
- Write
- Edit

### Allowed Paths
/Users/**
/Users/*/Downloads/**
./**

### Bash Commands
git:*
npm:*
python*:*
```

### YAML Format
The YAML generator creates a structured configuration:

```yaml
tools:
  allowed:
    - Read
    - Write
    - Edit
    - Bash
    - WebFetch

  permissions:
    Read:
      paths:
        - '/Users/**'
        - '/Users/*/Downloads/**'
        - './**'
    
    Bash:
      commands:
        - 'git:*'
        - 'npm:*'
        - 'python*:*'
```

## Design Patterns

### Tool Definition Pattern
Each tool follows a consistent structure:
1. Unique ID for identification
2. Display name and description
3. Category for grouping
4. Icon for visual representation
5. Enabled state
6. Optional configuration

### Configuration Field Pattern
Fields are designed for flexibility:
1. Key for data storage
2. Label for display
3. Type for rendering
4. Placeholder for guidance
5. Options for selections
6. Default values
7. Helper text

### Synchronization Pattern
Checkbox lists sync with text areas:
1. Checkboxes provide presets
2. Text area allows custom entries
3. Bidirectional synchronization
4. Maintains user additions

## Best Practices

### Tool Management
1. Keep tool definitions centralized
2. Use TypeScript for type safety
3. Provide sensible defaults
4. Document security implications
5. Group related tools by category

### Configuration Export
1. Support multiple formats
2. Include helpful comments
3. Preserve user customizations
4. Validate before export
5. Handle edge cases gracefully

### Security Considerations
1. Default to restrictive permissions
2. Clearly label dangerous operations
3. Validate all path patterns
4. Sanitize command inputs
5. Document security implications

## Extension Points

### Adding New Tools
```typescript
const newTool: ClaudeCodeTool = {
  id: 'custom-tool',
  name: 'Custom Tool',
  description: 'Description of functionality',
  category: 'workflow',
  icon: Settings,
  enabled: false,
  configurable: true,
  config: {
    type: 'settings',
    fields: [
      // Define configuration fields
    ]
  }
}
```

### Custom Field Types
Extend the field type union to add new input types:
```typescript
type FieldType = 'text' | 'textarea' | 'select' | 'boolean' | 'checkbox-list' | 'custom'
```

### Export Format Plugins
Add new export formats by implementing:
```typescript
interface ExportFormatter {
  name: string
  extension: string
  generate(tools: ClaudeCodeTool[], ...args: any[]): string
}
```

## Testing Utilities

### Mock Data Generators
```typescript
// Generate mock tool configuration
createMockToolConfig(): ClaudeCodeTool[]

// Generate mock MCP servers
createMockMCPServers(): MCPServer[]
```

### Validation Helpers
```typescript
// Validate tool configuration
validateToolConfig(config: any): boolean

// Validate export format
validateExportFormat(content: string, format: 'markdown' | 'yaml'): boolean
```

## Future Enhancements

### Planned Features
1. Tool dependency management
2. Configuration presets/profiles
3. Import from existing configs
4. Validation and linting
5. Tool usage analytics

### Architecture Improvements
1. Plugin system for tools
2. Dynamic tool loading
3. Configuration versioning
4. Migration utilities
5. Type-safe configuration schemas