"use client"

import { useEffect, useState } from 'react'
import { Sheet, SheetContent, SheetHeader, SheetTitle } from './ui/sheet'
import { Badge } from './ui/badge'
import { Button } from './ui/button'

const API_BASE = process.env.NEXT_PUBLIC_API_URL || 'http://localhost:3001'

interface RunSummary {
  runId: string
  startedAt?: string
  completedAt?: string
  durationMs?: number
  agentVersionId?: string
  agentVersion?: string
  runtime?: string
  agentName?: string
  userPrompt?: string
  hasError?: boolean
}

export function RunHistoryPanel({
  open,
  onOpenChange,
  onSelectRun,
}: {
  open: boolean
  onOpenChange: (open: boolean) => void
  onSelectRun?: (runId: string) => void
}) {
  const [runHistory, setRunHistory] = useState<RunSummary[]>([])
  const [historyError, setHistoryError] = useState<string | null>(null)

  const fetchRunHistory = async () => {
    try {
      const res = await fetch(`${API_BASE}/runs?limit=50`)
      if (!res.ok) {
        setHistoryError(`Failed to load runs (${res.status})`)
        setRunHistory([])
        return
      }
      const data = await res.json()
      setRunHistory(Array.isArray(data) ? data : [])
      setHistoryError(null)
    } catch (e: any) {
      setHistoryError(e?.message || 'Failed to load runs')
      setRunHistory([])
    }
  }

  useEffect(() => {
    if (open) fetchRunHistory()
  }, [open])

  return (
    <Sheet open={open} onOpenChange={onOpenChange}>
      <SheetContent side="right" className="w-[28rem] p-0">
        <div className="flex h-full flex-col">
          <div className="px-4 py-3 border-b">
            <SheetHeader>
              <div className="flex items-center justify-between">
                <SheetTitle className="text-sm">Run History</SheetTitle>
                <div className="flex items-center gap-2">
                  <Badge variant="secondary" className="text-xs">{runHistory.length}</Badge>
                  <Button size="sm" variant="outline" className="h-6 px-2 text-[11px]" onClick={fetchRunHistory}>Refresh</Button>
                </div>
              </div>
            </SheetHeader>
          </div>

          <div className="flex-1 overflow-auto p-3 space-y-1">
            {historyError && (
              <div className="text-xs text-red-600">Error: {historyError}</div>
            )}
            {runHistory.length === 0 && !historyError ? (
              <div className="text-xs text-muted-foreground">No runs yet.</div>
            ) : runHistory.length > 0 ? (
              runHistory.map((r, idx) => {
                const index = idx + 1
                const agentName = r.agentName || 'Unnamed Agent'
                const version = r.agentVersion ? `v${r.agentVersion}` : undefined
                const verShort = (r.agentVersionId || '').slice(0, 7)
                const idShort = r.runId.slice(0, 8)
                const started = r.startedAt ? new Date(r.startedAt) : null
                const isToday = started ? (new Date().toDateString() === started.toDateString()) : false
                const timeMain = started ? (isToday ? started.toLocaleTimeString([], { hour: 'numeric', minute: '2-digit' }) : `${started.toLocaleDateString()} ${started.toLocaleTimeString([], { hour: 'numeric', minute: '2-digit' })}`) : '—'

                return (
                  <div key={r.runId} className="flex items-center justify-between gap-2 py-1 px-2 rounded hover:bg-muted/50">
                    <div className="min-w-0">
                      <div className="text-xs truncate font-medium">
                        {index}. {agentName}{version ? ` ${version}` : ''}{r.runtime ? ` • ${r.runtime}` : ''}
                      </div>
                      {r.userPrompt ? (
                        <div className="text-[11px] text-muted-foreground truncate">{r.userPrompt}</div>
                      ) : null}
                      <div className="text-[10px] text-muted-foreground truncate">{timeMain} • ver:{verShort} • id:{idShort}</div>
                    </div>
                    <Button size="sm" variant="outline" className="h-6 px-2 text-[11px]" onClick={() => { onOpenChange(false); onSelectRun?.(r.runId); }}>Load</Button>
                  </div>
                )
              })
            ) : null}
          </div>
        </div>
      </SheetContent>
    </Sheet>
  )
}
