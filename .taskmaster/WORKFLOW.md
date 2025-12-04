# Task Master + RepoPrompt Workflow

## Overview
Efficient task execution requires proper context. RepoPrompt MCP tools provide powerful context gathering capabilities that should be used before starting any Task Master task. This workflow ensures you have the right files and understanding before implementation.

## Standard Task Workflow

1. **Get Next Task**
   ```bash
   task-master next
   ```

2. **Gather Context with RepoPrompt**
   - View project structure: `mcp__RepoPrompt__get_file_tree`
   - Search for relevant files: `mcp__RepoPrompt__search` (by content or path)
   - Select files for context: `mcp__RepoPrompt__manage_selection`
   - Preview code structure: `mcp__RepoPrompt__get_code_structure`

3. **Plan Implementation**
   - Review selected files with `mcp__RepoPrompt__read_selected_files`
   - Generate plan if needed: `mcp__RepoPrompt__request_plan`

4. **Execute Task**
   - Make changes with `mcp__RepoPrompt__apply_edits` or standard tools
   - Keep context focused (<100k tokens)

5. **Update Task Status**
   ```bash
   task-master set-status --id=<id> --status=in-progress  # When starting
   task-master set-status --id=<id> --status=done        # When complete
   ```

## Essential RepoPrompt Tools

| Tool | Purpose | When to Use |
|------|---------|-------------|
| `search` | Find files by content/path | Start of every task to locate relevant code |
| `manage_selection` | Add/remove files from context | Build minimal context set for the task |
| `get_file_tree` | View project structure | Understand project layout before searching |
| `get_code_structure` | Preview without full content | Quick understanding of large files |
| `read_selected_files` | Read all selected files | Get full context when ready to implement |
| `apply_edits` | Precise search-and-replace | Make targeted code changes |

## Quick Examples

### Backend API Task
```
1. task-master next → "Create /runs endpoint"
2. mcp__RepoPrompt__search pattern="app.post\|router.post" → Find existing endpoints
3. mcp__RepoPrompt__manage_selection action="add" paths=["src/routes/"] → Add route files
4. mcp__RepoPrompt__read_selected_files → Review implementation patterns
5. Implement following existing patterns
```

### Frontend Component Task
```
1. task-master next → "Build UI prompt fields"  
2. mcp__RepoPrompt__search pattern="<input\|<textarea" → Find existing form components
3. mcp__RepoPrompt__manage_selection action="add" paths=["src/components/forms/"]
4. mcp__RepoPrompt__get_code_structure → Understand component interfaces
5. Create new component following patterns
```

## Best Practices
- Always start with `search` to find relevant files
- Keep selection under 100k tokens (check with `manage_selection action="list"`)
- Use `get_code_structure` for large files before reading full content
- Clear selection between unrelated tasks (`manage_selection action="clear"`)
- the code for the mockup that we have in @.sources/agent-editor.png is located at '/Users/ben/Downloads/AI Agent Prompt Engineering UI' and you should check it before you start UI work.