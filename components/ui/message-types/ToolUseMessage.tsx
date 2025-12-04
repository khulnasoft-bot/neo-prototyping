import { Wrench, Loader2 } from 'lucide-react'
import { prettyJson } from './utils'
import { CollapsibleCard } from './CollapsibleCard'

export function ToolUseMessage({
  id,
  name,
  input,
  timestamp,
  collapseSignal,
  expandSignal,
  pending,
}: {
  id?: string
  name: string
  input: any
  timestamp?: string
  collapseSignal?: number
  expandSignal?: number
  pending?: boolean
}) {
  const preview = (() => {
    const s = prettyJson(input) || ''
    return s.length > 200 ? `${s.slice(0, 200)}…` : s
  })()

  return (
    <CollapsibleCard
      title="TOOL USE"
      subtitle={
        <span className="flex items-center gap-2">
          <span className="font-medium">{name}</span>
          {id ? (
            <span className="text-[10px] px-1.5 py-0.5 rounded bg-blue-100 text-blue-900 dark:bg-blue-900 dark:text-blue-100 border border-blue-200 dark:border-blue-700">{id}</span>
          ) : null}
          {pending ? (
            <span className="inline-flex items-center gap-1 text-[11px] opacity-80">
              <Loader2 className="h-3 w-3 animate-spin" />
              pending
            </span>
          ) : null}
        </span>
      }
      icon={<Wrench className="h-4 w-4" />}
      className="bg-blue-50 border-blue-200 text-blue-900 dark:bg-blue-950 dark:border-blue-800 dark:text-blue-100"
      defaultCollapsed={true}
      preview={preview}
      timestamp={timestamp}
      collapseSignal={collapseSignal}
      expandSignal={expandSignal}
    >
      <pre className="font-mono text-xs whitespace-pre-wrap break-words overflow-x-auto">{prettyJson(input)}</pre>
    </CollapsibleCard>
  )
}
