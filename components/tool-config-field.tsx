'use client'

import { useEffect, useState } from 'react'
import { Checkbox } from './ui/checkbox'
import { Label } from './ui/label'
import { Textarea } from './ui/textarea'
import { Input } from './ui/input'
import { ConfigOption } from '@/lib/claude-code-tools'

interface ToolConfigFieldProps {
  toolId: string
  field: {
    key: string
    label: string
    type: 'text' | 'textarea' | 'select' | 'boolean' | 'checkbox-list'
    placeholder?: string
    options?: ConfigOption[]
    defaultValue?: any
    helperText?: string
  }
  value: any
  onChange: (value: any) => void
}

export function ToolConfigField({ toolId, field, value, onChange }: ToolConfigFieldProps) {
  const [textAreaValue, setTextAreaValue] = useState('')
  const [checkboxStates, setCheckboxStates] = useState<Record<string, boolean>>({})

  // For checkbox-list fields paired with a text field
  const isCheckboxField = field.type === 'checkbox-list'
  const isTextareaField = field.type === 'textarea'

  // Initialize checkbox states and text area on mount
  useEffect(() => {
    if (isCheckboxField && field.options) {
      const initialStates: Record<string, boolean> = {}
      field.options.forEach(option => {
        initialStates[option.id] = value?.[option.id] ?? option.checked ?? false
      })
      setCheckboxStates(initialStates)
      updateTextAreaFromCheckboxes(initialStates)
    } else if (isTextareaField && field.key.endsWith('Text')) {
      // Initialize textarea with default checked values if empty
      if (!value) {
        updateTextAreaFromInitialState()
      } else {
        setTextAreaValue(value)
      }
    }
  }, [])

  const updateTextAreaFromInitialState = () => {
    // This would need access to the tool's config to find the checkbox options
    // For now, we'll just set empty
    setTextAreaValue('')
  }

  const updateTextAreaFromCheckboxes = (states: Record<string, boolean>) => {
    if (!field.options) return

    const sections: string[] = []
    let currentSection = ''

    field.options.forEach(option => {
      if (states[option.id]) {
        if (option.comment && option.comment !== currentSection) {
          if (sections.length > 0) sections.push('') // Add blank line between sections
          sections.push(option.comment)
          currentSection = option.comment
        }
        const lines = option.value.split('\n')
        lines.forEach(line => sections.push(line))
      }
    })

    const newValue = sections.join('\n')
    setTextAreaValue(newValue)
    
    // Update the paired text field
    if (field.key.endsWith('Commands') || field.key.endsWith('Paths') || field.key.endsWith('Domains')) {
      const textFieldKey = field.key + 'Text'
      onChange({ [textFieldKey]: newValue })
    }
  }

  const handleCheckboxChange = (optionId: string, checked: boolean) => {
    const newStates = { ...checkboxStates, [optionId]: checked }
    setCheckboxStates(newStates)
    onChange(newStates)
    updateTextAreaFromCheckboxes(newStates)
  }

  const handleTextAreaChange = (newValue: string) => {
    setTextAreaValue(newValue)
    onChange(newValue)
  }

  // Render different field types
  if (field.type === 'checkbox-list' && field.options) {
    return (
      <div className="space-y-2">
        <Label className="text-xs font-medium">{field.label}</Label>
        <div className="grid grid-cols-1 gap-1.5">
          {field.options.map(option => (
            <div key={option.id} className="flex items-center space-x-2">
              <Checkbox
                id={`${toolId}-${field.key}-${option.id}`}
                checked={checkboxStates[option.id] ?? false}
                onCheckedChange={(checked) => handleCheckboxChange(option.id, !!checked)}
                className="h-3 w-3"
              />
              <Label
                htmlFor={`${toolId}-${field.key}-${option.id}`}
                className="text-xs font-normal cursor-pointer flex-1"
              >
                {option.label}
              </Label>
            </div>
          ))}
        </div>
        {field.helperText && (
          <p className="text-xs text-muted-foreground">{field.helperText}</p>
        )}
      </div>
    )
  }

  if (field.type === 'textarea') {
    const lines = textAreaValue.split('\n').length || 1
    const minHeight = Math.max(4, lines + 1)
    
    return (
      <div className="space-y-1">
        <Label htmlFor={`${toolId}-${field.key}`} className="text-xs font-medium">
          {field.label}
        </Label>
        <div className="relative">
          <Textarea
            id={`${toolId}-${field.key}`}
            placeholder={field.placeholder}
            className="text-xs font-mono resize-none"
            style={{ minHeight: `${minHeight * 1.5}rem` }}
            value={textAreaValue || value || ''}
            onChange={(e) => handleTextAreaChange(e.target.value)}
          />
          <style jsx>{`
            textarea {
              line-height: 1.5;
            }
            /* Style comment lines differently */
            textarea:has(#) {
              white-space: pre;
            }
          `}</style>
        </div>
        {field.helperText && (
          <p className="text-xs text-muted-foreground">{field.helperText}</p>
        )}
      </div>
    )
  }

  // Default text input
  return (
    <div className="space-y-1">
      <Label htmlFor={`${toolId}-${field.key}`} className="text-xs font-medium">
        {field.label}
      </Label>
      <Input
        id={`${toolId}-${field.key}`}
        placeholder={field.placeholder}
        className="text-xs"
        value={value || field.defaultValue || ''}
        onChange={(e) => onChange(e.target.value)}
      />
      {field.helperText && (
        <p className="text-xs text-muted-foreground">{field.helperText}</p>
      )}
    </div>
  )
}
