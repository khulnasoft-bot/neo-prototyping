# Initialize CONTEXT.md Documentation

Initialize a new CONTEXT.md file for a component or feature using the appropriate template and RepoPrompt for pattern discovery.

## Steps

1. **Determine the documentation tier**:
   - If the path is directly under `src/` (e.g., `src/backend/`), it's Tier 2 (Component)
   - If the path is nested deeper (e.g., `src/backend/api/`), it's Tier 3 (Feature)

2. **Use RepoPrompt to gather context**:
   - Clear previous selection: `mcp__RepoPrompt__manage_selection action="clear"`
   - Search for similar patterns: `mcp__RepoPrompt__search pattern="<relevant terms based on component>"`
   - Analyze code structure: `mcp__RepoPrompt__get_code_structure paths=[...]`
   - Note discovered patterns for documentation

3. **Create the directory structure**:
   ```bash
   mkdir -p <target-directory>
   ```

4. **Copy the appropriate template**:
   - For Tier 2: Copy from `docs/CONTEXT-tier2-component.md`
   - For Tier 3: Copy from `docs/CONTEXT-tier3-feature.md`

5. **Customize the template**:
   - Replace all placeholder text with project-specific information
   - Document architectural decisions based on RepoPrompt findings
   - Include specific patterns and conventions discovered
   - Add code examples where appropriate

6. **Update docs-overview.md**:
   - Add the new CONTEXT.md file to the appropriate section
   - Update the status to indicate it has been created

7. **Clear RepoPrompt context**:
   - `mcp__RepoPrompt__manage_selection action="clear"`

## Example Usage

### For a Component (Tier 2):
```
/docs/init-context src/backend
```
This creates `src/backend/CONTEXT.md` with backend architecture documentation.

### For a Feature (Tier 3):
```
/docs/init-context src/backend/api
```
This creates `src/backend/api/CONTEXT.md` with API-specific documentation.

## Template Customization Guide

### Component Template (Tier 2)
Focus on:
- Overall component architecture
- Integration patterns with other components
- High-level design decisions
- Component-wide conventions

### Feature Template (Tier 3)
Focus on:
- Specific implementation patterns
- Technical details and constraints
- Local architectural decisions
- Code examples and usage patterns