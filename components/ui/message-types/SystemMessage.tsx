import { Info } from 'lucide-react'
import { CollapsibleCard } from './CollapsibleCard'

export function SystemMessage({
  subtype,
  sessionId,
  model,
  tools,
  timestamp,
  collapseSignal,
  expandSignal,
}: {
  subtype?: string
  sessionId?: string
  model?: string
  tools?: string[]
  timestamp?: string
  collapseSignal?: number
  expandSignal?: number
}) {
  const extraTools = Math.max(0, (tools?.length || 0) - 3)
  const firstTools = (tools || []).slice(0, 3)

  const preview = (() => {
    const sess = sessionId ? `session ${sessionId.slice(0, 8)}...` : ''
    const mod = model ? `${sess ? ' • ' : ''}model ${model}` : ''
    const toolSummary = tools && tools.length ? `${sess || mod ? ' • ' : ''}tools: ${tools.length}` : ''
    return `${sess}${mod}${toolSummary}`
  })()

  return (
    <CollapsibleCard
      title={`SYSTEM${subtype ? ` • ${subtype}` : ''}`}
      icon={<Info className="h-4 w-4" />}
      className="bg-blue-50 border-blue-200 text-blue-900 dark:bg-blue-950 dark:border-blue-800 dark:text-blue-100"
      defaultCollapsed={true}
      preview={preview}
      timestamp={timestamp}
      collapseSignal={collapseSignal}
      expandSignal={expandSignal}
    >
      {subtype === 'init' ? (
        <div className="space-y-1">
          <div className="flex flex-wrap items-center gap-2">
            {sessionId ? (
              <span className="text-[10px] px-1.5 py-0.5 rounded bg-blue-100 text-blue-900 dark:bg-blue-900 dark:text-blue-100 border border-blue-200 dark:border-blue-700">
                session {sessionId.slice(0, 8)}...
              </span>
            ) : null}
            {model ? (
              <span className="text-[10px] px-1.5 py-0.5 rounded bg-blue-100 text-blue-900 dark:bg-blue-900 dark:text-blue-100 border border-blue-200 dark:border-blue-700">
                model {model}
              </span>
            ) : null}
          </div>
          {firstTools.length ? (
            <div className="text-xs">
              tools: {firstTools.join(', ')}{extraTools > 0 ? `, +${extraTools} more` : ''}
            </div>
          ) : null}
        </div>
      ) : null}
    </CollapsibleCard>
  )
}
