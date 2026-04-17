"use client"

import { useMemo, useState } from "react"
import {
  X,
  Copy,
  ExternalLink,
  TrendingUp,
  Activity,
  Wallet,
  AlertTriangle,
  Check,
} from "lucide-react"
import { Button } from "@/components/ui/button"
import { cn } from "@/lib/utils"
import type { Node } from "./force-graph-3d"

interface NodeDetailsProps {
  node: Node | null
  onClose: () => void
}

function formatNumber(value: number | undefined) {
  if (typeof value !== "number" || Number.isNaN(value)) return "N/A"
  return new Intl.NumberFormat().format(value)
}

function formatSol(value: number | undefined) {
  if (typeof value !== "number" || Number.isNaN(value)) return "N/A"
  return `${value.toFixed(4)} SOL`
}

function formatDate(value: string | undefined) {
  if (!value) return "N/A"

  const parsedDate = new Date(value)
  if (Number.isNaN(parsedDate.getTime())) return value

  return parsedDate.toLocaleString()
}

export function NodeDetails({ node, onClose }: NodeDetailsProps) {
  const [copySuccess, setCopySuccess] = useState(false)

  const explorerUrl = useMemo(() => {
    if (!node?.label) return "#"
    return `https://explorer.solana.com/address/${encodeURIComponent(node.label)}?cluster=devnet`
  }, [node])

  const copyAddress = async () => {
    if (!node?.label) return

    try {
      await navigator.clipboard.writeText(node.label)
      setCopySuccess(true)

      window.setTimeout(() => {
        setCopySuccess(false)
      }, 1500)
    } catch (error) {
      console.error("Failed to copy wallet address:", error)
    }
  }

  if (!node) return null

  const riskScore =
    typeof node.riskScore === "number"
      ? node.riskScore
      : node.type === "suspicious"
        ? 85
        : node.type === "bot"
          ? 75
          : node.type === "whale"
            ? 30
            : 10

  const getRiskColor = (score: number) => {
    if (score >= 70) return "text-danger"
    if (score >= 40) return "text-gold"
    return "text-success"
  }

  const stats = [
    {
      label: "Total Transactions",
      value: formatNumber(node.transactionCount),
      icon: Activity,
    },
    {
      label: "SOL Balance",
      value: formatSol(node.balanceSol),
      icon: Wallet,
    },
    {
      label: "First Seen",
      value: formatDate(node.firstSeen),
      icon: TrendingUp,
    },
    {
      label: "Risk Score",
      value: riskScore,
      icon: AlertTriangle,
      color: getRiskColor(riskScore),
    },
  ]

  return (
    <div className="absolute right-4 top-20 z-[60] w-[420px] max-h-[45vh] overflow-y-auto rounded-xl border bg-background/95 p-3 shadow-lg backdrop-blur">
      <div className="overflow-hidden rounded-xl border border-border bg-card/80 backdrop-blur-md">
        <div className="flex items-center justify-between border-b border-border p-4">
          <div className="flex items-center gap-2">
            <div
              className={cn(
                "h-3 w-3 rounded-full",
                node.type === "whale" && "bg-gold",
                node.type === "bot" && "bg-danger",
                node.type === "exchange" && "bg-cyan",
                node.type === "suspicious" && "bg-rose-500",
                node.type === "normal" && "bg-neutral-400"
              )}
            />
            <span className="text-sm font-medium capitalize">{node.type} Wallet</span>
          </div>

          <button
            onClick={onClose}
            className="rounded-lg p-1.5 transition-colors hover:bg-secondary"
          >
            <X className="h-4 w-4" />
          </button>
        </div>

        <div className="border-b border-border p-4">
          <div className="flex items-center gap-2">
            <code className="flex-1 truncate font-mono text-sm text-foreground">
              {node.label}
            </code>

            <Button
              variant="ghost"
              size="icon"
              className="h-8 w-8"
              onClick={copyAddress}
              title="Copy address"
            >
              {copySuccess ? (
                <Check className="h-3.5 w-3.5" />
              ) : (
                <Copy className="h-3.5 w-3.5" />
              )}
            </Button>

            <Button variant="ghost" size="icon" className="h-8 w-8" asChild>
              <a
                href={explorerUrl}
                target="_blank"
                rel="noopener noreferrer"
                title="Open in Solana Explorer"
              >
                <ExternalLink className="h-3.5 w-3.5" />
              </a>
            </Button>
          </div>
        </div>

        <div className="space-y-4 p-4">
          <div className="grid grid-cols-2 gap-3">
            {stats.map(({ label, value, icon: Icon, color }) => (
              <div key={label} className="rounded-lg bg-secondary/50 p-3">
                <div className="mb-1 flex items-center gap-1.5">
                  <Icon className="h-3.5 w-3.5 text-muted-foreground" />
                  <span className="text-xs text-muted-foreground">{label}</span>
                </div>
                <div className={cn("text-lg font-semibold", color || "text-foreground")}>
                  {value}
                </div>
              </div>
            ))}
          </div>

          <div className="rounded-lg bg-secondary/50 p-3">
            <div className="mb-2 text-xs text-muted-foreground">Connected Wallets</div>
            <div className="text-2xl font-semibold text-cyan">
              {typeof node.connections === "number" ? node.connections : "N/A"}
            </div>
          </div>

          <div className="flex gap-2">
            <Button className="flex-1 bg-cyan text-background hover:bg-cyan/90">
              Track Wallet
            </Button>
            <Button variant="outline" className="flex-1 border-border">
              View History
            </Button>
          </div>
        </div>
      </div>
    </div>
  )
}