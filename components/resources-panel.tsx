'use client'

import { useState, useEffect, useRef } from 'react'
import { ChevronDown, ChevronRight, Settings, Code } from 'lucide-react'
import { Badge } from './ui/badge'
import { Button } from './ui/button'
import { Switch } from './ui/switch'
import { ScrollArea } from './ui/scroll-area'
import { Separator } from './ui/separator'
import { Textarea } from './ui/textarea'
import { SyncedToolConfig } from './tool-config-synced'
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from './ui/select'
import { 
  CLAUDE_CODE_TOOLS, 
  ClaudeCodeTool,
  generateClaudeCodeConfig 
} from '@/lib/claude-code-tools'


interface MCPServer {
  id: string
  name: string
  status: 'connected' | 'connecting' | 'disconnected'
  tools: string[]
}


interface ResourcesPanelProps {
  onConfigChange?: (config: string) => void
  onAgentRuntimeChange?: (runtime: string) => void
  onMCPServersChange?: (servers: string[]) => void
  onToolsStateChange?: (snapshot: { enabledTools: string[]; toolConfigs: Record<string, any> }) => void
  onSelectRun?: (runId: string) => void
  loadedSnapshot?: {
    agentRuntime?: string
    toolsSnapshot?: { enabledTools: string[]; toolConfigs: Record<string, any> }
    mcpServers?: string[]
  }
  refreshKey?: number
}

const mockMCPServers: MCPServer[] = [
  {
    id: 'repoprompt',
    name: 'RepoPrompt',
    status: 'connected',
    tools: ['search', 'manage_selection', 'get_file_tree', 'read_file', 'apply_edits']
  },
  {
    id: 'taskmaster',
    name: 'Task Master AI',
    status: 'connected',
    tools: ['get_tasks', 'next_task', 'set_task_status', 'expand_task']
  },
  {
    id: 'context7',
    name: 'Context7',
    status: 'connected',
    tools: ['resolve-library-id', 'get-library-docs']
  }
]

export function ResourcesPanel({
  onConfigChange,
  onAgentRuntimeChange,
  onMCPServersChange,
  onToolsStateChange,
  loadedSnapshot
}: ResourcesPanelProps) {
  const [agentRuntime, setAgentRuntime] = useState('claude-code')
  const [tools, setTools] = useState<ClaudeCodeTool[]>(CLAUDE_CODE_TOOLS)
  const [expandedTools, setExpandedTools] = useState<Set<string>>(new Set())
  const [expandedServers, setExpandedServers] = useState<Set<string>>(new Set())
  const [mcpServers] = useState<MCPServer[]>(mockMCPServers)
  const [toolConfigs, setToolConfigs] = useState<Record<string, any>>({})
  const [viewMode, setViewMode] = useState<'ui' | 'markdown'>('ui')
  const [markdownConfig, setMarkdownConfig] = useState<string>('')
  const textareaRef = useRef<HTMLTextAreaElement>(null)

  // Guard to avoid feedback loops when applying a loaded snapshot
  const applyingLoadedRef = useRef(false)
  const hash = (v: unknown) => {
    try { return JSON.stringify(v) } catch { return String(v) }
  }
  const arraysEqual = (a: string[], b: string[]) =>
    a.length === b.length && a.every((v, i) => v === b[i])

  useEffect(() => {
    // Generate and emit config whenever tools or configs change
    const config = generateClaudeCodeConfig(tools, [], toolConfigs)
    onConfigChange?.(config)
  }, [tools, toolConfigs, onConfigChange])

  // Emit tools snapshot upward
  useEffect(() => {
    if (applyingLoadedRef.current) return
    const enabledTools = tools.filter(t => t.enabled).map(t => t.id)
    onToolsStateChange?.({ enabledTools, toolConfigs })
  }, [tools, toolConfigs, onToolsStateChange])

  // Emit runtime upward
  useEffect(() => {
    if (applyingLoadedRef.current) return
    onAgentRuntimeChange?.(agentRuntime)
  }, [agentRuntime, onAgentRuntimeChange])

  // Emit connected MCP servers upward
  useEffect(() => {
    const connected = mcpServers.filter(s => s.status === 'connected').map(s => s.id)
    onMCPServersChange?.(connected)
  }, [mcpServers, onMCPServersChange])

  // Apply loaded snapshot (when loading a past run), only if values differ
  useEffect(() => {
    if (!loadedSnapshot) return

    const currentEnabled = tools.filter(t => t.enabled).map(t => t.id)
    const currentSnapshot = {
      agentRuntime,
      toolsSnapshot: { enabledTools: currentEnabled, toolConfigs },
      mcpServers: mcpServers.filter(s => s.status === 'connected').map(s => s.id)
    }

    const desiredSnapshot = {
      agentRuntime: loadedSnapshot.agentRuntime ?? agentRuntime,
      toolsSnapshot: {
        enabledTools: loadedSnapshot.toolsSnapshot?.enabledTools ?? currentEnabled,
        toolConfigs: loadedSnapshot.toolsSnapshot?.toolConfigs ?? toolConfigs
      },
      mcpServers: loadedSnapshot.mcpServers ?? currentSnapshot.mcpServers
    }

    const currentHash = hash(currentSnapshot)
    const desiredHash = hash(desiredSnapshot)
    if (currentHash === desiredHash) return

    applyingLoadedRef.current = true
    // Apply runtime if different
    if (desiredSnapshot.agentRuntime !== agentRuntime) {
      setAgentRuntime(desiredSnapshot.agentRuntime)
    }
    // Apply tools enabled states if different
    const desiredEnabled = desiredSnapshot.toolsSnapshot.enabledTools
    if (!arraysEqual(currentEnabled, desiredEnabled)) {
      setTools(prev => prev.map(t => ({ ...t, enabled: desiredEnabled.includes(t.id) })))
    }
    // Apply tool configs if different
    if (hash(toolConfigs) !== hash(desiredSnapshot.toolsSnapshot.toolConfigs)) {
      setToolConfigs(desiredSnapshot.toolsSnapshot.toolConfigs || {})
    }
    // Release guard on next tick after state updates flush
    setTimeout(() => { applyingLoadedRef.current = false }, 0)
  }, [loadedSnapshot, agentRuntime, tools, toolConfigs, mcpServers])

  const toggleTool = (toolId: string) => {
    const newExpanded = new Set(expandedTools)
    if (newExpanded.has(toolId)) {
      newExpanded.delete(toolId)
    } else {
      newExpanded.add(toolId)
    }
    setExpandedTools(newExpanded)
  }

  const toggleServer = (serverId: string) => {
    const newExpanded = new Set(expandedServers)
    if (newExpanded.has(serverId)) {
      newExpanded.delete(serverId)
    } else {
      newExpanded.add(serverId)
    }
    setExpandedServers(newExpanded)
  }

  const toggleToolEnabled = (toolId: string) => {
    setTools(prev => prev.map(tool => 
      tool.id === toolId ? { ...tool, enabled: !tool.enabled } : tool
    ))
  }

  const updateToolConfig = (toolId: string, field: string, value: any) => {
    setToolConfigs(prev => ({
      ...prev,
      [toolId]: {
        ...prev[toolId],
        [field]: value
      }
    }))
  }

  // Generate markdown configuration in Claude slash command format
  const generateMarkdownConfig = () => {
    const enabledTools = tools.filter(t => t.enabled)
    const allowedTools: string[] = []
    
    // Process each enabled tool
    enabledTools.forEach(tool => {
      if (tool.id === 'bash' && toolConfigs[tool.id]) {
        // Special handling for Bash with command patterns
        const allowedCommands = toolConfigs[tool.id].allowedCommandsText
        if (allowedCommands) {
          // Parse patterns like "git *", "npm *"
          const patterns = allowedCommands.split('\n')
            .filter((line: string) => line.trim() && !line.trim().startsWith('#'))
            .map((pattern: string) => `Bash(${pattern.trim()})`)
          allowedTools.push(...patterns)
        } else {
          // If no specific commands configured, just add Bash
          allowedTools.push('Bash')
        }
      } else if (tool.id === 'webfetch' && toolConfigs[tool.id]) {
        // Special handling for WebFetch with domain restrictions
        const domains = toolConfigs[tool.id].allowedDomainsText
        if (domains) {
          const domainList = domains.split('\n')
            .filter((line: string) => line.trim() && !line.trim().startsWith('#'))
            .map((domain: string) => `WebFetch(domain:${domain.trim()})`)
          allowedTools.push(...domainList)
        } else {
          allowedTools.push('WebFetch')
        }
      } else if (tool.id === 'read' && toolConfigs[tool.id]) {
        // Special handling for Read with path restrictions
        const paths = toolConfigs[tool.id].allowedPathsText
        if (paths) {
          const pathList = paths.split('\n')
            .filter((line: string) => line.trim() && !line.trim().startsWith('#'))
            .map((path: string) => `Read(${path.trim()})`)
          allowedTools.push(...pathList)
        } else {
          allowedTools.push('Read')
        }
      } else if (tool.id === 'write' && toolConfigs[tool.id]) {
        // Special handling for Write with path restrictions
        const paths = toolConfigs[tool.id].allowedPathsText
        if (paths) {
          const pathList = paths.split('\n')
            .filter((line: string) => line.trim() && !line.trim().startsWith('#'))
            .map((path: string) => `Write(${path.trim()})`)
          allowedTools.push(...pathList)
        } else {
          allowedTools.push('Write')
        }
      } else {
        // Simple tools just get their name
        allowedTools.push(tool.name)
      }
    })
    
    // Get agent name and description from somewhere (could be props or context)
    const agentName = 'Claude Code Assistant'
    const description = 'AI assistant for development tasks'
    
    // Generate markdown in Claude slash command format
    return `---
allowed-tools: ${allowedTools.join(', ')}
description: ${description}
---

## Context

You are ${agentName}, an AI assistant with access to various development tools.

## Instructions

Help the user with their coding tasks using the allowed tools above.

## Your Task

[User prompt will go here]`
  }

  const enabledToolsCount = tools.filter(t => t.enabled).length
  const allToolsEnabled = tools.length > 0 && tools.every(t => t.enabled)

  // Toggle all tools on/off
  const toggleAllTools = () => {
    const newState = !allToolsEnabled
    setTools(prev => prev.map(tool => ({ ...tool, enabled: newState })))
  }

  // Update markdown when view mode changes or tools/configs change
  useEffect(() => {
    if (viewMode === 'markdown') {
      setMarkdownConfig(generateMarkdownConfig())
    }
  }, [viewMode, tools, toolConfigs])

  // Auto-resize textarea to fit content
  useEffect(() => {
    if (textareaRef.current && viewMode === 'markdown') {
      textareaRef.current.style.height = 'auto'
      textareaRef.current.style.height = `${textareaRef.current.scrollHeight}px`
    }
  }, [markdownConfig, viewMode])

// (Run History moved to right-side panel in OutputPanel)

  return (
    <div className="h-full flex flex-col">
      <div className="p-4 border-b">
        <div className="flex flex-wrap items-center gap-2">
          <div className="min-w-0 flex-1">
            <h2 className="text-base font-semibold truncate">Agent Details</h2>
            <p className="text-xs text-muted-foreground mt-1">
              Runtime, tools, and context sources
            </p>
          </div>
          <div className="flex items-center ml-auto shrink-0">
            <Button
              size="icon"
              variant="outline"
              onClick={() => setViewMode(viewMode === 'ui' ? 'markdown' : 'ui')}
              className="h-7 w-7"
              aria-label={viewMode === 'ui' ? 'Switch to Markdown view' : 'Switch to UI Config view'}
              title={viewMode === 'ui' ? 'Switch to Markdown view' : 'Switch to UI Config view'}
            >
              {viewMode === 'ui' ? (
                <Code className="h-3.5 w-3.5" />
              ) : (
                <Settings className="h-3.5 w-3.5" />
              )}
              <span className="sr-only">{viewMode === 'ui' ? 'Markdown' : 'UI Config'}</span>
            </Button>
          </div>
        </div>
      </div>

      <ScrollArea className="flex-1">
        {viewMode === 'ui' ? (
          <div className="p-4 space-y-6">
          {/* Agent Runtime Section */}
          <div>
            <div className="flex items-center gap-2 mb-3">
              <ChevronDown className="h-4 w-4" />
              <span className="text-sm font-medium">Agent Runtime</span>
            </div>
            <Select value={agentRuntime} onValueChange={setAgentRuntime}>
              <SelectTrigger className="w-full">
                <SelectValue placeholder="Select runtime" />
              </SelectTrigger>
              <SelectContent>
                <SelectItem value="claude-code">Claude Code (Anthropic CLI)</SelectItem>
                <SelectItem value="gitlab-duo">GitLab Duo Agent</SelectItem>
                <SelectItem value="openai-codex">OpenAI Codex</SelectItem>
                <SelectItem value="google-gemini">Google Gemini</SelectItem>
                <SelectItem value="amazon-q">Amazon Q</SelectItem>
              </SelectContent>
            </Select>
            <p className="text-xs text-muted-foreground mt-2">
              Runtime determines available tools and capabilities
            </p>
          </div>

          {/* Native Tools Section */}
          <div>
            <div className="flex items-center justify-between mb-3">
              <div className="flex items-center gap-2">
                <ChevronDown className="h-4 w-4" />
                <span className="text-sm font-medium">Native Tools</span>
              </div>
              <div className="flex items-center gap-2">
                <Badge variant="secondary" className="text-xs">
                  {enabledToolsCount}/{tools.length}
                </Badge>
                <Switch
                  checked={allToolsEnabled}
                  onCheckedChange={toggleAllTools}
                  className="h-4 w-7"
                  aria-label="Toggle all tools"
                />
              </div>
            </div>

            <div className="space-y-1 pl-6">
              {tools.map((tool) => {
                const isExpanded = expandedTools.has(tool.id)
                const hasConfig = tool.configurable
                
                return (
                  <div key={tool.id} className="space-y-1">
                    {/* Compact Tool Row */}
                    <div className="flex items-center gap-2 py-1 px-2 rounded hover:bg-muted/50 group">
                      {hasConfig ? (
                        <button
                          onClick={() => toggleTool(tool.id)}
                          className="p-0 hover:bg-transparent"
                        >
                          {isExpanded ? (
                            <ChevronDown className="w-3 h-3 text-muted-foreground" />
                          ) : (
                            <ChevronRight className="w-3 h-3 text-muted-foreground" />
                          )}
                        </button>
                      ) : (
                        <div className="w-3" />
                      )}
                      
                      <div className="flex-1 min-w-0">
                        <div className="flex items-center gap-2">
                          <span className="text-sm truncate">{tool.name}</span>
                          {tool.enabled && (
                            <div className="w-2 h-2 bg-green-500 rounded-full" />
                          )}
                        </div>
                      </div>

                      <Switch
                        checked={tool.enabled}
                        onCheckedChange={() => toggleToolEnabled(tool.id)}
                        className="h-4 w-7 data-[state=checked]:bg-green-600"
                      />
                    </div>

                    {/* Expanded Details */}
                    {isExpanded && (
                      <div className="ml-7 pb-2 space-y-3">
                        <div className="text-xs text-muted-foreground bg-muted/30 p-2 rounded">
                          {tool.description}
                        </div>
                        
                        {hasConfig && tool.enabled && tool.config && (
                          <>
                            <Separator />
                            <div className="space-y-2">
                              <div className="flex items-center gap-2">
                                <Settings className="w-3 h-3 text-muted-foreground" />
                                <span className="text-xs font-medium text-muted-foreground uppercase tracking-wide">
                                  Tool Configuration
                                </span>
                              </div>
                              
                              {(() => {
                                // Group paired checkbox/text fields
                                const fields = tool.config.fields || []
                                const renderedKeys = new Set<string>()
                                
                                return fields.map(field => {
                                  if (renderedKeys.has(field.key)) return null
                                  
                                  // Check if this is a checkbox field with a paired text field
                                  if (field.type === 'checkbox-list') {
                                    const textFieldKey = field.key + 'Text'
                                    const textField = fields.find(f => f.key === textFieldKey)
                                    
                                    if (textField) {
                                      renderedKeys.add(field.key)
                                      renderedKeys.add(textFieldKey)
                                      
                                      return (
                                        <SyncedToolConfig
                                          key={field.key}
                                          toolId={tool.id}
                                          checkboxField={field}
                                          textField={textField}
                                          checkboxValue={toolConfigs[tool.id]?.[field.key] || {}}
                                          textValue={toolConfigs[tool.id]?.[textFieldKey] || ''}
                                          onCheckboxChange={(value) => updateToolConfig(tool.id, field.key, value)}
                                          onTextChange={(value) => updateToolConfig(tool.id, textFieldKey, value)}
                                        />
                                      )
                                    }
                                  }
                                  
                                  // Skip text fields that are paired with checkboxes
                                  if (field.key.endsWith('Text')) {
                                    const checkboxKey = field.key.replace('Text', '')
                                    if (fields.find(f => f.key === checkboxKey && f.type === 'checkbox-list')) {
                                      return null
                                    }
                                  }
                                  
                                  // Render standalone fields (not implemented since all are paired now)
                                  return null
                                })
                              })()}
                            </div>
                          </>
                        )}
                      </div>
                    )}
                  </div>
                )
              })}
              
              <div className="mt-3 pt-3 border-t border-border">
                <p className="text-xs text-muted-foreground">
                  Native tools from <strong>Claude Code</strong> runtime.
                  {tools.some(t => t.configurable) && ' Click arrows to configure advanced tools.'}
                </p>
              </div>
            </div>
          </div>

          {/* MCP Servers Section */}
          <div>
            <div className="flex items-center justify-between mb-3">
              <div className="flex items-center gap-2">
                <ChevronDown className="h-4 w-4" />
                <span className="text-sm font-medium">MCP Servers</span>
              </div>
              <Badge variant="secondary" className="text-xs">{mcpServers.length}</Badge>
            </div>
            
            <div className="space-y-1 pl-6">
              {mcpServers.map(server => {
                const isExpanded = expandedServers.has(server.id)
                
                return (
                  <div key={server.id} className="space-y-1">
                    <div className="flex items-center gap-2 py-1 px-2 rounded hover:bg-muted/50">
                      <button
                        onClick={() => toggleServer(server.id)}
                        className="p-0 hover:bg-transparent"
                      >
                        {isExpanded ? (
                          <ChevronDown className="w-3 h-3 text-muted-foreground" />
                        ) : (
                          <ChevronRight className="w-3 h-3 text-muted-foreground" />
                        )}
                      </button>
                      
                      <div className="flex-1 min-w-0">
                        <div className="flex items-center gap-2">
                          <span className="text-sm truncate">{server.name}</span>
                          {server.status === 'connected' && (
                            <div className="w-2 h-2 bg-green-500 rounded-full" />
                          )}
                        </div>
                      </div>
                      
                      <Badge 
                        variant="outline" 
                        className={`text-xs ${
                          server.status === 'connected' 
                            ? 'text-green-600 border-green-600' 
                            : 'text-muted-foreground'
                        }`}
                      >
                        {server.status}
                      </Badge>
                    </div>
                    
                    {isExpanded && (
                      <div className="ml-7 pb-2 space-y-1">
                        {server.tools.map(tool => (
                          <div key={tool} className="flex items-center gap-2 px-2 py-1">
                            <div className="w-2 h-2 bg-green-500 rounded-full" />
                            <span className="text-xs">{tool}</span>
                          </div>
                        ))}
                      </div>
                    )}
                  </div>
                )
              })}
            </div>
          </div>

        </div>
        ) : (
          <div className="p-4">
            <Textarea
              ref={textareaRef}
              value={markdownConfig}
              onChange={(e) => {
                setMarkdownConfig(e.target.value)
                // Auto-resize on change
                if (textareaRef.current) {
                  textareaRef.current.style.height = 'auto'
                  textareaRef.current.style.height = `${textareaRef.current.scrollHeight}px`
                }
              }}
              className="min-h-[200px] font-mono text-xs leading-relaxed resize-none overflow-hidden"
              placeholder="Claude slash command configuration will appear here..."
            />
            <p className="text-xs text-muted-foreground mt-2">
              This markdown format can be saved as a Claude Code slash command for reuse.
            </p>
          </div>
        )}
      </ScrollArea>
    </div>
  )
}
