import { CheckCircle } from 'lucide-react'
import { prettyJson } from './utils'
import { CollapsibleCard } from './CollapsibleCard'
import { Markdown } from '../Markdown'

function formatDuration(ms?: number) {
  if (!ms || ms < 0) return ''
  const sec = Math.floor(ms / 1000)
  const mins = Math.floor(sec / 60)
  const rem = sec % 60
  return mins > 0 ? `${mins}m ${rem}s` : `${rem}s`
}

export function ResultMessage({
  result,
  durationMs,
  numTurns,
  totalCostUsd,
  usage,
  permissionDenials,
  timestamp,
  collapseSignal,
  expandSignal,
  renderMarkdown = true,
}: {
  result?: any
  durationMs?: number
  numTurns?: number
  totalCostUsd?: number
  usage?: any
  permissionDenials?: any[]
  timestamp?: string
  collapseSignal?: number
  expandSignal?: number
  renderMarkdown?: boolean
}) {
  const preview = typeof result === 'string' ? (result.length > 200 ? `${result.slice(0, 200)}…` : result) : undefined

  return (
    <CollapsibleCard
      title="RESULT"
      icon={<CheckCircle className="h-4 w-4" />}
      className="bg-green-50 border-green-200 text-green-900 dark:bg-green-950 dark:border-green-800 dark:text-green-100"
      defaultCollapsed={false}
      preview={preview}
      timestamp={timestamp}
      collapseSignal={collapseSignal}
      expandSignal={expandSignal}
    >
      <div className="text-xs mb-2 opacity-90">
        {durationMs !== undefined && (
          <span className="mr-3">duration: {formatDuration(durationMs)}</span>
        )}
        {numTurns !== undefined && (
          <span className="mr-3">turns: {numTurns}</span>
        )}
        {totalCostUsd !== undefined && (
          <span>cost: ${totalCostUsd.toFixed(4)}</span>
        )}
      </div>
      {result !== undefined ? (
        typeof result === 'string' ? (
          renderMarkdown ? (
            <Markdown text={result} className="mt-1" />
          ) : (
            <div className="whitespace-pre-wrap break-words text-sm">{result}</div>
          )
        ) : (
          <pre className="font-mono text-xs whitespace-pre-wrap break-words overflow-x-auto">
            {prettyJson(result)}
          </pre>
        )
      ) : null}
      {(usage || (permissionDenials && permissionDenials.length)) ? (
        <details className="mt-2">
          <summary className="cursor-pointer text-xs opacity-80">details</summary>
          {usage ? (
            <pre className="font-mono text-xs whitespace-pre-wrap break-words overflow-x-auto mt-1">{prettyJson(usage)}</pre>
          ) : null}
          {permissionDenials && permissionDenials.length ? (
            <pre className="font-mono text-xs whitespace-pre-wrap break-words overflow-x-auto mt-1">{prettyJson(permissionDenials)}</pre>
          ) : null}
        </details>
      ) : null}
    </CollapsibleCard>
  )
}
