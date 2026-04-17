"use client"

import { cn } from "@/lib/utils"

const legendItems = [
  { color: "bg-gold", label: "Whale", description: "> 10K SOL" },
  { color: "bg-danger", label: "Bot", description: "High frequency" },
  { color: "bg-cyan", label: "Exchange", description: "CEX/DEX" },
  { color: "bg-rose-500", label: "Suspicious", description: "Flagged activity" },
  { color: "bg-neutral-400", label: "Normal", description: "Regular wallet" },
]

const edgeItems = [
  { color: "bg-gold", label: "High Volume", description: "> 100 SOL" },
  { color: "bg-cyan", label: "Medium Volume", description: "10-100 SOL" },
  { color: "bg-neutral-600", label: "Low Volume", description: "< 10 SOL" },
]

export function LegendPanel() {
  return (
    <div className="absolute bottom-4 left-1/2 -translate-x-1/2 z-10">
      <div className="bg-card/80 backdrop-blur-md border border-border rounded-xl px-6 py-4">
        <div className="flex items-center gap-8">
          {/* Nodes */}
          <div className="flex items-center gap-6">
            <span className="text-xs uppercase tracking-wider text-muted-foreground mr-2">
              Nodes
            </span>
            {legendItems.map(({ color, label }) => (
              <div key={label} className="flex items-center gap-2">
                <div className={cn("w-3 h-3 rounded-full", color)} />
                <span className="text-xs text-foreground">{label}</span>
              </div>
            ))}
          </div>

          <div className="w-px h-6 bg-border" />

          {/* Edges */}
          <div className="flex items-center gap-6">
            <span className="text-xs uppercase tracking-wider text-muted-foreground mr-2">
              Edges
            </span>
            {edgeItems.map(({ color, label }) => (
              <div key={label} className="flex items-center gap-2">
                <div className={cn("w-6 h-0.5 rounded-full", color)} />
                <span className="text-xs text-foreground">{label}</span>
              </div>
            ))}
          </div>
        </div>
      </div>
    </div>
  )
}
