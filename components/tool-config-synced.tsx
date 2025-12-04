'use client'

import { useEffect, useState, useRef } from 'react'
import { Checkbox } from './ui/checkbox'
import { Label } from './ui/label'
import { Textarea } from './ui/textarea'
import { ConfigOption } from '@/lib/claude-code-tools'

interface SyncedToolConfigProps {
  toolId: string
  checkboxField: {
    key: string
    label: string
    options?: ConfigOption[]
  }
  textField: {
    key: string
    label: string
    placeholder?: string
    helperText?: string
  }
  checkboxValue: Record<string, boolean>
  textValue: string
  onCheckboxChange: (value: Record<string, boolean>) => void
  onTextChange: (value: string) => void
}

export function SyncedToolConfig({
  toolId,
  checkboxField,
  textField,
  checkboxValue = {},
  textValue = '',
  onCheckboxChange,
  onTextChange
}: SyncedToolConfigProps) {
  const [localCheckboxStates, setLocalCheckboxStates] = useState<Record<string, boolean>>({})
  const [localTextValue, setLocalTextValue] = useState('')
  const textareaRef = useRef<HTMLTextAreaElement>(null)

  // Initialize from props (display-only defaults; do not mutate parent on mount)
  useEffect(() => {
    if (checkboxField.options) {
      const initialStates: Record<string, boolean> = {}
      checkboxField.options.forEach(option => {
        initialStates[option.id] = checkboxValue?.[option.id] ?? option.checked ?? false
      })
      setLocalCheckboxStates(initialStates)

      // Prepare initial textarea value without notifying parent
      if (!textValue) {
        // Build the same text preview as updateTextFromCheckboxes but keep it local only
        const sections: string[] = []
        let lastComment = ''
        checkboxField.options.forEach(option => {
          if (initialStates[option.id]) {
            if (option.comment && option.comment !== lastComment) {
              if (sections.length > 0) sections.push('')
              sections.push(option.comment)
              lastComment = option.comment
            }
            const lines = option.value.split('\n')
            lines.forEach(line => sections.push(line))
          }
        })
        setLocalTextValue(sections.join('\n'))
      } else {
        setLocalTextValue(textValue)
      }
    }
  }, [])

  // Update text area when checkbox states change
  const updateTextFromCheckboxes = (states: Record<string, boolean>) => {
    if (!checkboxField.options) return

    const sections: string[] = []
    let lastComment = ''

    checkboxField.options.forEach(option => {
      if (states[option.id]) {
        // Add comment if it's different from the last one
        if (option.comment && option.comment !== lastComment) {
          if (sections.length > 0) sections.push('') // Blank line between sections
          sections.push(option.comment)
          lastComment = option.comment
        }
        
        // Add the actual patterns/commands
        const lines = option.value.split('\n')
        lines.forEach(line => sections.push(line))
      }
    })

    const newText = sections.join('\n')
    setLocalTextValue(newText)
    onTextChange(newText)
  }

  const handleCheckboxChange = (optionId: string, checked: boolean) => {
    const newStates = { ...localCheckboxStates, [optionId]: checked }
    setLocalCheckboxStates(newStates)
    onCheckboxChange(newStates) // user-driven change → notify parent
    updateTextFromCheckboxes(newStates) // keep textarea in sync and notify parent via onTextChange inside
  }

  const handleTextChange = (value: string) => {
    setLocalTextValue(value)
    onTextChange(value)
    // Don't sync back to checkboxes - allow manual edits
  }

  // Auto-resize textarea
  useEffect(() => {
    if (textareaRef.current) {
      textareaRef.current.style.height = 'auto'
      textareaRef.current.style.height = `${textareaRef.current.scrollHeight}px`
    }
  }, [localTextValue])

  return (
    <div className="space-y-3">
      {/* Checkboxes */}
      <div className="space-y-2">
        <Label className="text-xs font-medium">{checkboxField.label}</Label>
        <div className="grid grid-cols-1 gap-1.5">
          {checkboxField.options?.map(option => (
            <div key={option.id} className="flex items-center space-x-2">
              <Checkbox
                id={`${toolId}-${checkboxField.key}-${option.id}`}
                checked={localCheckboxStates[option.id] ?? false}
                onCheckedChange={(checked) => handleCheckboxChange(option.id, !!checked)}
                className="h-3 w-3"
              />
              <Label
                htmlFor={`${toolId}-${checkboxField.key}-${option.id}`}
                className="text-xs font-normal cursor-pointer flex-1"
              >
                {option.label}
              </Label>
            </div>
          ))}
        </div>
      </div>

      {/* Text Area */}
      <div className="space-y-1">
        <Label htmlFor={`${toolId}-${textField.key}`} className="text-xs font-medium">
          {textField.label}
        </Label>
        <Textarea
          ref={textareaRef}
          id={`${toolId}-${textField.key}`}
          placeholder={textField.placeholder}
          className="text-xs font-mono resize-none min-h-[100px] whitespace-pre"
          value={localTextValue}
          onChange={(e) => handleTextChange(e.target.value)}
          style={{
            lineHeight: '1.5',
            overflow: 'hidden'
          }}
        />
        {textField.helperText && (
          <p className="text-xs text-muted-foreground">{textField.helperText}</p>
        )}
      </div>
    </div>
  )
}