import { LucideIcon, FileText, Search, Terminal, Globe, Wrench } from 'lucide-react'

export interface ConfigOption {
  id: string
  label: string
  value: string
  comment?: string  // Comment to show above the patterns
  checked?: boolean
}

export interface ClaudeCodeTool {
  id: string
  name: string
  description: string
  category: 'file' | 'search' | 'execution' | 'web' | 'workflow' | 'mcp'
  icon: LucideIcon
  enabled: boolean
  configurable?: boolean
  config?: {
    type: 'permissions' | 'patterns' | 'commands' | 'settings'
    fields?: Array<{
      key: string
      label: string
      type: 'text' | 'textarea' | 'select' | 'boolean' | 'checkbox-list'
      placeholder?: string
      options?: ConfigOption[]
      defaultValue?: any
      helperText?: string
    }>
  }
}

export const CLAUDE_CODE_TOOLS: ClaudeCodeTool[] = [
  // File Operations
  {
    id: 'read',
    name: 'Read',
    description: 'Read files from the local filesystem. Supports images, PDFs, and Jupyter notebooks.',
    category: 'file',
    icon: FileText,
    enabled: true,
    configurable: true,
    config: {
      type: 'patterns',
      fields: [
        {
          key: 'allowedPaths',
          label: 'Allowed Paths',
          type: 'checkbox-list',
          options: [
            { id: 'home', label: 'Home directory (~/**)', value: '~/**', comment: '# Home Directory', checked: true },
            { id: 'current', label: 'Current project (./**)', value: './**', comment: '# Current Project', checked: true },
            { id: 'downloads', label: 'Downloads (~/Downloads/**)', value: '~/Downloads/**', comment: '# Downloads', checked: false },
            { id: 'documents', label: 'Documents (~/Documents/**)', value: '~/Documents/**', comment: '# Documents', checked: false },
            { id: 'desktop', label: 'Desktop (~/Desktop/**)', value: '~/Desktop/**', comment: '# Desktop', checked: false }
          ],
          defaultValue: []
        },
        {
          key: 'allowedPathsText',
          label: 'Allowed Paths Pattern',
          type: 'textarea',
          placeholder: '',
          defaultValue: '',
          helperText: 'Shows all selected paths. You can add custom glob patterns directly.'
        }
      ]
    }
  },
  {
    id: 'write',
    name: 'Write',
    description: 'Write files to the local filesystem. Overwrites existing files.',
    category: 'file',
    icon: FileText,
    enabled: true,
    configurable: true,
    config: {
      type: 'patterns',
      fields: [
        {
          key: 'allowedPaths',
          label: 'Allowed Paths',
          type: 'checkbox-list',
          options: [
            { id: 'home', label: 'Home directory (~/**)', value: '~/**', comment: '# Home Directory', checked: true },
            { id: 'current', label: 'Current project (./**)', value: './**', comment: '# Current Project', checked: true },
            { id: 'downloads', label: 'Downloads (~/Downloads/**)', value: '~/Downloads/**', comment: '# Downloads', checked: false },
            { id: 'documents', label: 'Documents (~/Documents/**)', value: '~/Documents/**', comment: '# Documents', checked: false },
            { id: 'desktop', label: 'Desktop (~/Desktop/**)', value: '~/Desktop/**', comment: '# Desktop', checked: false }
          ],
          defaultValue: []
        },
        {
          key: 'allowedPathsText',
          label: 'Allowed Paths Pattern',
          type: 'textarea',
          placeholder: '',
          defaultValue: '',
          helperText: 'Shows all selected paths. You can add custom glob patterns directly.'
        }
      ]
    }
  },
  {
    id: 'edit',
    name: 'Edit',
    description: 'Perform exact string replacements in files.',
    category: 'file',
    icon: FileText,
    enabled: true,
    configurable: true,
    config: {
      type: 'patterns',
      fields: [
        {
          key: 'allowedPaths',
          label: 'Allowed Paths',
          type: 'checkbox-list',
          options: [
            { id: 'home', label: 'Home directory (~/**)', value: '~/**', comment: '# Home Directory', checked: true },
            { id: 'current', label: 'Current project (./**)', value: './**', comment: '# Current Project', checked: true },
            { id: 'downloads', label: 'Downloads (~/Downloads/**)', value: '~/Downloads/**', comment: '# Downloads', checked: false },
            { id: 'documents', label: 'Documents (~/Documents/**)', value: '~/Documents/**', comment: '# Documents', checked: false },
            { id: 'desktop', label: 'Desktop (~/Desktop/**)', value: '~/Desktop/**', comment: '# Desktop', checked: false }
          ],
          defaultValue: []
        },
        {
          key: 'allowedPathsText',
          label: 'Allowed Paths Pattern',
          type: 'textarea',
          placeholder: '',
          defaultValue: '',
          helperText: 'Shows all selected paths. You can add custom glob patterns directly.'
        }
      ]
    }
  },
  {
    id: 'multiedit',
    name: 'MultiEdit',
    description: 'Make multiple edits to a single file in one operation.',
    category: 'file',
    icon: FileText,
    enabled: true,
    configurable: false
  },
  {
    id: 'notebookedit',
    name: 'NotebookEdit',
    description: 'Edit Jupyter notebook cells.',
    category: 'file',
    icon: FileText,
    enabled: true,
    configurable: false
  },

  // Search Tools
  {
    id: 'glob',
    name: 'Glob',
    description: 'Fast file pattern matching that works with any codebase size.',
    category: 'search',
    icon: Search,
    enabled: true,
    configurable: false
  },
  {
    id: 'grep',
    name: 'Grep',
    description: 'Powerful search tool built on ripgrep. Supports full regex syntax.',
    category: 'search',
    icon: Search,
    enabled: true,
    configurable: false
  },

  // Execution Tools
  {
    id: 'bash',
    name: 'Bash',
    description: 'Execute bash commands in a persistent shell session.',
    category: 'execution',
    icon: Terminal,
    enabled: true,
    configurable: true,
    config: {
      type: 'commands',
      fields: [
        {
          key: 'allowedCommands',
          label: 'Allowed Commands',
          type: 'checkbox-list',
          options: [
            { id: 'git', label: 'Git commands (git *)', value: 'git *', comment: '# Git Operations', checked: true },
            { id: 'npm', label: 'Node.js tools (npm *, npx *, node *)', value: 'npm *\nnpx *\nnode *', comment: '# Node.js Tools', checked: true },
            { id: 'python', label: 'Python & pip (python*, pip*)', value: 'python *\npython3 *\npip *\npip3 *', comment: '# Python', checked: true },
            { id: 'nav', label: 'Navigation (cd, pwd, ls)', value: 'cd *\npwd\nls *', comment: '# Navigation', checked: true },
            { id: 'files', label: 'File operations (cat, mkdir, touch, cp, mv)', value: 'cat *\nmkdir *\ntouch *\ncp *\nmv *', comment: '# File Operations', checked: true },
            { id: 'build', label: 'Build tools (make, cargo, go, gradle, mvn)', value: 'make *\ncargo *\ngo *\ngradle *\nmvn *', comment: '# Build Tools', checked: false },
            { id: 'docker', label: 'Docker (docker, docker-compose)', value: 'docker *\ndocker-compose *', comment: '# Docker', checked: false },
            { id: 'test', label: 'Testing (jest, pytest, mocha)', value: 'jest *\npytest *\nmocha *', comment: '# Testing', checked: false }
          ],
          defaultValue: []
        },
        {
          key: 'allowedCommandsText',
          label: 'Allowed Commands Pattern',
          type: 'textarea',
          placeholder: '',
          defaultValue: '',
          helperText: 'This field shows all selected patterns. You can also add custom patterns directly.'
        },
        {
          key: 'deniedCommands',
          label: 'Denied Commands',
          type: 'checkbox-list',
          options: [
            { id: 'destructive', label: 'Destructive (rm -rf, rm -fr)', value: 'rm -rf *\nrm -fr *', comment: '# Destructive Operations', checked: true },
            { id: 'sudo', label: 'Admin operations (sudo, su)', value: 'sudo *\nsu *', comment: '# Admin Operations', checked: true },
            { id: 'system', label: 'System control (shutdown, reboot)', value: 'shutdown *\nreboot *\nhalt *', comment: '# System Control', checked: true },
            { id: 'network', label: 'Network config (ifconfig, iptables)', value: 'ifconfig *\niptables *\nnetstat *', comment: '# Network Configuration', checked: true },
            { id: 'chmod', label: 'Dangerous permissions (chmod 777)', value: 'chmod 777 *\nchown *', comment: '# Dangerous Permissions', checked: false }
          ],
          defaultValue: []
        },
        {
          key: 'deniedCommandsText',
          label: 'Denied Commands Pattern',
          type: 'textarea',
          placeholder: '',
          defaultValue: '',
          helperText: 'This field shows all denied patterns. You can also add custom patterns to block.'
        }
      ]
    }
  },
  {
    id: 'bashoutput',
    name: 'BashOutput',
    description: 'Retrieve output from a running or completed background bash shell.',
    category: 'execution',
    icon: Terminal,
    enabled: true,
    configurable: false
  },
  {
    id: 'killbash',
    name: 'KillBash',
    description: 'Kill a running background bash shell by its ID.',
    category: 'execution',
    icon: Terminal,
    enabled: true,
    configurable: false
  },

  // Web Tools
  {
    id: 'webfetch',
    name: 'WebFetch',
    description: 'Fetch content from URLs and process with AI.',
    category: 'web',
    icon: Globe,
    enabled: true,
    configurable: true,
    config: {
      type: 'settings',
      fields: [
        {
          key: 'allowedDomains',
          label: 'Allowed Domains',
          type: 'checkbox-list',
          options: [
            { id: 'github', label: 'github.com', value: 'github.com', comment: '# Code Repositories', checked: true },
            { id: 'stackoverflow', label: 'stackoverflow.com', value: 'stackoverflow.com', comment: '# Q&A Sites', checked: true },
            { id: 'anthropic', label: 'docs.anthropic.com', value: 'docs.anthropic.com', comment: '# Documentation', checked: true },
            { id: 'mdn', label: 'developer.mozilla.org', value: 'developer.mozilla.org', checked: true },
            { id: 'python', label: 'docs.python.org', value: 'docs.python.org', checked: true },
            { id: 'npm', label: 'npmjs.com', value: 'npmjs.com\nwww.npmjs.com', comment: '# Package Registries', checked: false },
            { id: 'pypi', label: 'pypi.org', value: 'pypi.org', checked: false },
            { id: 'medium', label: 'medium.com', value: 'medium.com', comment: '# Blogs & Articles', checked: false },
            { id: 'devto', label: 'dev.to', value: 'dev.to', checked: false }
          ],
          defaultValue: []
        },
        {
          key: 'allowedDomainsText',
          label: 'Allowed Domains Pattern',
          type: 'textarea',
          placeholder: '',
          defaultValue: '',
          helperText: 'Shows all selected domains. You can add custom domains directly (one per line).'
        }
      ]
    }
  },
  {
    id: 'websearch',
    name: 'WebSearch',
    description: 'Search the web for current information.',
    category: 'web',
    icon: Globe,
    enabled: true,
    configurable: false
  },

  // Workflow Tools
  {
    id: 'task',
    name: 'Task',
    description: 'Launch new agents to handle complex, multi-step tasks autonomously.',
    category: 'workflow',
    icon: Wrench,
    enabled: true,
    configurable: false  // Removed configuration since agent types don't exist in docs
  },
  {
    id: 'todowrite',
    name: 'TodoWrite',
    description: 'Create and manage structured task lists for coding sessions.',
    category: 'workflow',
    icon: Wrench,
    enabled: true,
    configurable: false
  },
  {
    id: 'exitplanmode',
    name: 'ExitPlanMode',
    description: 'Exit planning mode and start implementation.',
    category: 'workflow',
    icon: Wrench,
    enabled: true,
    configurable: false
  }
]

// MCP Tools are dynamic and loaded from server configuration
export interface MCPTool {
  id: string
  name: string
  description: string
  server: string
  enabled: boolean
}

export function getToolsByCategory(category: ClaudeCodeTool['category']): ClaudeCodeTool[] {
  return CLAUDE_CODE_TOOLS.filter(tool => tool.category === category)
}

export function getEnabledTools(): ClaudeCodeTool[] {
  return CLAUDE_CODE_TOOLS.filter(tool => tool.enabled)
}

export function getToolConfig(): Record<string, any> {
  const config: Record<string, any> = {}
  
  CLAUDE_CODE_TOOLS.forEach(tool => {
    if (tool.enabled && tool.config?.fields) {
      const toolConfig: Record<string, any> = {}
      tool.config.fields.forEach(field => {
        toolConfig[field.key] = field.defaultValue || ''
      })
      config[tool.id] = toolConfig
    }
  })
  
  return config
}

export function generateClaudeCodeConfig(
  tools: ClaudeCodeTool[], 
  mcpTools: MCPTool[] = [],
  toolConfigs: Record<string, any> = {}
): string {
  const enabledTools = tools.filter(t => t.enabled)
  const enabledMCPTools = mcpTools.filter(t => t.enabled)
  
  const config: any = {
    tools: {
      enabled: enabledTools.map(t => t.id),
      config: {}
    }
  }
  
  // Add tool-specific configurations
  enabledTools.forEach(tool => {
    if (tool.config?.fields && toolConfigs[tool.id]) {
      const toolConfig: Record<string, any> = {}
      
      tool.config.fields.forEach(field => {
        const userValue = toolConfigs[tool.id]?.[field.key]
        
        if (field.type === 'checkbox-list' && userValue) {
          // Convert checkbox selections to array of values
          const selectedValues: string[] = []
          if (field.options) {
            field.options.forEach(option => {
              if (userValue[option.id]) {
                // Split comma-separated values and add them all
                const values = option.value.split(',').map(v => v.trim())
                selectedValues.push(...values)
              }
            })
          }
          if (selectedValues.length > 0) {
            toolConfig[field.key] = selectedValues
          }
        } else if (userValue) {
          // For text/textarea fields
          toolConfig[field.key] = userValue
        }
      })
      
      if (Object.keys(toolConfig).length > 0) {
        config.tools.config[tool.id] = toolConfig
      }
    }
  })
  
  // Add MCP tools
  if (enabledMCPTools.length > 0) {
    config.mcp = {
      servers: [...new Set(enabledMCPTools.map(t => t.server))],
      tools: enabledMCPTools.map(t => ({
        server: t.server,
        tool: t.id
      }))
    }
  }
  
  return JSON.stringify(config, null, 2)
}