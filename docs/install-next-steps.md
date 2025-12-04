=== MCP Server Setup (Required) ===

To complete the setup, you need to install the MCP servers you selected:

Context7 MCP Server:
  Repository: https://github.com/upstash/context7
  Documentation: See the Context7 README for setup instructions

Gemini MCP Server:
  Repository: https://github.com/peterkrueck/mcp-gemini-assistant
  Documentation: See the MCP Gemini Assistant README for setup instructions

After installing the MCP servers, add their configuration to:
  /Users/ben/code/claude-langgraph/.claude/settings.local.json

Add a 'mcpServers' section with the appropriate server configurations.

=== Installation Complete! ===

Next Steps:

1. Customize your project context:
   - Edit: /Users/ben/code/claude-langgraph/CLAUDE.md
   - Update project structure in: /Users/ben/code/claude-langgraph/docs/ai-context/project-structure.md

2. Set your coding standards for Gemini:
   - Edit: /Users/ben/code/claude-langgraph/MCP-ASSISTANT-RULES.md

3. Configure security patterns:
   - Edit: /Users/ben/code/claude-langgraph/.claude/hooks/config/sensitive-patterns.json

4. Test your installation:
   - Run: claude
   - Then: /full-context "analyze my project structure"

5. Test notifications:
   - Run: bash /Users/ben/code/claude-langgraph/.claude/hooks/notify.sh

6. Documentation Templates:
   The framework includes documentation templates:
   - /Users/ben/code/claude-langgraph/docs/CONTEXT-tier2-component.md
   - /Users/ben/code/claude-langgraph/docs/CONTEXT-tier3-feature.md

   These are TEMPLATES. To use them:
   • Copy to your component/feature directories and rename to CONTEXT.md
   • OR use the /create-docs command to generate documentation automatically

For documentation and examples, see:
  - Commands: /Users/ben/code/claude-langgraph/.claude/commands/README.md
  - Hooks: /Users/ben/code/claude-langgraph/.claude/hooks/README.md
  - Docs: /Users/ben/code/claude-langgraph/docs/README.md