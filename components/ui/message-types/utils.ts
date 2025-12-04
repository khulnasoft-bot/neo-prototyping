export function prettyJson(value: any): string {
  if (typeof value === 'string') return value
  try {
    return JSON.stringify(value, null, 2)
  } catch {
    return String(value)
  }
}

export function coerceToolResultContent(value: any): string {
  if (value == null) return ''
  if (typeof value === 'string') return value
  if (Array.isArray(value)) {
    // Try to extract text segments; otherwise stringify each
    const parts = value.map((seg) => {
      if (typeof seg === 'string') return seg
      if (seg && typeof seg === 'object' && 'text' in seg && typeof seg.text === 'string') return seg.text
      try {
        return JSON.stringify(seg, null, 2)
      } catch {
        return String(seg)
      }
    })
    return parts.join('\n\n')
  }
  return prettyJson(value)
}

/**
 * Lightly normalize plain tool text into friendlier Markdown where safe.
 * - Converts "Links: [...]" JSON arrays into a bullet list of [title](url)
 * - Promotes common headings (e.g., "Key Features:")
 * - Turns indented lines immediately following those headings into bullets
 */
export function formatToolTextToMarkdown(input: string): string {
  let text = (input || '').replace(/\r\n/g, '\n')

  // 1) Convert Links: [ ... ] JSON array into Markdown list
  try {
    const linksMatch = text.match(/\bLinks:\s*(\[[\s\S]*?\])/)
    if (linksMatch) {
      const json = JSON.parse(linksMatch[1]) as Array<{ title?: string; url?: string; href?: string; name?: string }>
      const items = Array.isArray(json) ? json : []
      if (items.length > 0) {
        const mdLinks = items
          .map((it) => {
            const title = it?.title || it?.name || it?.url || it?.href || 'link'
            const url = it?.url || it?.href || '#'
            return `- [${title}](${url})`
          })
          .join('\n')
        text = text.replace(linksMatch[0], `Links:\n${mdLinks}`)
      }
    }
  } catch {}

  // 2) Promote common headings to at least bold or h3
  text = text.replace(/^(Key Features|Features|Pros|Cons|Summary|Overview|Links)\s*:\s*$/gim, '### $1')

  // 3) Convert indented lines following promoted headings into a bullet list
  const lines = text.split('\n')
  const out: string[] = []
  let inList = false
  let fenceDepth = 0

  const isFence = (ln: string) => /^\s*```/.test(ln)

  for (let i = 0; i < lines.length; i++) {
    const ln = lines[i]

    if (isFence(ln)) {
      fenceDepth = fenceDepth ? 0 : 1
      out.push(ln)
      continue
    }

    if (!fenceDepth && /^###\s+(Key Features|Features|Pros|Cons|Links)\b/i.test(ln)) {
      // Start potential list block after heading
      inList = true
      out.push(ln)
      continue
    }

    if (inList) {
      if (/^\s*$/.test(ln)) {
        inList = false
        out.push(ln)
        continue
      }
      // If indented with at least 2 spaces and not already a list, bulletize
      if (/^\s{2,}\S/.test(ln) && !/^\s*[-*+]/.test(ln)) {
        out.push(`- ${ln.trim()}`)
        continue
      }
      // If a new heading or enumerated item appears, end list mode
      if (/^\s*\d+\./.test(ln) || /^#{1,6}\s/.test(ln)) {
        inList = false
      }
    }

    out.push(ln)
  }

  return out.join('\n')
}
