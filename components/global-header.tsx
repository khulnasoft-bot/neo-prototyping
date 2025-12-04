"use client"

import { Plus } from "lucide-react"
import { Button } from "./ui/button"
import { Badge } from "./ui/badge"
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "./ui/select"

interface GlobalHeaderProps {
  selectedAgent?: { name: string; version?: string; versionId?: string } | null
  isRunning?: boolean
  onOpenAgentSwitcher: () => void
  // Unsaved/Draft controls
  isDirty?: boolean
  hasDraft?: boolean
  saveBump?: "patch" | "minor" | "major"
  onChangeSaveBump?: (b: "patch" | "minor" | "major") => void
  onSave?: () => void
}

export function GlobalHeader({
  selectedAgent,
  isRunning = false,
  onOpenAgentSwitcher,
  isDirty = false,
  hasDraft = false,
  saveBump = "patch",
  onChangeSaveBump,
  onSave,
}: GlobalHeaderProps) {
  return (
    <div className="w-full border-b bg-background">
      <div className="flex h-12 items-center gap-3 px-3">
        <Button
          variant="outline"
          size="icon"
          onClick={onOpenAgentSwitcher}
          disabled={isRunning}
          title={isRunning ? "Run in progress" : "Open Agent Switcher"}
        >
          <Plus className="h-4 w-4" />
        </Button>

        {selectedAgent?.name ? (
          <button
            type="button"
            className="cursor-pointer"
            onClick={onOpenAgentSwitcher}
            title="Change agent"
          >
            <Badge variant="secondary" className="gap-1">
              Agent: {selectedAgent.name}
              {selectedAgent.version ? ` v${selectedAgent.version}` : ""}
              {selectedAgent.versionId ? (
                <span className="opacity-70">• {selectedAgent.versionId.slice(0, 7)}</span>
              ) : null}
            </Badge>
          </button>
        ) : (
          <span className="text-xs text-muted-foreground">
            No agent selected
          </span>
        )}

        {/* Draft / Unsaved indicators and save controls */}
        {hasDraft && (
          <Badge variant="outline" className="text-[11px]">Draft</Badge>
        )}
        {isDirty && (
          <>
            <Badge variant="destructive" className="text-[11px]">Unsaved changes</Badge>
            <div className="flex items-center gap-2">
              <Select value={saveBump} onValueChange={(v) => onChangeSaveBump?.(v as any)}>
                <SelectTrigger className="h-7 w-[120px] text-xs">
                  <SelectValue />
                </SelectTrigger>
                <SelectContent>
                  <SelectItem value="patch">patch</SelectItem>
                  <SelectItem value="minor">minor</SelectItem>
                  <SelectItem value="major">major</SelectItem>
                </SelectContent>
              </Select>
              <Button size="sm" className="h-7 px-2 text-xs" onClick={onSave} disabled={isRunning}>
                Save
              </Button>
            </div>
          </>
        )}

        <div className="ml-auto" />
      </div>
    </div>
  )
}
