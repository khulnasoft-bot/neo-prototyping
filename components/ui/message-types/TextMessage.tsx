import { MessageSquare, User as UserIcon } from 'lucide-react'
import { CollapsibleCard } from './CollapsibleCard'
import { ReactNode } from 'react'

export function TextMessage({
  role,
  text,
  timestamp,
  collapseSignal,
  expandSignal,
  details,
}: {
  role: 'assistant' | 'user'
  text: string
  timestamp?: string
  collapseSignal?: number
  expandSignal?: number
  details?: ReactNode
}) {
  const isAssistant = role === 'assistant'
  const tone = isAssistant
    ? 'bg-purple-50 border-purple-200 text-purple-900 dark:bg-purple-950 dark:border-purple-800 dark:text-purple-100'
    : 'bg-gray-50 border-gray-200 text-gray-900 dark:bg-gray-950 dark:border-gray-800 dark:text-gray-100'

  const align = isAssistant ? 'mr-auto' : 'ml-auto'
  // Assistant uses full column width; User uses ~2/3 column width for clear indentation
  const width = isAssistant
    ? 'w-full max-w-[860px]'
    : 'w-[80%] sm:w-[75%] md:w-[66%] max-w-[760px]'

  const THRESHOLD = 800
  const shouldCollapse = (text || '').length > THRESHOLD
  const preview = shouldCollapse ? `${text.slice(0, 240)}${text.length > 240 ? '…' : ''}` : undefined

  return (
    <CollapsibleCard
      title={isAssistant ? 'ASSISTANT' : 'USER'}
      icon={isAssistant ? <MessageSquare className="h-4 w-4" /> : <UserIcon className="h-4 w-4" />}
      className={`${tone} ${width} ${align} rounded-2xl shadow-sm`}
      defaultCollapsed={shouldCollapse}
      preview={preview}
      timestamp={timestamp}
      collapseSignal={collapseSignal}
      expandSignal={expandSignal}
    >
      <div className="whitespace-pre-wrap break-words">{text || ' '}</div>
      {details ? (
        <div className="mt-2">{details}</div>
      ) : null}
    </CollapsibleCard>
  )
}
