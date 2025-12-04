import * as React from 'react'

export type UserMsgInfo = {
  attachments: { kind: string; name?: string }[]
  agentName?: string
  agentVersion?: string
  agentVersionId?: string
  model?: string
  enabledTools?: string[]
  inputTokens?: number
  outputTokens?: number
  totalCostUsd?: number
  approxInputTokens?: number
  runtime?: string
  hasInstructions?: boolean
  enabledToolsCount?: number
  mcpCount?: number
}

const API_BASE = process.env.NEXT_PUBLIC_API_URL || 'http://localhost:3001'

function isUuidV4(id: string): boolean {
  return /^[0-9a-f]{8}-[0-9a-f]{4}-[1-5][0-9a-f]{3}-[89ab][0-9a-f]{3}-[0-9a-f]{12}$/i.test(String(id || ''))
}

export function useUserMessageInfo({
  runId,
  messages,
  userMsg,
}: {
  runId?: string | null
  messages: any[]
  userMsg: any
}): { info: UserMsgInfo; loading: boolean } {
  // 1) Derive from stream (always available)
  const serverInit = React.useMemo(() => (
    messages.find(m => m?.type === 'system' && m?.subtype === 'init' && (m.agentVersion || m.agentVersionId))
  ), [messages])

  const cliInit = React.useMemo(() => (
    messages.find(m => m?.type === 'system' && m?.subtype === 'init' && (m.model || m.tools))
  ), [messages])

  const resultMsg = React.useMemo(() => (
    [...messages].reverse().find(m => m?.type === 'result' || m?.final)
  ), [messages])

  const hasFinal = React.useMemo(() => (
    messages.some(m => m?.type === 'result' || m?.final)
  ), [messages])

  const attachments = React.useMemo(() => (
    Array.isArray(userMsg?.message?.content)
      ? userMsg.message.content
          .filter((it: any) => it && it.type && it.type !== 'text')
          .map((it: any) => ({ kind: String(it.type), name: it?.name }))
      : []
  ), [userMsg])

  const base: UserMsgInfo = React.useMemo(() => {
    // Approximate input tokens from user text length (roughly 4 chars/token)
    let userChars = 0
    try {
      if (Array.isArray(userMsg?.message?.content)) {
        for (const it of userMsg.message.content) {
          if (it && it.type === 'text' && typeof it.text === 'string') userChars += it.text.length
        }
      }
    } catch {}
    const approxInputTokens = userChars > 0 ? Math.ceil(userChars / 4) : undefined

    return {
      attachments,
      agentVersion: serverInit?.agentVersion,
      agentVersionId: serverInit?.agentVersionId,
      model: cliInit?.model,
      enabledTools: Array.isArray(cliInit?.tools) ? cliInit.tools : undefined,
      inputTokens: resultMsg?.usage?.input_tokens,
      outputTokens: resultMsg?.usage?.output_tokens,
      totalCostUsd: resultMsg?.total_cost_usd,
      approxInputTokens,
    }
  }, [attachments, serverInit, cliInit, resultMsg, userMsg])

  // 2) Optionally hydrate from run record once available
  const [hydrated, setHydrated] = React.useState<Partial<UserMsgInfo>>({})
  const [loading, setLoading] = React.useState(false)

  React.useEffect(() => {
    // Only hydrate after the run has completed and the record is persisted
    if (!runId || !hasFinal || !isUuidV4(runId)) return

    let cancelled = false
    const controller = new AbortController()
    let retryTimer: ReturnType<typeof setTimeout> | null = null

    const MAX_ATTEMPTS = 6
    const BASE_DELAY_MS = 500

    async function fetchRunWithRetry(attempt = 0) {
      if (cancelled) return
      setLoading(true)
      try {
        const res = await fetch(`${API_BASE}/runs/${runId}`.trim(), { signal: controller.signal })

        if (res.status === 404) {
          // Likely not persisted yet; backoff and try again up to MAX_ATTEMPTS
          if (attempt < MAX_ATTEMPTS) {
            const delay = Math.min(BASE_DELAY_MS * Math.pow(2, attempt), 8000)
            retryTimer = setTimeout(() => fetchRunWithRetry(attempt + 1), delay)
          }
          return
        }
        if (!res.ok) {
          // Stop on other client errors; retry server/network errors
          if (res.status >= 400 && res.status < 500) return
          if (attempt < MAX_ATTEMPTS) {
            const delay = Math.min(BASE_DELAY_MS * Math.pow(2, attempt), 8000)
            retryTimer = setTimeout(() => fetchRunWithRetry(attempt + 1), delay)
          }
          return
        }

        const run = await res.json()
        if (cancelled) return
        const snap = run?.snapshot || {}
        const tools = snap?.tools || {}
        setHydrated(prev => ({
          ...prev,
          agentName: snap?.agent?.name,
          runtime: snap?.runtime,
          hasInstructions: !!snap?.prompts?.instructions && String(snap.prompts.instructions).trim().length > 0,
          enabledToolsCount: Array.isArray(tools.enabledTools) ? tools.enabledTools.length : undefined,
          mcpCount: Array.isArray(snap?.mcpServers) ? snap.mcpServers.length : undefined,
        }))
      } catch (err) {
        if (!cancelled) {
          if (attempt < MAX_ATTEMPTS) {
            const delay = Math.min(BASE_DELAY_MS * Math.pow(2, attempt), 8000)
            retryTimer = setTimeout(() => fetchRunWithRetry(attempt + 1), delay)
          }
        }
      } finally {
        if (!cancelled) setLoading(false)
      }
    }

    fetchRunWithRetry(0)

    return () => {
      cancelled = true
      controller.abort()
      if (retryTimer) clearTimeout(retryTimer)
    }
  }, [runId, hasFinal])

  return { info: { ...base, ...hydrated }, loading }
}

