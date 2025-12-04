import { ReactNode, useEffect, useState } from 'react'
import { ChevronDown } from 'lucide-react'

interface CollapsibleCardProps {
  title: string
  subtitle?: ReactNode
  icon?: ReactNode
  className?: string
  defaultCollapsed?: boolean
  preview?: ReactNode
  timestamp?: string
  collapseSignal?: number
  expandSignal?: number
  children: ReactNode
}

export function CollapsibleCard({
  title,
  subtitle,
  icon,
  className,
  defaultCollapsed = false,
  preview,
  timestamp,
  collapseSignal,
  expandSignal,
  children,
}: CollapsibleCardProps) {
  const [isOpen, setIsOpen] = useState<boolean>(!defaultCollapsed)

  useEffect(() => {
    if (typeof collapseSignal === 'number') {
      // whenever collapseSignal changes, collapse
      setIsOpen(false)
    }
     
  }, [collapseSignal])

  useEffect(() => {
    if (typeof expandSignal === 'number') {
      // whenever expandSignal changes, expand
      setIsOpen(true)
    }
     
  }, [expandSignal])

  return (
    <div className={`p-3 rounded-md border text-sm ${className || ''}`}>
      <div className="flex items-start gap-2">
        {icon ? <div className="mt-0.5 text-muted-foreground">{icon}</div> : null}
        <div className="flex-1">
          <div className="flex items-start justify-between">
            <div className="min-w-0">
              <div className="font-semibold text-xs opacity-80 truncate">
                {title}
              </div>
              {subtitle ? (
                <div className="text-[11px] opacity-80 mt-0.5 truncate">
                  {subtitle}
                </div>
              ) : null}
            </div>
            <div className="flex items-center gap-2 ml-3 shrink-0">
              {timestamp ? (
                <div className="text-[10px] opacity-60">
                  {new Date(timestamp).toLocaleTimeString()}
                </div>
              ) : null}
              <button
                aria-label={isOpen ? 'Collapse' : 'Expand'}
                aria-expanded={isOpen}
                className="h-6 w-6 inline-flex items-center justify-center rounded hover:bg-black/5 dark:hover:bg-white/10 transition-colors"
                onClick={() => setIsOpen((v) => !v)}
                type="button"
              >
                <ChevronDown className={`h-4 w-4 transition-transform ${isOpen ? '' : '-rotate-90'}`} />
              </button>
            </div>
          </div>
          <div className="mt-2">
            {isOpen ? (
              <div>{children}</div>
            ) : (
              preview ? (
                <div className="text-xs opacity-80 whitespace-pre-wrap break-words">
                  {preview}
                </div>
              ) : null
            )}
          </div>
        </div>
      </div>
    </div>
  )
}
