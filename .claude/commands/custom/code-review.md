Generate code review materials (summary + AI reviewer prompt) for a specific Task Master task, optimized for MVP delivery.

Arguments: $ARGUMENTS (task ID, e.g., "2" or "2.1")

This command analyzes changes related to a specific task and provides both a review summary and instructions for AI reviewers to conduct pragmatic, ship-focused reviews.

**IMPORTANT**: This command GENERATES review materials for another AI agent to use. 
It does NOT conduct the review itself. The output is:
1. A summary of what was implemented
2. A prompt template for an AI reviewer to use

DO NOT conduct your own review - just generate the materials.

## Steps

### 1. Get Task Context

```bash
# If task ID provided, get that specific task
if [ -n "$ARGUMENTS" ]; then
  echo "=== Reviewing Task $ARGUMENTS ==="
  task-master show $ARGUMENTS
else
  # Otherwise, find the most recent in-progress or completed task
  echo "=== Finding recent task to review ==="
  task-master next
fi
```

### 2. Analyze Current Changes
```bash
# Check for uncommitted changes
git status --short

# Show detailed diff of changes
git diff --stat
git diff

# If we have commits, show recent ones that might be related to this task
git log --oneline -10 2>/dev/null || echo "No commits yet"
```

### 3. Extract Full Task Context
```bash
# Read the full tasks.json to understand dependencies and related work
if [ -f .taskmaster/tasks/tasks.json ]; then
  echo "=== Task Dependencies and Related Work ==="
  # This will help identify upcoming tasks that might be affected
  cat .taskmaster/tasks/tasks.json
fi
```

### 4. Generate Review Summary (DO NOT CONDUCT REVIEW)

Create a comprehensive summary including:

#### Changes Overview
- List all modified files with their paths
- Summarize what functionality was added/changed
- Note any new dependencies or configurations
- Identify test files added/modified

#### Task Alignment  
- Reference Task $ARGUMENTS specifically
- Compare implementation against task requirements
- Note any deviations or additional work done
- Check if all subtasks (if any) are completed

#### Implementation Details
- Group changes by component/feature
- Describe the approach taken
- Highlight key functions/classes added
- Note any known limitations (acceptable for MVP)

### 5. Create Verification Steps

```bash
# Identify test commands
if [ -f package.json ]; then
  echo "Available test scripts:"
  grep -E '"test|lint|typecheck|build"' package.json
fi

# Suggest specific verification steps based on changes
echo "Quick verification:"
echo "1. Run: npm test"
echo "2. Run: npm run dev"
echo "3. Test: [specific user actions based on feature]"
```

### 6. Generate AI Reviewer Prompt Template (For Another Agent)

Create a structured prompt for AI reviewers that includes:

```markdown
# Code Review Request - MVP Internal Tool

## 🚀 Context
**IMPORTANT**: This is an INTERNAL MVP/prototype that will:
- Run locally on ~5-10 laptops (PMs and Engineering Managers)
- Never be deployed to production servers
- Prioritize working functionality over code perfection
- Need to ship quickly to provide immediate value

## 📋 Task Being Reviewed
[Extract from task-master show $ARGUMENTS]
- Task ID: $ARGUMENTS
- Title: [From task details]
- Requirements: [From task description]
- Status: [Current status]
- Subtasks: [List if any exist]

## 🎯 Review Priorities (in order)
1. **Does it work?** - Can users accomplish the intended task?
2. **Critical bugs?** - Any show-stoppers that prevent usage?
3. **Basic stability?** - Simple error handling to prevent crashes?
4. **Core tests?** - Tests for the main happy path?

## ❌ What NOT to Focus On
- Performance optimization (unless completely unusable)
- Comprehensive error handling for edge cases
- Code style preferences or formatting nitpicks
- 100% test coverage
- Security hardening (it's local-only)
- Scalability or architecture for future features
- Database optimization
- Memory leaks (unless severe)

## 📝 Changes to Review
[List files and their purposes]

## ✅ Review Checklist
- [ ] Feature works as described in task
- [ ] No crashes during normal use
- [ ] Basic tests pass
- [ ] User can complete the intended workflow

## 💬 Feedback Format

**🚨 SHIP BLOCKERS** (must fix before shipping):
- Only include if feature literally doesn't work
- Critical data loss or corruption issues
- Complete inability to use the feature

**⚡ QUICK WINS** (<5 minute fixes):
- Simple improvements that enhance usability
- Obvious typos in user-facing text
- Missing error messages for common failures

**📌 DOCUMENT FOR LATER** (add to backlog, don't fix now):
Use these Task Master commands to capture future work:
- `mcp__task-master-ai__add_task --prompt="[improvement]" --priority=low`
- `mcp__task-master-ai__update_task --id=[next_task_id] --prompt="Consider [finding]"`

**Example responses:**
- "Works great for the intended use case. Ship it! 🚢"
- "One quick fix: Add error message when file not found. Otherwise good to go."
- "Feature works. Note for backlog: Could optimize the search in future iteration."

## 🔍 Related Upcoming Tasks
[Check tasks.json for related upcoming work]
- If this implementation affects future tasks, suggest updates
- Don't expand scope - just note considerations

## ⚠️ Remember
- **Perfect is the enemy of shipped**
- **This tool needs to be useful, not perfect**
- **Our users are internal and technically savvy**
- **We can iterate after shipping**
- **Working > Optimal for MVP**

## Task Master Integration
If you identify future work or needed updates:
- Suggest specific task additions with: `mcp__task-master-ai__add_task`
- Update future task scope with: `mcp__task-master-ai__update_task`
- Add dependencies if needed: `mcp__task-master-ai__add_dependency`
- **DO NOT execute these commands - only recommend them**
```

### 7. Compile Final Output

Format everything into a clear, actionable review document:

```markdown
# Code Review Summary

## Task: $ARGUMENTS - [Title from task-master show]
**Objective**: [What was supposed to be delivered]
**Status**: [Completed/Ready for review]

## What's Been Implemented
[Bullet points of working functionality]

## Files Changed
[Organized list with brief descriptions]

## How to Test
[Simple commands and steps]

## Known Limitations (OK for MVP)
[Any shortcuts taken that are acceptable]

---

[Insert AI Reviewer Prompt from above]
```

### 8. Present Generated Materials (Not Your Review)

Display the complete review summary and prompt template, ready to be used for:
- Another AI agent to conduct the actual review
- Team members to use as a review guide
- Self-review before marking task complete
- Documentation of what was delivered

**Remember**: You are GENERATING review materials, not conducting the review yourself.

The output should emphasize shipping velocity while maintaining basic quality standards appropriate for an internal tool MVP.