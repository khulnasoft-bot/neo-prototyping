'use client'

import { useEffect, useRef, useState } from 'react'
import { CheckCircle, Clock, Loader2, XCircle, AlertCircle, StopCircle, Code, FileText, History, Send, MoreHorizontal } from 'lucide-react'
import { Badge } from './ui/badge'
import { Button } from './ui/button'
import { ScrollArea } from './ui/scroll-area'
import { Textarea } from './ui/textarea'
import { RadioGroup, RadioGroupItem } from './ui/radio-group'

interface Message {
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

interface StreamingStateLite {
  isStreaming: boolean
  currentToolCallId?: string
  currentToolCallName?: string
}

interface OutputPanelProps {
  onSelectRun?: (runId: string) => void
  output?: string
  isRunning?: boolean
  messages?: Message[]
  executionStatus?: 'ready' | 'initializing' | 'executing' | 'completed' | 'failed' | 'cancelled'
  startTime?: Date | null
  runId?: string | null
  onSubmitFeedback?: (rating: 'pass' | 'fail', comment: string) => void
  streamingState?: StreamingStateLite
  onSubmitPrompt?: (userPrompt: string) => void
  onStop?: () => void
  agentName?: string
  onOpenAgentSwitcher?: () => void
}

import { TextMessage } from './ui/message-types/TextMessage'
import { ToolUseMessage } from './ui/message-types/ToolUseMessage'
import { ToolResultMessage } from './ui/message-types/ToolResultMessage'
import { SystemMessage } from './ui/message-types/SystemMessage'
import { ResultMessage } from './ui/message-types/ResultMessage'
import { RunHistoryPanel } from './run-history-panel'
import { useUserMessageInfo } from './hooks/useUserMessageInfo'

// Types for assistant content items coming from Claude CLI
// Moved to top-level to avoid any JSX parsing quirks in some bundlers when
// type declarations are nested inside component bodies.
type AssistantContentItem =
  | { type: 'text'; text: string }
  | { type: 'tool_use'; id: string; name: string; input: any }

function isAssistantTextItem(item: any): item is { type: 'text'; text: string } {
  return item && item.type === 'text' && typeof item.text === 'string'
}
function isAssistantToolUseItem(item: any): item is { type: 'tool_use'; id: string; name: string; input: any } {
  return item && item.type === 'tool_use' && typeof item.name === 'string'
}

// Helper component to render a user text message plus derived details
function UserTextMessageWithDetails({
  runId,
  messages,
  msg,
  text,
  ts,
  collapseAllSignal,
  expandAllSignal,
}: any) {
  const { info } = useUserMessageInfo({ runId, messages, userMsg: msg })

  const hasAnyDetail = Boolean(
    (info.attachments && info.attachments.length) ||
    info.agentVersion || info.agentVersionId || info.model || info.runtime ||
    info.inputTokens !== undefined || info.outputTokens !== undefined || info.totalCostUsd !== undefined ||
    info.hasInstructions || info.enabledToolsCount !== undefined || info.mcpCount !== undefined
  )

  const details = hasAnyDetail ? (
    <details>
      <summary className="cursor-pointer text-xs opacity-80">details</summary>
      <div className="mt-2">
        {/* Agent row */}
        {(info.agentName || info.runtime || info.agentVersion || info.model) && (
          <div className="flex flex-wrap gap-2">
            {(info.agentName || info.runtime) ? (
              <span className="inline-flex items-center rounded-md border px-2 py-0.5 text-[11px] bg-muted/50 border-border">agent: {info.agentName || info.runtime}</span>
            ) : null}
            {info.agentVersion ? (
              <span className="inline-flex items-center rounded-md border px-2 py-0.5 text-[11px] bg-muted/50 border-border">v{info.agentVersion}</span>
            ) : null}
            {info.model ? (
              <span className="inline-flex items-center rounded-md border px-2 py-0.5 text-[11px] bg-muted/50 border-border">model: {info.model}</span>
            ) : null}
          </div>
        )}
        {/* Usage row */}
        {(info.inputTokens !== undefined || info.outputTokens !== undefined || info.totalCostUsd !== undefined || info.approxInputTokens !== undefined) && (
          <div className="flex flex-wrap gap-2 mt-2">
            {info.inputTokens !== undefined ? (
              <span className="inline-flex items-center rounded-md border px-2 py-0.5 text-[11px] bg-muted/50 border-border">input: {info.inputTokens}</span>
            ) : info.approxInputTokens !== undefined ? (
              <span className="inline-flex items-center rounded-md border px-2 py-0.5 text-[11px] bg-muted/50 border-border">input ≈ {info.approxInputTokens}</span>
            ) : null}
            {info.outputTokens !== undefined ? (
              <span className="inline-flex items-center rounded-md border px-2 py-0.5 text-[11px] bg-muted/50 border-border">output: {info.outputTokens}</span>
            ) : null}
            {info.totalCostUsd !== undefined ? (
              <span className="inline-flex items-center rounded-md border px-2 py-0.5 text-[11px] bg-muted/50 border-border">cost: ${info.totalCostUsd.toFixed(4)}</span>
            ) : null}
          </div>
        )}
        {/* Context row */}
        {(info.hasInstructions !== undefined || info.enabledToolsCount !== undefined || info.mcpCount !== undefined) && (
          <div className="flex flex-wrap gap-2 mt-2">
            {info.hasInstructions ? (
              <span className="inline-flex items-center rounded-md border px-2 py-0.5 text-[11px] bg-muted/50 border-border">+instructions</span>
            ) : null}
            {info.enabledToolsCount !== undefined ? (
              <span className="inline-flex items-center rounded-md border px-2 py-0.5 text-[11px] bg-muted/50 border-border">tools: {info.enabledToolsCount}</span>
            ) : null}
            {info.mcpCount !== undefined ? (
              <span className="inline-flex items-center rounded-md border px-2 py-0.5 text-[11px] bg-muted/50 border-border">mcp: {info.mcpCount}</span>
            ) : null}
          </div>
        )}
        {/* Attachments row */}
        {info.attachments && info.attachments.length ? (
          <div className="flex flex-wrap gap-2 mt-2">
            {info.attachments.map((a: any, i: number) => (
              <span key={i} className="inline-flex items-center rounded-md border px-2 py-0.5 text-[11px] bg-muted/50 border-border">
                {a.kind}{a.name ? `: ${a.name}` : ''}
              </span>
            ))}
          </div>
        ) : null}
      </div>
    </details>
  ) : null

  return (
    <TextMessage
      role="user"
      text={text}
      timestamp={ts}
      collapseSignal={collapseAllSignal}
      expandSignal={expandAllSignal}
      details={details}
    />
  )
}

export function OutputPanel({ 
  output = '',
  isRunning = false,
  messages = [],
  executionStatus = 'ready',
  startTime = null,
  runId = null,
  onSubmitFeedback,
  streamingState,
  onSubmitPrompt,
  onStop,
  onSelectRun,
  agentName,
  onOpenAgentSwitcher
}: OutputPanelProps) {
  const scrollRef = useRef<HTMLDivElement>(null)
  const [currentTime, setCurrentTime] = useState<string>('')
  const [elapsedTime, setElapsedTime] = useState<string>('')
  const [viewMode, setViewMode] = useState<'formatted' | 'raw'>('formatted')
  const [copied, setCopied] = useState(false)
  const [rating, setRating] = useState<'pass' | 'fail' | null>(null)
  const [comment, setComment] = useState('')
  const [feedbackSubmitted, setFeedbackSubmitted] = useState(false)
  // Sticky/feedback banner state
  const [showFeedbackBanner, setShowFeedbackBanner] = useState(false)
  const [feedbackState, setFeedbackState] = useState<'idle' | 'rated' | 'submitted'>('idle')
  const [selectedRating, setSelectedRating] = useState<'pass' | 'fail' | null>(null)
  const [commentText, setCommentText] = useState('')
  const [submitPending, setSubmitPending] = useState(false)
  // Header actions menu state
  const [actionsOpen, setActionsOpen] = useState(false)
  const actionsRef = useRef<HTMLDivElement>(null)

  // Run history sheet
  const [historyOpen, setHistoryOpen] = useState(false)

  // Global collapse/expand controls for message cards
  const [collapseAllSignal, setCollapseAllSignal] = useState(0)
  const [expandAllSignal, setExpandAllSignal] = useState(0)
  // Chat input state
  const [promptText, setPromptText] = useState('')
  // Sticky chat bar measurement
  const chatBarRef = useRef<HTMLDivElement>(null)
  const [chatBarHeight, setChatBarHeight] = useState(0)
  
  // Update time and elapsed time on client side
  useEffect(() => {
    setCurrentTime(new Date().toLocaleString())
    const interval = setInterval(() => {
      setCurrentTime(new Date().toLocaleString())
      
      // Calculate elapsed time if running
      if (startTime) {
        const elapsed = new Date().getTime() - startTime.getTime()
        const seconds = Math.floor(elapsed / 1000) % 60
        const minutes = Math.floor(elapsed / 60000) % 60
        const hours = Math.floor(elapsed / 3600000)
        
        if (hours > 0) {
          setElapsedTime(`${hours.toString().padStart(2, '0')}:${minutes.toString().padStart(2, '0')}:${seconds.toString().padStart(2, '0')}`)
        } else {
          setElapsedTime(`${minutes.toString().padStart(2, '0')}:${seconds.toString().padStart(2, '0')}`)
        }
      } else {
        setElapsedTime('')
      }
    }, 1000)
    return () => clearInterval(interval)
  }, [startTime])

  // Auto-scroll main output to bottom when new content or messages arrive
  useEffect(() => {
    if (scrollRef.current) {
      scrollRef.current.scrollTop = scrollRef.current.scrollHeight
    }
  }, [output, messages])

  // Measure sticky wrapper height (feedback banner + chat card) and update padding for scroll area
  useEffect(() => {
    if (!chatBarRef.current || typeof ResizeObserver === 'undefined') return
    const ro = new ResizeObserver(entries => {
      const h = entries[0]?.contentRect?.height || 0
      setChatBarHeight(h)
    })
    ro.observe(chatBarRef.current)
    return () => ro.disconnect()
  }, [])

  // Determine feedback banner visibility/state from server (canonical) per run
  useEffect(() => {
    const completed = executionStatus === 'completed' || executionStatus === 'failed' || executionStatus === 'cancelled'
    if (!runId || !completed) { setShowFeedbackBanner(false); return }

    const API_BASE = process.env.NEXT_PUBLIC_API_URL || 'http://localhost:3001'
    ;(async () => {
      try {
        const res = await fetch(`${API_BASE}/feedback?runId=${runId}&limit=1&order=desc`)
        const items = await res.json()
        if (Array.isArray(items) && items.length > 0) {
          setShowFeedbackBanner(true)
          setFeedbackState('submitted')
          setFeedbackSubmitted(true)
          const latest = items[0]
          const r = latest?.feedback?.rating
          const c = latest?.feedback?.comment || ''
          if (r === 'pass' || r === 'fail') setSelectedRating(r)
          setCommentText(c)
        } else {
          setShowFeedbackBanner(true)
          setFeedbackState('idle')
          setFeedbackSubmitted(false)
          setSelectedRating(null)
          setCommentText('')
        }
      } catch (e) {
        // Fallback to showing banner in idle state on error
        setShowFeedbackBanner(true)
        setFeedbackState('idle')
      }
    })()
  }, [runId, executionStatus])

  // Reset feedback state when run changes or a new run starts
  useEffect(() => {
    setRating(null)
    setComment('')
    setFeedbackSubmitted(false)
  }, [runId, isRunning])

  const submitFeedback = async () => {
    if (!onSubmitFeedback || !runId || !selectedRating) return
    if (!commentText.trim()) return
    setSubmitPending(true)
    try {
      await onSubmitFeedback(selectedRating, commentText)
      setFeedbackSubmitted(true)
      setFeedbackState('submitted')
    } finally {
      setSubmitPending(false)
    }
  }
  const dismissFeedback = () => { setShowFeedbackBanner(false) }

  // Close header actions menu on outside click / escape
  useEffect(() => {
    if (!actionsOpen) return
    const onDocClick = (e: MouseEvent) => {
      if (actionsRef.current && !actionsRef.current.contains(e.target as Node)) {
        setActionsOpen(false)
      }
    }
    const onKey = (e: KeyboardEvent) => {
      if (e.key === 'Escape') setActionsOpen(false)
    }
    document.addEventListener('mousedown', onDocClick)
    document.addEventListener('keydown', onKey)
    return () => {
      document.removeEventListener('mousedown', onDocClick)
      document.removeEventListener('keydown', onKey)
    }
  }, [actionsOpen])

  // Format output lines with timestamps
  const formatOutput = (text: string) => {
    if (!text) return []
    
    return text.split('\n').filter(line => line.trim()).map(line => {
      const timestamp = currentTime ? new Date().toLocaleTimeString() : ''
      let type = 'default'
      
      if (line.includes('Error') || line.includes('Failed')) {
        type = 'error'
      } else if (line.includes('Success') || line.includes('Complete')) {
        type = 'success'
      } else if (line.includes('Running') || line.includes('Processing')) {
        type = 'info'
      }
      
      return { line, timestamp, type }
    })
  }

  const outputLines = formatOutput(output)

  const handleCopy = async () => {
    let textToCopy = ''
    
    if (messages.length > 0) {
      if (viewMode === 'formatted') {
        // Copy formatted messages as readable text
        textToCopy = messages
          .filter(msg => {
            // Filter out tool use/result messages to avoid duplication
            if (msg.type === 'tool_use' || msg.type === 'tool_result') {
              return false;
            }
            
            // Filter out empty messages
            const hasContent =
              msg.error ||
              msg.message?.content?.[0]?.text ||
              msg.result ||
              (msg.content && msg.content !== '') ||
              msg.subtype === 'init';
            
            return hasContent;
          })
          .map(msg => {
            const type = msg.type.toUpperCase()
            const time = new Date(msg.timestamp).toLocaleTimeString()
            const content = msg.error ||
                         msg.message?.content?.[0]?.text ||
                         msg.result ||
                         (typeof msg.content === 'string' ? msg.content : JSON.stringify(msg.content, null, 2)) ||
                         (msg.subtype === 'init' ? `Session: ${msg.session_id?.slice(0, 8)}... | Model: ${msg.model}` : 'No content')
            
            return `[${time}] ${type}: ${content}`
          })
          .join('\n\n')
      } else {
        // Copy raw JSON
        textToCopy = JSON.stringify(messages, null, 2)
      }
    } else if (output) {
      // Fallback to output if no messages
      textToCopy = output
    }
    
    if (textToCopy) {
      try {
        await navigator.clipboard.writeText(textToCopy)
        setCopied(true)
        setTimeout(() => setCopied(false), 2000)
      } catch (err) {
        console.error('Failed to copy:', err)
      }
    }
  }

  function renderMessageCards(msg: any, msgIndex: number) {
    const ts = msg.timestamp
    const cards: JSX.Element[] = []

    // Assistant messages: could include multiple content items
    if (msg.type === 'assistant' && Array.isArray(msg.message?.content)) {
      (msg.message.content as AssistantContentItem[]).forEach((item, i) => {
        if (isAssistantTextItem(item)) {
          cards.push(
            <TextMessage key={`m-${msgIndex}-a-text-${i}`} role="assistant" text={item.text} timestamp={ts} collapseSignal={collapseAllSignal} expandSignal={expandAllSignal} />
          )
        } else if (isAssistantToolUseItem(item)) {
          cards.push(
            <ToolUseMessage key={`m-${msgIndex}-a-tool-${i}`} id={item.id} name={item.name} input={item.input} timestamp={ts} collapseSignal={collapseAllSignal} expandSignal={expandAllSignal} pending={streamingState?.currentToolCallId === item.id} />
          )
        }
      })
      return cards
    }

    // User plain text messages
    if (msg.type === 'user' && Array.isArray(msg.message?.content)) {
      const textItems = (msg.message.content as any[]).filter(it => it && it.type === 'text' && typeof it.text === 'string')
      if (textItems.length) {
        textItems.forEach((it, i) => {
          cards.push(
            <UserTextMessageWithDetails
              key={`m-${msgIndex}-u-text-${i}`}
              runId={runId}
              messages={messages}
              msg={msg}
              text={it.text}
              ts={ts}
              collapseAllSignal={collapseAllSignal}
              expandAllSignal={expandAllSignal}
            />
          )
        })
        return cards
      }
    }

    // User tool_result messages
    if (msg.type === 'user' && Array.isArray(msg.message?.content) && msg.message.content[0]?.type === 'tool_result') {
      const tr = msg.message.content[0]
      cards.push(
        <ToolResultMessage
          key={`m-${msgIndex}-u-tool-result`}
          toolUseId={tr.tool_use_id}
          content={tr.content}
          isError={!!tr.is_error}
          timestamp={ts}
          collapseSignal={collapseAllSignal}
          expandSignal={expandAllSignal}
        />
      )
      return cards
    }

    // System messages (e.g., init)
    if (msg.type === 'system') {
      cards.push(
        <SystemMessage
          key={`m-${msgIndex}-system`}
          subtype={msg.subtype}
          sessionId={msg.session_id}
          model={msg.model}
          tools={msg.tools}
          timestamp={ts}
          collapseSignal={collapseAllSignal}
          expandSignal={expandAllSignal}
        />
      )
      return cards
    }

    // Final result / done
    if (msg.type === 'result' || msg.type === 'done' || msg.final) {
      cards.push(
        <ResultMessage
          key={`m-${msgIndex}-result`}
          result={msg.result}
          durationMs={msg.duration_ms}
          numTurns={msg.num_turns}
          totalCostUsd={msg.total_cost_usd}
          usage={msg.usage}
          permissionDenials={msg.permission_denials || msg.permissionDenials}
          timestamp={ts}
          collapseSignal={collapseAllSignal}
          expandSignal={expandAllSignal}
        />
      )
      return cards
    }

    // Error fallback
    if (msg.type === 'error') {
      cards.push(
        <div key={`m-${msgIndex}-error`} className="p-3 rounded-md border text-sm bg-red-50 border-red-200 text-red-900 dark:bg-red-950 dark:border-red-800 dark:text-red-100">
          <div className="font-semibold text-xs mb-1 opacity-70">ERROR</div>
          <div className="whitespace-pre-wrap break-words">{msg.error || 'Unknown error'}</div>
          {ts ? <div className="text-xs opacity-60 mt-2">{new Date(ts).toLocaleTimeString()}</div> : null}
        </div>
      )
      return cards
    }

    // Generic fallback: try to show text if present, else JSON
    const text = typeof msg.content === 'string' ? msg.content : msg.message?.content?.[0]?.text
    if (typeof text === 'string' && text.trim().length > 0) {
      const role: 'assistant' | 'user' = msg.type === 'user' ? 'user' : 'assistant'
      cards.push(
        <TextMessage key={`m-${msgIndex}-fallback-text`} role={role} text={text} timestamp={ts} />
      )
      return cards
    }

    cards.push(
      <div key={`m-${msgIndex}-fallback-json`} className="p-3 rounded-md border text-sm bg-muted/50 border-border">
        <div className="font-semibold text-xs mb-1 opacity-70">MESSAGE</div>
        <pre className="font-mono text-xs whitespace-pre-wrap break-words overflow-x-auto">{JSON.stringify(msg, null, 2)}</pre>
        {ts ? <div className="text-xs opacity-60 mt-2">{new Date(ts).toLocaleTimeString()}</div> : null}
      </div>
    )

    return cards
  }

  return (
    <div className="h-full flex flex-col">
      {/* Header */}
      <div className="p-4 border-b overflow-visible">
        <div className="flex items-center justify-between w-full whitespace-nowrap">
          <div className="shrink-0">
            <h2 className="text-base font-semibold">Agent Output</h2>
            <p className="text-xs text-muted-foreground mt-1">
              Real-time execution results and responses
            </p>
          </div>
          
          {/* View Mode Toggle and Copy Button */}
          <div className="flex items-center gap-2 mr-3">
            <Button
              size="sm"
              variant="outline"
              onClick={() => setHistoryOpen(true)}
              className="h-7 px-2 text-xs"
              title="Open run history"
            >
              <History className="h-3 w-3 mr-1" />
              History
            </Button>
            {(messages.length > 0 || output) && (
              <>
                {messages.length > 0 && (
                  <div className="flex items-center gap-1">
                    <Button
                      size="sm"
                      variant={viewMode === 'formatted' ? 'default' : 'outline'}
                      onClick={() => setViewMode('formatted')}
                      className="h-7 px-2 text-xs"
                    >
                      <FileText className="h-3 w-3 mr-1" />
                      Formatted
                    </Button>
                    <Button
                      size="sm"
                      variant={viewMode === 'raw' ? 'default' : 'outline'}
                      onClick={() => setViewMode('raw')}
                      className="h-7 px-2 text-xs"
                    >
                      <Code className="h-3 w-3 mr-1" />
                      Raw
                    </Button>
                  </div>
                )}
                {/* More actions menu */}
                <div ref={actionsRef} className="relative z-10">
                  <Button
                    size="sm"
                    variant="outline"
                    onClick={() => setActionsOpen((v) => !v)}
                    className="h-7 px-2 text-xs"
                    aria-label="More actions"
                    aria-haspopup="menu"
                    aria-expanded={actionsOpen}
                  >
                    <MoreHorizontal className="h-4 w-4" />
                  </Button>
                  {actionsOpen && (
                    <div
                      role="menu"
                      className="absolute right-0 top-[calc(100%+0.25rem)] z-50 w-44 rounded-md border bg-popover text-popover-foreground shadow-md p-1 flex flex-col"
                    >
                      <button
                        role="menuitem"
                        className="w-full text-left px-2 py-1.5 text-sm rounded hover:bg-muted disabled:opacity-50 disabled:pointer-events-none"
                        onClick={() => { setCollapseAllSignal((n) => n + 1); setActionsOpen(false) }}
                        disabled={viewMode !== 'formatted'}
                      >
                        Collapse all
                      </button>
                      <button
                        role="menuitem"
                        className="w-full text-left px-2 py-1.5 text-sm rounded hover:bg-muted disabled:opacity-50 disabled:pointer-events-none"
                        onClick={() => { setExpandAllSignal((n) => n + 1); setActionsOpen(false) }}
                        disabled={viewMode !== 'formatted'}
                      >
                        Expand all
                      </button>
                      <button
                        role="menuitem"
                        className="w-full text-left px-2 py-1.5 text-sm rounded hover:bg-muted disabled:opacity-50 disabled:pointer-events-none"
                        onClick={() => { handleCopy(); setActionsOpen(false) }}
                        disabled={messages.length === 0 && !output}
                      >
                        {copied ? 'Copied!' : 'Copy'}
                      </button>
                    </div>
                  )}
                </div>
              </>
            )}
          </div>
          
          <div className="flex items-center gap-2">
            {elapsedTime && (
              <span className="text-xs text-muted-foreground">
                {elapsedTime}
              </span>
            )}
            <Badge 
              variant={
                executionStatus === 'ready' ? 'outline' :
                executionStatus === 'initializing' ? 'secondary' :
                executionStatus === 'executing' ? 'default' :
                executionStatus === 'completed' ? ('success' as any) :
                executionStatus === 'failed' ? 'destructive' :
                'secondary'
              } 
              className="gap-1"
            >
              {executionStatus === 'ready' && (
                <>
                  <CheckCircle className="h-3 w-3" />
                  Ready
                </>
              )}
              {executionStatus === 'initializing' && (
                <>
                  <AlertCircle className="h-3 w-3 animate-pulse" />
                  Initializing
                </>
              )}
              {executionStatus === 'executing' && (
                <>
                  <Loader2 className="h-3 w-3 animate-spin" />
                  Executing
                </>
              )}
              {executionStatus === 'completed' && (
                <>
                  <CheckCircle className="h-3 w-3" />
                  Completed
                </>
              )}
              {executionStatus === 'failed' && (
                <>
                  <XCircle className="h-3 w-3" />
                  Failed
                </>
              )}
              {executionStatus === 'cancelled' && (
                <>
                  <StopCircle className="h-3 w-3" />
                  Cancelled
                </>
              )}
            </Badge>
          </div>
        </div>
        <div className="text-xs text-muted-foreground mt-2">
          {currentTime}
        </div>
      </div>

      <RunHistoryPanel open={historyOpen} onOpenChange={setHistoryOpen} onSelectRun={onSelectRun} />

      {/* Main Output Area */}
      <div className="flex-1 flex flex-col min-h-0">
        <div className="flex-1 overflow-hidden min-h-0">
          {viewMode === 'formatted' && (isRunning || streamingState?.isStreaming) && (
            <div className="px-4 py-2 border-b bg-muted/30 text-xs flex items-center gap-2">
              <Loader2 className="h-3 w-3 animate-spin" />
              {streamingState?.currentToolCallId || streamingState?.currentToolCallName
                ? <span>Running tool: <span className="font-medium">{streamingState.currentToolCallName || streamingState.currentToolCallId}</span>…</span>
                : <span>Claude is thinking…</span>}
            </div>
          )}
          <ScrollArea className="h-full">
            <div ref={scrollRef} className="p-4" style={{ paddingBottom: `calc(${chatBarHeight}px + env(safe-area-inset-bottom, 0px))` }}>
              {messages && messages.length > 0 ? (
                <div className="space-y-3 max-w-[860px] mx-auto px-2">
                  {viewMode === 'formatted' ? (
                    // Formatted view - typed rendering per message
                    messages.flatMap((msg, msgIndex) => renderMessageCards(msg, msgIndex))
                  ) : (
                    // Raw view - show all messages as JSON
                    messages.map((msg, index) => (
                      <div
                        key={index}
                        className="p-3 rounded-md border bg-muted/50 border-border"
                      >
                        <div className="font-semibold text-xs mb-1 opacity-70">RAW MESSAGE</div>
                        <pre className="whitespace-pre-wrap break-all overflow-wrap-anywhere font-mono text-xs">
                          {JSON.stringify(msg, null, 2)}
                        </pre>
                      </div>
                    ))
                  )}
                </div>
              ) : outputLines.length > 0 ? (
                <div className="space-y-2">
                  {outputLines.map((item, index) => (
                    <div
                      key={index}
                      className={`p-3 rounded-md border text-sm ${
                        item.type === 'error'
                          ? 'bg-red-50 border-red-200 text-red-900 dark:bg-red-950 dark:border-red-800 dark:text-red-100'
                          : item.type === 'success'
                          ? 'bg-green-50 border-green-200 text-green-900 dark:bg-green-950 dark:border-green-800 dark:text-green-100'
                          : item.type === 'info'
                          ? 'bg-blue-50 border-blue-200 text-blue-900 dark:bg-blue-950 dark:border-blue-800 dark:text-blue-100'
                          : 'bg-muted/50 border-border'
                      }`}
                    >
                      <div>{item.line}</div>
                      <div className="text-xs opacity-60 mt-1">{item.timestamp}</div>
                    </div>
                  ))}
                </div>
              ) : (
                <div className="flex items-center justify-center h-full min-h-[200px]">
                  <div className="text-center space-y-3">
                    <div className="w-12 h-12 mx-auto bg-muted rounded-full flex items-center justify-center">
                      <Clock className="h-6 w-6 text-muted-foreground" />
                    </div>
                    <div>
                      <h3 className="font-medium">Ready to Execute</h3>
                      <p className="text-sm text-muted-foreground mt-1 max-w-sm">
                        Use the chat input below to start a run. Configure your agent in the panel to the left.
                      </p>
                    </div>
                  </div>
                </div>
              )}
            </div>
          </ScrollArea>
        </div>


        {/* Sticky wrapper: feedback banner + chat card */}
        <div
          ref={chatBarRef}
          className="sticky bottom-0 z-30 px-4 pb-4 pointer-events-none"
          style={{ paddingBottom: 'max(1rem, env(safe-area-inset-bottom, 0px))' }}
        >
          {/* Compact, persistent feedback banner */}
          {showFeedbackBanner && (
            <div className="pointer-events-auto w-full rounded-lg border bg-white shadow-sm ring-1 ring-black/5 mb-3">
              {feedbackState !== 'submitted' ? (
                <div className="px-3 py-2">
                  <div className="flex items-center justify-between">
                    <div className="text-sm font-medium">Rate this response</div>
                    <button className="text-xs text-muted-foreground hover:opacity-80" onClick={dismissFeedback} aria-label="Dismiss feedback">Not now</button>
                  </div>

                  <div className="mt-2 flex items-center gap-4">
                    <RadioGroup value={selectedRating || ''} onValueChange={(v) => { if (v === 'pass' || v === 'fail') { setSelectedRating(v); setFeedbackState('rated'); setTimeout(() => { try { document.getElementById('feedback-comment')?.focus() } catch {} }, 0) } }} className="flex items-center gap-4">
                      <label className="flex items-center gap-2 text-xs"><RadioGroupItem value="pass" /> Pass</label>
                      <label className="flex items-center gap-2 text-xs"><RadioGroupItem value="fail" /> Fail</label>
                    </RadioGroup>
                  </div>

                  <div className={`mt-3 overflow-hidden transition-all px-px ${feedbackState === 'rated' ? 'max-h-[400px] opacity-100' : 'max-h-0 opacity-0'}`}>
                    <div className="text-xs text-muted-foreground mb-1">Brief reason helps us improve <span className="ml-1 inline-block rounded bg-muted px-1 py-0.5 text-[10px] text-muted-foreground align-middle">Required</span></div>
                    <Textarea
                      id="feedback-comment"
                      value={commentText}
                      onChange={(e) => setCommentText(e.target.value)}
                      variant="subtle"
                      className="min-h-[100px] box-border focus-visible:ring-0 border-border/60 focus-visible:border-border"
                      placeholder="Your comment..."
                    />
                    <div className="mt-2 flex items-center gap-3">
                      <Button size="sm" disabled={!commentText.trim() || submitPending} onClick={submitFeedback} className="h-7 px-3 text-xs">Submit</Button>
                      <button className="text-xs underline" onClick={()=>{ setFeedbackState('idle'); setSelectedRating(null) }}>Change rating</button>
                    </div>
                  </div>
                </div>
              ) : (
                <div className="px-3 py-2 flex items-center justify-between">
                  <div className="text-xs">
                    Thanks for your feedback — <span className="font-medium">{selectedRating === 'pass' ? 'Pass' : 'Fail'}</span>
                  </div>
                  <div className="flex items-center gap-2">
                    <button className="text-xs underline" onClick={()=>{ setFeedbackState('rated') }}>Edit</button>
                    <button className="text-xs text-muted-foreground hover:opacity-80" onClick={dismissFeedback}>Hide</button>
                  </div>
                </div>
              )}
            </div>
          )}

          <div className="pointer-events-auto w-full rounded-xl border bg-white shadow-lg ring-1 ring-black/5">
          <div className="px-3 py-2 border-b bg-muted/30 text-xs text-muted-foreground flex items-center justify-between rounded-t-xl">
              <div className="truncate">
                Chatting with: <span className="font-medium text-foreground">{agentName || 'Current Agent'}</span>
              </div>
              <div className="flex items-center gap-3">
                <button
                  type="button"
                  onClick={() => setShowFeedbackBanner(true)}
                  className="text-xs underline hover:opacity-80"
                  aria-label="Give feedback"
                >
                  Feedback
                </button>
                {onOpenAgentSwitcher && (
                  <button
                    type="button"
                    onClick={() => onOpenAgentSwitcher?.()}
                    className="text-xs underline hover:opacity-80"
                    aria-label="Change agent"
                  >
                    Change
                  </button>
                )}
              </div>
            </div>
            <div className="p-3 flex items-end gap-2 rounded-b-xl">
              <Textarea
                value={promptText}
                onChange={(e) => setPromptText(e.target.value)}
                onKeyDown={(e) => {
                  if (e.key === 'Enter' && !e.shiftKey) {
                    e.preventDefault()
                    const p = promptText.trim()
                    if (p && !isRunning && !streamingState?.isStreaming) {
                      onSubmitPrompt?.(p)
                      setPromptText('')
                    }
                  }
                }}
                placeholder="Ask your agent or type a task..."
                className="min-h-[48px] max-h-[160px]"
                disabled={isRunning || !!streamingState?.isStreaming}
              />
              <div className="flex flex-col gap-2">
                <Button
                  size="sm"
                  className="h-9"
                  onClick={() => {
                    const p = promptText.trim()
                    if (p) {
                      onSubmitPrompt?.(p)
                      setPromptText('')
                    }
                  }}
                  disabled={!promptText.trim() || isRunning || !!streamingState?.isStreaming}
                >
                  <History className="hidden" />
                  <svg className="hidden" />
                  <Send className="h-3 w-3 mr-1" />
                  Send
                </Button>
                {(isRunning || streamingState?.isStreaming) && (
                  <Button size="sm" variant="destructive" className="h-9" onClick={() => onStop?.()}>
                    <StopCircle className="h-3 w-3 mr-1" />
                    Stop
                  </Button>
                )}
              </div>
            </div>
          </div>
        </div>


      </div>
    </div>
  )
}
