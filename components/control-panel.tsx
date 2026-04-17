"use client"

import { useState } from "react"
import { Slider } from "@/components/ui/slider"
import { Label } from "@/components/ui/label"
import { Checkbox } from "@/components/ui/checkbox"
import { ChevronLeft, ChevronRight, Filter, Layers, Wallet } from "lucide-react"
import { cn } from "@/lib/utils"

interface Filters {
  volumeMin: number
  volumeMax: number
  showWhales: boolean
  showBots: boolean
  showNormal: boolean
  showExchanges: boolean
  showSuspicious: boolean
  assetTypes: {
    sol: boolean
    usdc: boolean
    nfts: boolean
  }
}

interface ControlPanelProps {
  filters: Filters
  onFiltersChange: (filters: Filters) => void
}

export function ControlPanel({ filters, onFiltersChange }: ControlPanelProps) {
  const [isCollapsed, setIsCollapsed] = useState(false)

  const updateFilter = <K extends keyof Filters>(key: K, value: Filters[K]) => {
    onFiltersChange({ ...filters, [key]: value })
  }

  const updateAssetType = (asset: keyof Filters["assetTypes"], value: boolean) => {
    onFiltersChange({
      ...filters,
      assetTypes: { ...filters.assetTypes, [asset]: value }
    })
  }

  return (
    <div 
      className={cn(
        "absolute left-4 top-20 z-10 transition-all duration-300",
        isCollapsed ? "w-12" : "w-72"
      )}
    >
      <div className="bg-card/80 backdrop-blur-md border border-border rounded-xl overflow-hidden">
        <div className="flex items-center justify-between p-4 border-b border-border">
          {!isCollapsed && (
            <div className="flex items-center gap-2">
              <Filter className="w-4 h-4 text-cyan" />
              <span className="font-medium text-sm">Filters</span>
            </div>
          )}
          <button
            onClick={() => setIsCollapsed(!isCollapsed)}
            className="p-1.5 hover:bg-secondary rounded-lg transition-colors ml-auto"
          >
            {isCollapsed ? (
              <ChevronRight className="w-4 h-4" />
            ) : (
              <ChevronLeft className="w-4 h-4" />
            )}
          </button>
        </div>

        {!isCollapsed && (
          <div className="p-4 space-y-6">
            {/* Volume Filter */}
            <div className="space-y-3">
              <div className="flex items-center gap-2">
                <Layers className="w-4 h-4 text-muted-foreground" />
                <Label className="text-xs uppercase tracking-wider text-muted-foreground">
                  Transaction Volume
                </Label>
              </div>
              <div className="space-y-2">
                <Slider
                  value={[filters.volumeMin, filters.volumeMax]}
                  onValueChange={([min, max]) => {
                    updateFilter("volumeMin", min)
                    updateFilter("volumeMax", max)
                  }}
                  min={0}
                  max={1000}
                  step={10}
                  className="w-full"
                />
                <div className="flex justify-between text-xs text-muted-foreground">
                  <span>{filters.volumeMin} SOL</span>
                  <span>{filters.volumeMax} SOL</span>
                </div>
              </div>
            </div>

            {/* Asset Types */}
            <div className="space-y-3">
              <div className="flex items-center gap-2">
                <Wallet className="w-4 h-4 text-muted-foreground" />
                <Label className="text-xs uppercase tracking-wider text-muted-foreground">
                  Asset Type
                </Label>
              </div>
              <div className="grid grid-cols-3 gap-2">
                {Object.entries(filters.assetTypes).map(([asset, checked]) => (
                  <label
                    key={asset}
                    className={cn(
                      "flex items-center justify-center px-3 py-2 rounded-lg border cursor-pointer transition-colors text-xs uppercase",
                      checked
                        ? "bg-cyan/20 border-cyan text-cyan"
                        : "bg-secondary/50 border-border text-muted-foreground hover:border-muted-foreground"
                    )}
                  >
                    <Checkbox
                      checked={checked}
                      onCheckedChange={(v) => updateAssetType(asset as keyof Filters["assetTypes"], !!v)}
                      className="sr-only"
                    />
                    {asset}
                  </label>
                ))}
              </div>
            </div>

            {/* Node Types */}
            <div className="space-y-3">
              <Label className="text-xs uppercase tracking-wider text-muted-foreground">
                Node Types
              </Label>
              <div className="space-y-2">
                {[
                  { key: "showWhales" as const, label: "Whales", color: "bg-gold" },
                  { key: "showBots" as const, label: "Bots", color: "bg-danger" },
                  { key: "showExchanges" as const, label: "Exchanges", color: "bg-cyan" },
                  { key: "showSuspicious" as const, label: "Suspicious", color: "bg-rose-500" },
                  { key: "showNormal" as const, label: "Normal", color: "bg-neutral-400" },
                ].map(({ key, label, color }) => (
                  <label
                    key={key}
                    className="flex items-center gap-3 cursor-pointer group"
                  >
                    <Checkbox
                      checked={filters[key]}
                      onCheckedChange={(v) => updateFilter(key, !!v)}
                      className="border-border"
                    />
                    <div className={cn("w-2.5 h-2.5 rounded-full", color)} />
                    <span className="text-sm text-foreground group-hover:text-cyan transition-colors">
                      {label}
                    </span>
                  </label>
                ))}
              </div>
            </div>
          </div>
        )}
      </div>
    </div>
  )
}

export type { Filters }
