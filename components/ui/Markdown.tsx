'use client'

import React from 'react'
import ReactMarkdown from 'react-markdown'
import remarkGfm from 'remark-gfm'
import type { Components } from 'react-markdown'

export interface MarkdownProps {
  text: string
  className?: string
}

export function Markdown({ text, className }: MarkdownProps) {
  const components: Components = {
    a({ href, children, ...props }) {
      return (
        <a
          href={href || '#'}
          target="_blank"
          rel="noopener noreferrer nofollow"
          className="underline underline-offset-2 hover:opacity-80"
          {...props}
        >
          {children}
        </a>
      )
    },
    code({ inline, className, children, ...props }: any) {
      if (inline) {
        return <code className={className} {...props}>{children}</code>
      }
      return (
        <pre>
          <code className={className} {...props}>{children}</code>
        </pre>
      )
    },
    table({ children }) {
      return (
        <div className="overflow-x-auto">
          <table>{children}</table>
        </div>
      )
    },
    img({ alt }) {
      // Avoid fetching external images by default; render a placeholder
      return <span className="text-[11px] opacity-70">(image: {alt || 'inline'})</span>
    }
  }

  return (
    <div className={["markdown-body", className].filter(Boolean).join(' ')}>
      <ReactMarkdown
        remarkPlugins={[remarkGfm]}
        // Do not allow raw HTML by omitting rehypeRaw
        components={components}
      >
        {text}
      </ReactMarkdown>
    </div>
  )
}
