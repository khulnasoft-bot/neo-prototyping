import { ClipboardCheck, TriangleAlert } from 'lucide-react'
import { coerceToolResultContent, prettyJson, formatToolTextToMarkdown } from './utils'
import { CollapsibleCard } from './CollapsibleCard'
import { Markdown } from '../Markdown'

function isLikelyMarkdownText(s: string): boolean {
  if (!s) return false
  // Strong signals of markdown
  if (/```/.test(s)) return true
  if (/^#{1,6}\s/m.test(s)) return true // headings
  if (/^\s*[-*+]\s+/m.test(s)) return true // bullet lists
  if (/^\s*\d+\.\s+/m.test(s)) return true // ordered lists
  if (/\[[^\]]+\]\([^\)]+\)/m.test(s)) return true // links
  if (/^\s*\|.*\|\s*$/m.test(s)) return true // simple table rows

  // If it looks like an ASCII tree or other preformatted text, do NOT treat as MD
  if (/^[\s│├└─]+/m.test(s)) return false

  // Default: not confident it's markdown
  return false
}

export function ToolResultMessage({
  toolUseId,
  content,
  isError,
  timestamp,
  collapseSignal,
  expandSignal,
}: {
  toolUseId?: string
  content: any
  isError?: boolean
  timestamp?: string
  collapseSignal?: number
  expandSignal?: number
}) {
  const tone = isError
    ? 'bg-red-50 border-red-200 text-red-900 dark:bg-red-950 dark:border-red-800 dark:text-red-100'
    : 'bg-green-50 border-green-200 text-green-900 dark:bg-green-950 dark:border-green-800 dark:text-green-100'

  const preview = (() => {
    const s = coerceToolResultContent(content) || ''
    return s.length > 200 ? `${s.slice(0, 200)}…` : s
  })()

  return (
    <CollapsibleCard
      title={`TOOL RESULT${isError ? ' (ERROR)' : ''}`}
      subtitle={toolUseId ? <span className="text-[11px] opacity-80">for: {toolUseId}</span> : undefined}
      icon={isError ? <TriangleAlert className="h-4 w-4" /> : <ClipboardCheck className="h-4 w-4" />}
      className={tone}
      defaultCollapsed={true}
      preview={preview}
      timestamp={timestamp}
      collapseSignal={collapseSignal}
      expandSignal={expandSignal}
    >
      {(() => {
        const isTextLike = typeof content === 'string' || Array.isArray(content)
        const text = isTextLike ? coerceToolResultContent(content) : ''
        if (isTextLike) {
          const normalized = formatToolTextToMarkdown(text)
          return isLikelyMarkdownText(normalized) ? (
            <Markdown text={normalized} className="mt-1 text-xs" />
          ) : (
            <pre className="font-mono text-xs whitespace-pre overflow-x-auto">{text}</pre>
          )
        }
        return (
          <pre className="font-mono text-xs whitespace-pre overflow-x-auto">{prettyJson(content)}</pre>
        )
      })()}
    </CollapsibleCard>
  )
}
