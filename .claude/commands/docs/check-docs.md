# Check Documentation Completeness

Validate that all required documentation exists and is properly synchronized with the implementation.

## Steps

1. **Check Tier 1 (Foundation) Documentation**:
   - Verify `/CLAUDE.md` exists and includes:
     - [ ] Project overview
     - [ ] Technical stack
     - [ ] Development standards
     - [ ] RepoPrompt workflows
   - Verify `/docs/ai-context/project-structure.md` exists and includes:
     - [ ] Complete file tree
     - [ ] Technology descriptions
     - [ ] Environment variables
   - Verify `/docs/ai-context/docs-overview.md` exists and includes:
     - [ ] Documentation mapping
     - [ ] Task integration

2. **Check Tier 2 (Component) Documentation**:
   For each major component directory under `src/`:
   - [ ] CONTEXT.md file exists
   - [ ] No placeholder text remains
   - [ ] Architecture decisions are documented
   - [ ] Integration patterns are defined
   - [ ] Component status is clear

3. **Check Tier 3 (Feature) Documentation**:
   For each feature directory:
   - [ ] CONTEXT.md file exists
   - [ ] Implementation patterns are documented
   - [ ] Code examples are provided
   - [ ] Technical constraints are noted

4. **Validate Documentation-Code Alignment**:
   Use RepoPrompt to check consistency:
   ```
   mcp__RepoPrompt__manage_selection action="clear"
   mcp__RepoPrompt__manage_selection action="add" paths=["src/"]
   mcp__RepoPrompt__get_file_tree type="files" mode="full"
   ```
   
   For each implementation file without documentation:
   - Flag as missing documentation
   - Suggest appropriate CONTEXT.md location

5. **Check Cross-References**:
   - Verify all files referenced in `docs-overview.md` exist
   - Check that parent-child tier relationships are maintained
   - Ensure no broken links in documentation

6. **Validate Task Master Integration**:
   - Check that documentation tasks have corresponding CONTEXT.md files
   - Verify implementation tasks reference correct documentation
   - Ensure RepoPrompt workflows are included in task descriptions

## Output Report Format

Generate a report with:

### ✅ Complete Documentation
- List all properly documented components/features
- Note last update timestamps

### ⚠️ Missing Documentation
- List files/directories without CONTEXT.md
- Suggest which tier they belong to
- Provide task numbers for creation

### 🔄 Outdated Documentation
- List CONTEXT.md files older than their implementation
- Note specific sections needing updates
- Reference relevant implementation files

### 📋 Action Items
1. Create missing CONTEXT.md files:
   - Priority 1: Core components without docs
   - Priority 2: Features without docs
   - Priority 3: Utilities without docs

2. Update outdated documentation:
   - Files with significant implementation changes
   - Missing patterns or conventions
   - Outdated examples

## Example Usage

### Full documentation check:
```
/docs/check-docs
```

### Check specific component:
```
/docs/check-docs src/backend
```

### Check before deployment:
```
/docs/check-docs --strict
```
(Fails if any documentation is missing or outdated)

## Integration with Task Master

Before marking any implementation task as complete:
1. Run this check for the affected component
2. Ensure all documentation requirements are met
3. Update task details with documentation status

## Automation Suggestions

Consider adding to git pre-commit hook:
```bash
# Check that documentation exists for new files
/docs/check-docs --new-files-only
```

Consider adding to CI/CD pipeline:
```bash
# Ensure documentation completeness before merge
/docs/check-docs --strict
```