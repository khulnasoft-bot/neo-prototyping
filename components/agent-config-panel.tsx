'use client'

import { useState, useEffect } from 'react'
import { ChevronDown } from 'lucide-react'
import { Input } from './ui/input'
import { Label } from './ui/label'
import { Textarea } from './ui/textarea'
import { cn } from '../lib/utils'

interface AgentConfig {
  name: string
  description: string
  systemPrompt: string
  instructions: string
}

interface AgentConfigPanelProps {
  config?: AgentConfig
  onChange?: (config: AgentConfig) => void
  isRunning?: boolean
}

export function AgentConfigPanel({ 
  config = {
    name: 'GitLab DevOps Assistant',
    description: 'An AI assistant specialized in GitLab project management, CI/CD, and code review workflows',
    systemPrompt: '',
    instructions: 'You are a GitLab DevOps Assistant with access to GitLab APIs and project data. Help users manage merge requests, track issues, monitor CI/CD pipelines, and optimize their GitLab workflows. Be concise and provide actionable insights.',
  },
  onChange,
  isRunning = false 
}: AgentConfigPanelProps) {
  const [localConfig, setLocalConfig] = useState<AgentConfig>(config)
  const [showSystemPrompt, setShowSystemPrompt] = useState(false)
  const [showInstructions, setShowInstructions] = useState(false)

  // Keep local inputs in sync when parent config changes (e.g., selecting an agent)
  useEffect(() => {
    setLocalConfig(config)
  }, [config])

  const updateConfig = (field: keyof AgentConfig, value: string) => {
    const newConfig = { ...localConfig, [field]: value }
    setLocalConfig(newConfig)
    onChange?.(newConfig)
  }

  return (
    <div className="h-full flex flex-col">
      <div className="p-4 border-b">
        <h2 className="text-base font-semibold">Agent Configuration</h2>
        <p className="text-xs text-muted-foreground mt-1">
          Define your agent's behavior and available tools
        </p>
      </div>

      <div className="flex-1 overflow-y-auto">
        <div className="p-4 space-y-6">
          {/* Basic Information */}
          <section className="space-y-3">
            <div className="text-xs font-medium text-muted-foreground">Basic Information</div>
            <div className="space-y-2">
              <Label htmlFor="agent-name" className="text-sm">Agent Name</Label>
              <Input
                id="agent-name"
                variant="subtle"
                value={localConfig.name}
                onChange={(e) => updateConfig('name', e.target.value)}
                placeholder="Enter agent name..."
                className="h-9"
                disabled={isRunning}
              />
            </div>
            <div className="space-y-2">
              <Label htmlFor="agent-description" className="text-sm">Description</Label>
              <Textarea
                id="agent-description"
                variant="subtle"
                value={localConfig.description}
                onChange={(e) => updateConfig('description', e.target.value)}
                placeholder="Describe what your agent does..."
                rows={3}
                className="resize-none"
                disabled={isRunning}
              />
            </div>
          </section>

          {/* System Prompt (collapsible) */}
          <section className="space-y-2">
            <button
              type="button"
              onClick={() => setShowSystemPrompt((v) => !v)}
              className="flex items-center gap-2 text-xs text-muted-foreground hover:text-foreground"
              aria-expanded={showSystemPrompt}
              aria-controls="system-prompt-section"
              disabled={isRunning}
            >
              <ChevronDown className={cn('h-4 w-4 transition-transform', showSystemPrompt ? 'rotate-180' : '')} />
              System Prompt
            </button>
            {showSystemPrompt && (
              <div id="system-prompt-section" className="space-y-2">
                <Textarea
                  id="system-prompt"
                  variant="subtle"
                  value={localConfig.systemPrompt}
                  onChange={(e) => updateConfig('systemPrompt', e.target.value)}
                  placeholder="Enter system prompt to define agent behavior..."
                  rows={6}
                  className="font-mono text-sm resize-none"
                  disabled={isRunning}
                />
                <div className="text-xs text-muted-foreground">
                  Characters: {localConfig.systemPrompt.length} | Tokens: ~{Math.ceil(localConfig.systemPrompt.length / 4)}
                </div>
              </div>
            )}
          </section>

          {/* Instructions (collapsible) */}
          <section className="space-y-2">
            <button
              type="button"
              onClick={() => setShowInstructions((v) => !v)}
              className="flex items-center gap-2 text-xs text-muted-foreground hover:text-foreground"
              aria-expanded={showInstructions}
              aria-controls="instructions-section"
              disabled={isRunning}
            >
              <ChevronDown className={cn('h-4 w-4 transition-transform', showInstructions ? 'rotate-180' : '')} />
              Instructions
            </button>
            {showInstructions && (
              <div id="instructions-section" className="space-y-2">
                <Textarea
                  id="instructions"
                  variant="subtle"
                  value={localConfig.instructions}
                  onChange={(e) => updateConfig('instructions', e.target.value)}
                  placeholder="Enter specific instructions for your agent..."
                  rows={4}
                  className="resize-none"
                  disabled={isRunning}
                />
                <div className="text-xs text-muted-foreground">
                  Characters: {localConfig.instructions.length} | Tokens: ~{Math.ceil(localConfig.instructions.length / 4)}
                </div>
              </div>
            )}
          </section>

          {/* Removed User Task and action bar; runs are initiated from Output panel chat input */}
        </div>
      </div>
    </div>
  )
}
