# Update CONTEXT.md Documentation

Update existing CONTEXT.md files to reflect implementation changes and maintain documentation-code synchronization.

## Steps

1. **Use RepoPrompt to load implementation files**:
   - Clear selection: `mcp__RepoPrompt__manage_selection action="clear"`
   - Add implementation files: `mcp__RepoPrompt__manage_selection action="add" paths=["<implementation-files>"]`
   - Add corresponding CONTEXT.md: `mcp__RepoPrompt__manage_selection action="add" paths=["<context-file>"]`

2. **Analyze implementation vs documentation**:
   - Load all files: `mcp__RepoPrompt__read_selected_files`
   - Compare implementation details with documented patterns
   - Identify discrepancies:
     - New patterns introduced in code
     - Documented patterns not followed
     - Missing technical details
     - Outdated examples

3. **Update documentation using RepoPrompt**:
   - Use `mcp__RepoPrompt__apply_edits` to update CONTEXT.md
   - Ensure updates include:
     - New architectural decisions made during implementation
     - Actual patterns used (if different from planned)
     - Specific technical constraints discovered
     - Updated code examples from real implementation

4. **Verify consistency**:
   - Check that all major functions/classes are documented
   - Ensure error handling patterns are captured
   - Verify integration points are accurately described
   - Confirm examples compile/run correctly

5. **Update related documentation**:
   - If changes affect parent/child tiers, update those too
   - Update `docs-overview.md` if structural changes occurred
   - Update Task Master task details if implementation diverged significantly

6. **Clear RepoPrompt context**:
   - `mcp__RepoPrompt__manage_selection action="clear"`

## Example Usage

### After implementing a feature:
```
/docs/update-context src/backend/api/runs.ts
```
This updates `src/backend/api/CONTEXT.md` based on the actual implementation.

### After refactoring:
```
/docs/update-context src/backend/services/
```
This updates service documentation based on all service implementations.

## Common Updates to Look For

### Architecture Changes
- Framework choice changes (e.g., Express → Fastify)
- Pattern changes (e.g., callbacks → async/await)
- New middleware or plugins added

### Technical Details
- Specific configuration requirements discovered
- Performance optimizations implemented
- Security measures added
- Error codes and handling patterns

### Integration Changes
- New dependencies added
- API contract modifications
- Message format changes
- Event handling updates

## Validation Checklist

Before marking complete:
- [ ] All new files have corresponding documentation
- [ ] Examples in CONTEXT.md match actual code
- [ ] No placeholder text remains
- [ ] Technical constraints are documented
- [ ] Error patterns are captured
- [ ] Integration points are accurate