'use client'

import { useState, useEffect, useRef } from 'react'
import {
  PanelResizeHandle,
  Panel,
  PanelGroup,
} from 'react-resizable-panels'
import { ResourcesPanel } from './resources-panel'
import { AgentConfigPanel } from './agent-config-panel'
import { OutputPanel } from './output-panel'
import { GlobalHeader } from './global-header'
import { AgentSwitcher, type AgentSummary } from './agent-switcher'
const API_BASE = process.env.NEXT_PUBLIC_API_URL || 'http://localhost:3001'

interface AgentConfig {
  name: string
  description: string
  systemPrompt: string
  instructions: string
}

interface Message {
  // existing fields
  type: string
  content?: any
  error?: string
  timestamp: string
  raw?: string
  message?: any
  result?: string
  subtype?: string
  session_id?: string
  model?: string
}

interface StreamingState {
  messages: Message[]
  isStreaming: boolean
  currentToolCallId?: string
  currentToolCallName?: string
  toolNameById: Record<string, string>
  streamingMessage?: Partial<Message>
}

export function PromptEngineeringLayout() {
const [config, setConfig] = useState<AgentConfig>({
    name: 'Claude Code Assistant',
    description: 'An AI assistant powered by Claude Code with access to file operations, search tools, and workflow automation',
    systemPrompt: 'You are a helpful AI assistant.',
    instructions: 'You are Claude Code, an AI assistant with access to file operations, search tools, execution capabilities, and web tools. Help users with coding tasks, file management, and development workflows. Be concise and provide actionable solutions.'
  })
  
  const [isRunning, setIsRunning] = useState(false)
  const [messages, setMessages] = useState<Message[]>([])
const [streamingState, setStreamingState] = useState<StreamingState>({ messages: [], isStreaming: false, toolNameById: {} })
  const [output, setOutput] = useState('')
  const [executionStatus, setExecutionStatus] = useState<'ready' | 'initializing' | 'executing' | 'completed' | 'failed' | 'cancelled'>('ready')
  const [startTime, setStartTime] = useState<Date | null>(null)
  const [toolsConfig, setToolsConfig] = useState<string>('')
  const [agentRuntime, setAgentRuntime] = useState('claude-code')
  const [toolsSnapshot, setToolsSnapshot] = useState<{ enabledTools: string[]; toolConfigs: Record<string, any> }>({ enabledTools: [], toolConfigs: {} })
  const [mcpServersConnected, setMcpServersConnected] = useState<string[]>([])
  const [runId, setRunId] = useState<string | null>(null)
  const [, setAgentVersionId] = useState<string | null>(null)
  const [refreshKey, setRefreshKey] = useState(0)
  const eventSourceRef = useRef<EventSource | null>(null)
  const readerRef = useRef<ReadableStreamDefaultReader<Uint8Array> | null>(null)

  // Agent switcher state
  const [openAgentSwitcher, setOpenAgentSwitcher] = useState(false)
  const [agentsLatest, setAgentsLatest] = useState<AgentSummary[]>([])
  const [agentsAll, setAgentsAll] = useState<AgentSummary[]>([])
  const [selectedAgent, setSelectedAgent] = useState<{
    agentId: string
    agentVersion: string
    agentVersionId: string
    name: string
  } | null>(null)

  // Unsaved changes + draft autosave
  const [isDirty, setIsDirty] = useState(false)
  const [hasDraft, setHasDraft] = useState(false)
  const [saveBump, setSaveBump] = useState<'patch' | 'minor' | 'major'>('patch')

  // Clean up EventSource and reader on unmount
  useEffect(() => {
    return () => {
      if (eventSourceRef.current) {
        eventSourceRef.current.close()
      }
      if (readerRef.current) {
        readerRef.current.cancel()
      }
    }
  }, [])

  async function computeAgentVersionId(snapshot: object): Promise<string> {
    const data = new TextEncoder().encode(JSON.stringify(snapshot))
    const digest = await crypto.subtle.digest('SHA-256', data)
    return Array.from(new Uint8Array(digest)).map(b => b.toString(16).padStart(2, '0')).join('')
  }

  // Build agent snapshot for versioning (matches server shape)
  function buildAgentVersionSnapshot() {
    return {
      snapshotVersion: 1,
      runtime: agentRuntime,
      agent: { name: config.name, description: config.description },
      prompts: { systemPrompt: config.systemPrompt, instructions: config.instructions, userPrompt: '' },
      tools: {
        enabledTools: toolsSnapshot.enabledTools,
        toolConfigs: toolsSnapshot.toolConfigs,
        toolsConfig: toolsConfig
      },
      mcpServers: mcpServersConnected,
    }
  }

  // Agents helpers (prototype)
  async function fetchAgents() {
    try {
      const latest = await fetch(`${API_BASE}/agents`).then(r => r.json())
      const all = await fetch(`${API_BASE}/agents?allVersions=true`).then(r => r.json())
      setAgentsLatest(Array.isArray(latest) ? latest : [])
      setAgentsAll(Array.isArray(all) ? all : [])
    } catch (e) {
      console.error('Failed to fetch agents', e)
    }
  }

  function applyAgentSnapshot(rec: any) {
    const s = rec?.snapshot || {}
    setConfig(c => ({
      ...c,
      name: s.agent?.name || c.name,
      description: s.agent?.description || c.description,
      systemPrompt: s.prompts?.systemPrompt || c.systemPrompt,
      instructions: s.prompts?.instructions || c.instructions
    }))
    setAgentRuntime(s.runtime || 'claude-code')
    setToolsSnapshot({
      enabledTools: s.tools?.enabledTools || [],
      toolConfigs: s.tools?.toolConfigs || {}
    })
    setMcpServersConnected(Array.isArray(s.mcpServers) ? s.mcpServers : [])
    setSelectedAgent({
      agentId: rec.agentId,
      agentVersion: rec.version,
      agentVersionId: rec.agentVersionId,
      name: rec.name
    })
    try {
      if (rec?.agentVersionId) {
        localStorage.setItem('preferredAgentVersionId', rec.agentVersionId)
      }
    } catch {}
  }

  async function loadAgentById(agentId: string) {
    const rec = await fetch(`${API_BASE}/agents/${agentId}`).then(r => r.json())
    applyAgentSnapshot(rec)
  }

  async function loadAgentByVersion(agentVersionId: string) {
    const rec = await fetch(`${API_BASE}/agents/version/${agentVersionId}`).then(r => r.json())
    applyAgentSnapshot(rec)
  }

  async function createNewAgent(name: string) {
    const body = {
      name,
      description: config.description,
      systemPrompt: config.systemPrompt,
      instructions: config.instructions,
      runtime: agentRuntime,
      toolsConfig,
      toolsSnapshot,
      mcpServers: mcpServersConnected
    }
    const rec = await fetch(`${API_BASE}/agents`, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify(body)
    }).then(r => r.json())
    await loadAgentByVersion(rec.agentVersionId)
    await fetchAgents()
  }

  async function saveAsNewVersion(bump: 'patch' | 'minor' | 'major' = 'patch') {
    const name = selectedAgent?.name || config.name || 'New Agent'
    const rec = await fetch(`${API_BASE}/agents`, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({
        name,
        description: config.description,
        systemPrompt: config.systemPrompt,
        instructions: config.instructions,
        runtime: agentRuntime,
        toolsConfig,
        toolsSnapshot,
        mcpServers: mcpServersConnected,
        versionBump: bump
      })
    }).then(r => r.json())
    await loadAgentByVersion(rec.agentVersionId)
    await fetchAgents()
  }

  const handleStopAgent = () => {
    console.log('Stopping agent execution...')
    
    // Cancel the reader if it exists
    if (readerRef.current) {
      readerRef.current.cancel()
      readerRef.current = null
    }
    
    // Close any EventSource connection
    if (eventSourceRef.current) {
      eventSourceRef.current.close()
      eventSourceRef.current = null
    }
    
    // Update states
    setIsRunning(false)
    setExecutionStatus('cancelled')
    setStartTime(null)
    
    // Add a cancelled message
    setMessages(prev => [...prev, {
      type: 'system',
      content: 'Agent execution cancelled by user',
      timestamp: new Date().toISOString()
    }])
    setOutput(prev => prev + (prev ? '\n' : '') + '\n--- Execution cancelled by user ---')
  }

  const handleRunAgent = async (userPrompt: string) => {
    // Validate required fields
    if (!config.systemPrompt || !userPrompt || !userPrompt.trim()) {
      console.error('Missing required fields')
      return
    }

    // Clear previous messages and set initial state
    setMessages([])
    setOutput('')
    setIsRunning(true)
    setExecutionStatus('initializing')
    setStartTime(new Date())
    setStreamingState({ messages: [], isStreaming: true, toolNameById: {} })

    try {
      // Close any existing connection
      if (eventSourceRef.current) {
        eventSourceRef.current.close()
      }

      // Make POST request to get SSE stream with timeout
      const controller = new AbortController()
      const timeoutId = setTimeout(() => controller.abort(), 30000) // 30 second timeout for initial connection

      // Build snapshot and compute agent version hash client-side (excluding userPrompt)
      const snapshot = buildAgentVersionSnapshot()
      const hash = await computeAgentVersionId(snapshot)
      setAgentVersionId(hash)
      
      let response: Response
      try {
        response = await fetch(`${API_BASE}/runs`, {
          method: 'POST',
          headers: {
            'Content-Type': 'application/json',
          },
          body: JSON.stringify({
            agentName: config.name,
            description: config.description,
            systemPrompt: config.systemPrompt,
            instructions: config.instructions,
            userPrompt,
            agentRuntime,
            toolsConfig,
            toolsSnapshot,
            mcpServers: mcpServersConnected,
            agentId: selectedAgent?.agentId,
            agentVersion: selectedAgent?.agentVersion,
            agentVersionId: hash
          }),
          signal: controller.signal
        })
        clearTimeout(timeoutId)
      } catch (fetchError: any) {
        clearTimeout(timeoutId)
        if (fetchError.name === 'AbortError') {
          throw new Error('Connection timeout - server did not respond within 30 seconds')
        } else if (fetchError.message.includes('Failed to fetch')) {
          throw new Error('Failed to connect to server - please ensure the backend is running on port 3001')
        } else {
          throw new Error(`Network error: ${fetchError.message}`)
        }
      }

      if (!response.ok) {
        const errorText = await response.text()
        throw new Error(`HTTP error! status: ${response.status}, message: ${errorText}`)
      }

      // Use the fetch stream directly for SSE
      const reader = response.body?.getReader()
      const decoder = new TextDecoder()

      if (!reader) {
        throw new Error('No response body')
      }

      // Store reader reference for cancellation
      readerRef.current = reader
      
      // Update status to executing after initialization
      setTimeout(() => setExecutionStatus('executing'), 500)

      let buffer = ''
      
      while (true) {
        let result
        try {
          result = await reader.read()
        } catch (readError: any) {
          console.error('Error reading stream:', readError)
          throw new Error(`Stream reading error: ${readError.message || 'Connection lost'}`)
        }
        
        const { done, value } = result
        
        if (done) {
          console.log('Stream complete')
          setIsRunning(false)
          setExecutionStatus('completed')
          setStartTime(null)
          readerRef.current = null
          setStreamingState(prev => ({ ...prev, isStreaming: false, currentToolCallId: undefined, currentToolCallName: undefined }))
          setRefreshKey((k) => k + 1)
          break
        }

        buffer += decoder.decode(value, { stream: true })
        const lines = buffer.split('\n')
        buffer = lines.pop() || ''

        for (const line of lines) {
          const trimmedLine = line.trim()
          if (!trimmedLine) continue
          
          // Handle SSE data lines
          if (trimmedLine.startsWith('data: ')) {
            try {
              const data = JSON.parse(trimmedLine.slice(6))
              console.log('Received message:', data)
              
              const message: Message = {
                ...data,
                timestamp: new Date().toISOString(),
                raw: trimmedLine
              }
              
              setMessages(prev => [...prev, message])
              setStreamingState(prev => ({
                ...prev,
                messages: [...prev.messages, message],
              }))
              
              // Update output based on message type - handle Claude CLI's specific format
              if (data.type === 'assistant' && data.message) {
                // detect tool_use items to track pending tool call
                try {
                  const items = data.message?.content || []
                  for (const it of items) {
                    if (it && it.type === 'tool_use') {
                      setStreamingState(prev => ({
                        ...prev,
                        currentToolCallId: it.id || it.name || 'tool',
                        currentToolCallName: it.name || it.id || 'tool',
                        toolNameById: it.id ? { ...prev.toolNameById, [it.id]: it.name || '' } : prev.toolNameById,
                      }))
                    }
                  }
                } catch {}
                // Claude CLI wraps assistant messages in a message object
                const content = data.message.content?.[0]?.text || ''
                if (content) {
                  setOutput(prev => prev + (prev ? '\n' : '') + content)
                  setStreamingState(prev => ({ ...prev, isStreaming: true, streamingMessage: message }))
                }
              } else if (data.type === 'error') {
                setOutput(prev => prev + (prev ? '\n' : '') + `Error: ${data.error || data.message || 'Unknown error'}`)
                setExecutionStatus('failed')
              } else if (data.type === 'system') {
                // System init message - capture run identifiers if present
                if (data.subtype === 'init') {
                  if (data.runId) setRunId(data.runId)
                  if (data.agentVersionId) setAgentVersionId(data.agentVersionId)
                }
                console.log('System initialized:', data)
              } else if (data.type === 'user') {
                try {
                  const first = Array.isArray(data.message?.content) ? data.message.content[0]
                              : Array.isArray(data.content) ? data.content[0]
                              : null
                  if (first && first.type === 'tool_result' && first.tool_use_id) {
                    setStreamingState(prev => ({
                      ...prev,
                      currentToolCallId: prev.currentToolCallId === first.tool_use_id ? undefined : prev.currentToolCallId,
                      currentToolCallName: prev.currentToolCallName === first.tool_use_id ? undefined : prev.currentToolCallName,
                    }))
                  } else if (first && first.type === 'text' && typeof first.text === 'string') {
                    setOutput(prev => prev + (prev ? '\n' : '') + `User: ${first.text}`)
                  }
                } catch {}
              } else if (data.type === 'result') {
                // Result message includes the final result
                if (data.result) {
                  setOutput(prev => prev + (prev ? '\n' : '') + `\n---\nResult: ${data.result}`)
                }
                console.log('Stream ending - received result message')
                setStreamingState(prev => ({ ...prev, isStreaming: false, currentToolCallId: undefined, currentToolCallName: undefined }))
                setIsRunning(false)
                setExecutionStatus('completed')
                setStartTime(null)
              }
            } catch (e) {
              console.error('Failed to parse SSE message:', trimmedLine, e)
            }
          } else if (trimmedLine.startsWith('event: ')) {
            // Handle custom events like stderr or log
            const eventType = trimmedLine.slice(7)
            console.log('Received event:', eventType)
            
            // Read the next line for event data if it exists
            const nextLine = lines.shift()
            if (nextLine && nextLine.startsWith('data: ')) {
              try {
                const eventData = JSON.parse(nextLine.slice(6))
                console.log(`Event ${eventType} data:`, eventData)
                
                // Display stderr and log events
                if (eventType === 'stderr' && eventData.stderr) {
                  setOutput(prev => prev + (prev ? '\n' : '') + `[stderr] ${eventData.stderr}`)
                } else if (eventType === 'log' && eventData.line) {
                  setOutput(prev => prev + (prev ? '\n' : '') + `[log] ${eventData.line}`)
                }
              } catch (e) {
                console.error('Failed to parse event data:', nextLine, e)
              }
            }
          } else if (trimmedLine.startsWith(':')) {
            // SSE comment (keep-alive)
            console.log('Keep-alive ping received')
          }
        }
      }
    } catch (error) {
      console.error('Error running agent:', error)
      
      // Provide user-friendly error messages
      let errorMessage = 'Unknown error occurred'
      if (error instanceof Error) {
        errorMessage = error.message
        
        // Add helpful suggestions for common errors
        if (error.message.includes('backend is running')) {
          errorMessage += '\n\nPlease ensure the backend server is running with: npm run dev:server'
        } else if (error.message.includes('API key')) {
          errorMessage += '\n\nPlease check your .env file and ensure ANTHROPIC_API_KEY is set correctly'
        } else if (error.message.includes('timeout')) {
          errorMessage += '\n\nThe request took too long. Please try again or check your network connection'
        }
      }
      
      setMessages(prev => [...prev, {
        type: 'error',
        error: errorMessage,
        timestamp: new Date().toISOString()
      }])
      setOutput(prev => prev + (prev ? '\n' : '') + `❌ ${errorMessage}`)
      setIsRunning(false)
      setExecutionStatus('failed')
      setStartTime(null)
      readerRef.current = null
    }
  }

  async function loadRun(rid: string) {
    try {
      const run = await fetch(`${API_BASE}/runs/${rid}`).then(r => r.json())
      // Restore agent context from run if available
      try {
        if (run?.agentVersionId) {
          await loadAgentByVersion(run.agentVersionId)
        } else if (run?.agentId) {
          await loadAgentById(run.agentId)
        }
      } catch (e) {
        console.warn('Could not restore agent from run', e)
      }
      setConfig(c => ({
        ...c,
        name: run.snapshot?.agent?.name || c.name,
        description: run.snapshot?.agent?.description || c.description,
        systemPrompt: run.snapshot?.prompts?.systemPrompt || c.systemPrompt,
        instructions: run.snapshot?.prompts?.instructions || c.instructions
      }))
      setAgentRuntime(run.snapshot?.runtime || 'claude-code')
      setToolsSnapshot({
        enabledTools: run.snapshot?.tools?.enabledTools || [],
        toolConfigs: run.snapshot?.tools?.toolConfigs || {}
      })
      setMcpServersConnected(run.snapshot?.mcpServers || [])
    } catch (e) {
      console.error('Failed to load run', e)
    }
  }

  async function handleSubmitFeedback(rating: 'pass' | 'fail', comment: string) {
    if (!runId) return
    try {
      await fetch(`${API_BASE}/runs/${runId}/feedback`, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ rating, comment })
      })
      setRefreshKey((k) => k + 1)
    } catch (e) {
      console.error('Failed to submit feedback', e)
    }
  }

  // Unsaved detection + local draft autosave (debounced)
  useEffect(() => {
    const t = setTimeout(async () => {
      try {
        const snapshot = buildAgentVersionSnapshot()
        const hash = await computeAgentVersionId(snapshot)
        const currentSaved = selectedAgent?.agentVersionId || null
        // If there is no saved agent yet, treat as Draft but not "Unsaved changes"
        setIsDirty(currentSaved ? hash !== currentSaved : false)
        // Draft autosave
        const draft = { ts: Date.now(), snapshot, name: config.name }
        localStorage.setItem('agent_draft', JSON.stringify(draft))
        setHasDraft(true)
      } catch {}
    }, 1500)
    return () => clearTimeout(t)
  // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [config.name, config.description, config.systemPrompt, config.instructions, agentRuntime, toolsConfig, toolsSnapshot, mcpServersConnected])

  // Clear draft flag when a new version becomes active
  useEffect(() => {
    if (!selectedAgent?.agentVersionId) return
    setHasDraft(false)
    setIsDirty(false)
  }, [selectedAgent?.agentVersionId])

  // Restore last selected agent on mount and fetch lists
  useEffect(() => {
    (async () => {
      try {
        const vid = typeof window !== 'undefined' ? localStorage.getItem('preferredAgentVersionId') : null
        const looksValid = !!vid && vid !== 'undefined' && vid.length >= 8
        if (looksValid) {
          await loadAgentByVersion(vid as string)
        }
      } catch {}
      await fetchAgents()
    })()
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [])

  // Refresh agents when refreshKey changes (e.g., after runs)
  useEffect(() => {
    fetchAgents()
     
  }, [refreshKey])

  return (
    <div className="h-screen w-full flex flex-col">
      <GlobalHeader
        selectedAgent={selectedAgent ? { name: selectedAgent.name, version: selectedAgent.agentVersion, versionId: selectedAgent.agentVersionId } : null}
        isRunning={isRunning}
        onOpenAgentSwitcher={() => setOpenAgentSwitcher(true)}
        isDirty={isDirty}
        hasDraft={hasDraft}
        saveBump={saveBump}
        onChangeSaveBump={setSaveBump}
        onSave={() => saveAsNewVersion(saveBump)}
      />
      <PanelGroup
        direction="horizontal"
        className="flex-1 min-h-0"
      >
        {/* Left Panel - Agent Details */}
        <Panel
          defaultSize={20}
          minSize={15}
          maxSize={30}
          className="bg-background border-r"
        >
          <ResourcesPanel
            onConfigChange={setToolsConfig}
            onAgentRuntimeChange={setAgentRuntime}
            onMCPServersChange={setMcpServersConnected}
            onToolsStateChange={setToolsSnapshot}
            onSelectRun={(rid: string) => loadRun(rid)}
            loadedSnapshot={{ agentRuntime, toolsSnapshot, mcpServers: mcpServersConnected }}
            refreshKey={refreshKey}
          />
        </Panel>

        <PanelResizeHandle className="w-2 bg-gray-200 hover:bg-gray-300 transition-colors" />

        {/* Middle Panel - Agent Configuration */}
        <Panel
          defaultSize={45}
          minSize={30}
          className="bg-background border-r overflow-hidden"
        >
          <AgentConfigPanel
            config={config}
            onChange={setConfig}
            isRunning={isRunning}
          />
        </Panel>

        <PanelResizeHandle className="w-2 bg-gray-200 hover:bg-gray-300 transition-colors" />

        {/* Right Panel - Agent Output */}
        <Panel
          defaultSize={35}
          minSize={20}
className="bg-background overflow-hidden"
        >
          <OutputPanel
            output={output}
            isRunning={isRunning}
            messages={messages}
            executionStatus={executionStatus}
            startTime={startTime}
            runId={runId}
            onSubmitFeedback={handleSubmitFeedback}
            streamingState={{ isStreaming: streamingState.isStreaming, currentToolCallId: streamingState.currentToolCallId, currentToolCallName: streamingState.currentToolCallName }}
            onSubmitPrompt={(p) => handleRunAgent(p)}
            onStop={handleStopAgent}
            onSelectRun={(rid) => loadRun(rid)}
            agentName={selectedAgent?.name || config.name}
            onOpenAgentSwitcher={() => setOpenAgentSwitcher(true)}
          />
        </Panel>
      </PanelGroup>

      <AgentSwitcher
        open={openAgentSwitcher}
        onOpenChange={setOpenAgentSwitcher}
        agentsLatest={agentsLatest}
        agentsAll={agentsAll}
        currentConfig={{
          name: config.name,
          description: config.description,
          systemPrompt: config.systemPrompt,
          instructions: config.instructions,
          runtime: agentRuntime,
          toolsConfig,
          toolsSnapshot,
          mcpServers: mcpServersConnected
        }}
        isRunning={isRunning}
        onSelectAgentId={async (id) => { await loadAgentById(id); setOpenAgentSwitcher(false) }}
        onSelectAgentVersion={async (vid) => { await loadAgentByVersion(vid); setOpenAgentSwitcher(false) }}
        onCreateNewAgent={async (name) => { await createNewAgent(name); setOpenAgentSwitcher(false) }}
        onSaveNewVersion={async (bump) => { await saveAsNewVersion(bump ?? 'patch'); setOpenAgentSwitcher(false) }}
      />
    </div>
  )
}
