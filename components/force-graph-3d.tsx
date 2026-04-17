"use client"

import { useMemo } from "react"
import dynamic from "next/dynamic"

const ForceGraph3DClient = dynamic(
  () => import("react-force-graph-3d"),
  { ssr: false }
)

export type Node = {
  id: string
  label: string
  type: "wallet" | "transaction" | "whale" | "bot" | "exchange" | "suspicious" | "normal"
  connections: number
  balanceSol?: number
  transactionCount?: number
  firstSeen?: string
  riskScore?: number
}

type Link = {
  source: string
  target: string
  signature?: string
  blockTime?: number | null
}

type WalletGraph = {
  nodes: Node[]
  links: Link[]
}

type WalletData = {
  address: string
  balance_sol: number
  recent_signatures: string[]
  timestamp: string
  counterparties?: string[]
  graph?: WalletGraph
}

interface ForceGraph3DProps {
  walletData: WalletData | null
  onNodeSelect: (node: Node) => void
}

export function ForceGraph3D({ walletData, onNodeSelect }: ForceGraph3DProps) {
  const graphData = useMemo(() => {
    if (!walletData?.graph) {
      return { nodes: [], links: [] }
    }

    return {
      nodes: walletData.graph.nodes,
      links: walletData.graph.links,
    }
  }, [walletData])

  return (
    <div className="h-full w-full">
      <ForceGraph3DClient
        graphData={graphData}
        nodeLabel={(node: object) => {
          const typedNode = node as Node
          const balanceText =
            typeof typedNode.balanceSol === "number"
              ? `\nBalance: ${typedNode.balanceSol.toFixed(4)} SOL`
              : ""
          return `${typedNode.label}${balanceText}`
        }}
        nodeVal={(node: object) => {
          const typedNode = node as Node

          if (typeof typedNode.balanceSol === "number") {
            return Math.max(2, typedNode.balanceSol)
          }

          return Math.max(1, typedNode.connections || 1)
        }}
        nodeAutoColorBy="type"
        linkLabel={(link: object) => {
          const typedLink = link as Link
          return typedLink.signature ?? ""
        }}
        onNodeClick={(node: object) => onNodeSelect(node as Node)}
      />
    </div>
  )
}