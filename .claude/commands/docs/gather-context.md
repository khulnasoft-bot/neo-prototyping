# Gather Context with RepoPrompt

Efficiently gather relevant context for the current task using RepoPrompt MCP, ensuring optimal token usage and comprehensive understanding.

## Steps

1. **Clear any previous context**:
   ```
   mcp__RepoPrompt__manage_selection action="clear"
   ```

2. **Identify task requirements**:
   - Read the current Task Master task
   - Note which components/features are involved
   - Identify relevant documentation tiers

3. **Search for relevant patterns**:
   ```
   mcp__RepoPrompt__search pattern="<primary-keywords>"
   ```
   Examples:
   - For SSE: `pattern="EventSource|SSE|Server-Sent"`
   - For API: `pattern="POST|endpoint|routes"`
   - For Frontend: `pattern="addEventListener|DOM|querySelector"`

4. **Build minimal context set**:
   - Start with relevant CONTEXT.md files:
     ```
     mcp__RepoPrompt__manage_selection action="add" paths=["src/backend/CONTEXT.md"]
     ```
   - Add specific implementation files if they exist:
     ```
     mcp__RepoPrompt__manage_selection action="add" paths=["src/backend/api/routes.ts"]
     ```
   - Add test files for understanding expected behavior:
     ```
     mcp__RepoPrompt__manage_selection action="add" paths=["tests/api/"]
     ```

5. **Check token count**:
   ```
   mcp__RepoPrompt__manage_selection action="list" include_stats=true
   ```
   - Aim for under 100k tokens total
   - If over limit, remove less relevant files
   - Prioritize: CONTEXT.md > Current feature > Related features > Tests

6. **Analyze code structure** (for large files):
   ```
   mcp__RepoPrompt__get_code_structure paths=["<large-file>"]
   ```
   - Use this to understand file organization without loading full content
   - Helpful for deciding which specific files to include

7. **Load the context**:
   ```
   mcp__RepoPrompt__read_selected_files
   ```

8. **Document the context gathered** (optional but recommended):
   - Note which files were loaded
   - Record token count for future reference
   - Document any patterns discovered

## Context Gathering Strategies

### For Documentation Tasks
1. Search for similar patterns in other projects
2. Focus on architectural examples
3. Load template files
4. Minimal implementation files (just for reference)

### For Implementation Tasks
1. Load all relevant CONTEXT.md files first
2. Add skeleton/boilerplate files if they exist
3. Include related implementations for consistency
4. Add test files to understand requirements

### For Debugging Tasks
1. Load error-producing files
2. Add related service/component files
3. Include configuration files
4. Load relevant test files

### For Refactoring Tasks
1. Load all files to be refactored
2. Include their tests
3. Add related components that might be affected
4. Load architectural documentation for patterns

## Token Optimization Tips

### Prioritization (highest to lowest):
1. Current task's CONTEXT.md files
2. Implementation files being modified
3. Related component CONTEXT.md
4. Test files for current feature
5. Similar implementations for reference
6. Configuration files
7. Build/deployment files

### When over token limit:
- Use `get_code_structure` instead of full file reads
- Focus on one component at a time
- Remove test files if not testing
- Remove example/reference files
- Keep only the most specific CONTEXT.md files

## Example Workflows

### Starting Task 2B (Backend Implementation):
```
mcp__RepoPrompt__manage_selection action="clear"
mcp__RepoPrompt__manage_selection action="add" paths=["src/backend/CONTEXT.md"]
mcp__RepoPrompt__manage_selection action="add" paths=["package.json", "tsconfig.json"]
mcp__RepoPrompt__manage_selection action="list" include_stats=true
mcp__RepoPrompt__read_selected_files
```

### Starting Task 3B (API Implementation):
```
mcp__RepoPrompt__manage_selection action="clear"
mcp__RepoPrompt__search pattern="SSE|EventSource"
mcp__RepoPrompt__manage_selection action="add" paths=["src/backend/CONTEXT.md", "src/backend/api/CONTEXT.md"]
mcp__RepoPrompt__manage_selection action="add" paths=["src/backend/index.ts"]
mcp__RepoPrompt__manage_selection action="list" include_stats=true
mcp__RepoPrompt__read_selected_files
```

### Debugging SSE Connection:
```
mcp__RepoPrompt__manage_selection action="clear"
mcp__RepoPrompt__search pattern="EventSource|connection error"
mcp__RepoPrompt__manage_selection action="add" paths=["src/backend/api/", "src/frontend/js/client/"]
mcp__RepoPrompt__get_code_structure paths=["src/backend/services/"]
mcp__RepoPrompt__manage_selection action="list" include_stats=true
mcp__RepoPrompt__read_selected_files
```