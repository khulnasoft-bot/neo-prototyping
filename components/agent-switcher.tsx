"use client"

import * as React from "react"
import { ChevronDown, ChevronRight, PlusCircle, Save } from "lucide-react"
import { Sheet, SheetContent, SheetHeader, SheetTitle, SheetDescription } from "./ui/sheet"
import {
  Command,
  CommandInput,
  CommandList,
  CommandEmpty,
  CommandGroup,
  CommandItem,
  CommandSeparator,
} from "./ui/command"
import { Button } from "./ui/button"
import { Separator } from "./ui/separator"
import { cn } from "../lib/utils"

export type AgentSummary = {
  agentId: string
  agentVersionId: string
  name: string
  version: string
  createdAt: string
}

type AgentVersion = { agentVersionId: string; version: string; createdAt: string }

interface AgentSwitcherProps {
  open: boolean
  onOpenChange: (open: boolean) => void
  agentsLatest: AgentSummary[]
  agentsAll: AgentSummary[]
  currentConfig: {
    name: string
    description: string
    systemPrompt: string
    instructions: string
    runtime: string
    toolsConfig: string
    toolsSnapshot: { enabledTools: string[]; toolConfigs: Record<string, any> }
    mcpServers: string[]
  }
  isRunning?: boolean
  onSelectAgentId: (agentId: string) => void
  onSelectAgentVersion: (agentVersionId: string) => void
  onCreateNewAgent: (name: string) => void
  onSaveNewVersion: (bump?: "patch" | "minor" | "major") => void
}

export function AgentSwitcher(props: AgentSwitcherProps) {
  const {
    open,
    onOpenChange,
    agentsLatest,
    agentsAll,
    currentConfig,
    isRunning = false,
    onSelectAgentId,
    onSelectAgentVersion,
    onCreateNewAgent,
    onSaveNewVersion,
  } = props

  const [query, setQuery] = React.useState("")
  const [expanded, setExpanded] = React.useState<Record<string, boolean>>({})
  const [inlineName, setInlineName] = React.useState(currentConfig.name || "")

  React.useEffect(() => {
    setInlineName(currentConfig.name || "")
  }, [currentConfig.name])

  const filteredLatest = React.useMemo(() => {
    const q = query.trim().toLowerCase()
    if (!q) return agentsLatest
    return agentsLatest.filter((a) => a.name.toLowerCase().includes(q))
  }, [query, agentsLatest])

  const hasExactMatch = React.useMemo(() => {
    const q = query.trim().toLowerCase()
    if (!q) return false
    return agentsLatest.some((a) => a.name.trim().toLowerCase() === q)
  }, [query, agentsLatest])

  const versionsForName = (name: string): AgentVersion[] => {
    const list = agentsAll.filter((a) => a.name.trim().toLowerCase() === name.trim().toLowerCase())
    list.sort((a, b) => new Date(b.createdAt).getTime() - new Date(a.createdAt).getTime())
    return list.map((a) => ({ agentVersionId: a.agentVersionId, version: a.version, createdAt: a.createdAt }))
  }

  return (
    <Sheet open={open} onOpenChange={onOpenChange}>
      <SheetContent side="left" className="h-screen w-[26rem] p-0">
        <div className="flex h-full flex-col">
          <div className="px-4 py-3 border-b">
            <SheetHeader>
              <SheetTitle className="text-sm">Agents</SheetTitle>
              <SheetDescription className="text-xs">
                Select or create an agent for this session
              </SheetDescription>
            </SheetHeader>
          </div>

          <div className="flex-1">
            <Command className="h-full">
              <div className="px-3 pt-3">
                <CommandInput
                  placeholder="Search agents..."
                  value={query}
                  onValueChange={setQuery}
                />
              </div>
              <CommandList>
                <CommandEmpty className="px-3">
                  <div className="py-3 text-sm">
                    No agents found.
                  </div>
                  <div className="px-1 pb-3">
                    <Button
                      size="sm"
                      onClick={() => onCreateNewAgent(query || currentConfig.name || "New Agent")}
                      disabled={isRunning}
                    >
                      <PlusCircle className="h-4 w-4 mr-2" />
                      Create new agent {query ? `“${query}”` : "from current config"}
                    </Button>
                  </div>
                </CommandEmpty>

                <CommandGroup heading="Your agents">
                  {filteredLatest.map((a) => (
                    <div key={a.agentId}>
                      <CommandItem
                        onSelect={() => onSelectAgentId(a.agentId)}
                        className="justify-between"
                      >
                        <div className="flex min-w-0 flex-col">
                          <div className="truncate text-sm">{a.name}</div>
                          <div className="text-xs text-muted-foreground">v{a.version}</div>
                        </div>
                        <button
                          type="button"
                          className="ml-2 inline-flex items-center text-xs text-muted-foreground hover:text-foreground"
                          onClick={(e) => {
                            e.stopPropagation()
                            setExpanded((prev) => ({ ...prev, [a.agentId]: !prev[a.agentId] }))
                          }}
                          title={expanded[a.agentId] ? "Hide versions" : "View versions"}
                        >
                          {expanded[a.agentId] ? (
                            <>
                              <ChevronDown className="h-4 w-4 mr-1" />
                              Versions
                            </>
                          ) : (
                            <>
                              <ChevronRight className="h-4 w-4 mr-1" />
                              Versions
                            </>
                          )}
                        </button>
                      </CommandItem>

                      {expanded[a.agentId] ? (
                        <div className="px-2 pb-2">
                          <div className="ml-6 rounded-md border">
                            {versionsForName(a.name).map((v) => (
                              <button
                                key={v.agentVersionId}
                                className={cn(
                                  "w-full text-left px-3 py-2 text-xs hover:bg-accent hover:text-accent-foreground"
                                )}
                                onClick={() => onSelectAgentVersion(v.agentVersionId)}
                                title={new Date(v.createdAt).toLocaleString()}
                              >
                                v{v.version} • {new Date(v.createdAt).toLocaleDateString()}
                              </button>
                            ))}
                          </div>
                        </div>
                      ) : null}

                      <CommandSeparator />
                    </div>
                  ))}
                </CommandGroup>

                {!hasExactMatch && query.trim() && (
                  <>
                    <CommandSeparator />
                    <CommandGroup heading="Actions">
                      <CommandItem
                        onSelect={() => onCreateNewAgent(query.trim())}
                        disabled={isRunning}
                      >
                        <PlusCircle className="h-4 w-4 mr-2" />
                        Create new agent “{query.trim()}”
                      </CommandItem>
                    </CommandGroup>
                  </>
                )}
              </CommandList>
            </Command>
          </div>

          <Separator />
          <div className="p-3 flex flex-col gap-2">
            <div className="flex gap-2">
              <input
                className="h-9 w-full rounded-md border border-input bg-background px-3 text-sm outline-none"
                placeholder="Agent name"
                value={inlineName}
                onChange={(e) => setInlineName(e.target.value)}
                disabled={isRunning}
              />
              <Button
                size="sm"
                onClick={() => {
                  const name = inlineName || currentConfig.name || "New Agent"
                  onCreateNewAgent(name)
                }}
                disabled={isRunning || !(inlineName || currentConfig.name)}
                title="Save current config as a new agent"
              >
                <PlusCircle className="h-4 w-4 mr-2" />
                Save as new
              </Button>
            </div>
            <div className="flex gap-2">
              <Button
                size="sm"
                variant="outline"
                onClick={() => onSaveNewVersion("patch")}
                disabled={isRunning}
                title="Save current config as a new version (patch)"
              >
                <Save className="h-4 w-4 mr-2" />
                Save new version (patch)
              </Button>
            </div>
          </div>
        </div>
      </SheetContent>
    </Sheet>
  )
}
