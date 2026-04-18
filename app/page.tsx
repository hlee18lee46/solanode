"use client"

import { useState, useEffect, useCallback } from "react"
import { ForceGraph3D, type Node } from "@/components/force-graph-3d"
import { ControlPanel, type Filters } from "@/components/control-panel"
import { LegendPanel } from "@/components/legend-panel"
import { SearchOverlay } from "@/components/search-overlay"
import { NodeDetails } from "@/components/node-details"
import { Header } from "@/components/header"

const defaultFilters: Filters = {
  volumeMin: 0,
  volumeMax: 1000,
  showWhales: true,
  showBots: true,
  showNormal: true,
  showExchanges: true,
  showSuspicious: true,
  assetTypes: {
    sol: true,
    usdc: true,
    nfts: true,
  },
}

type Link = {
  source: string
  target: string
  signature?: string
  blockTime?: number | null
}

type WalletData = {
  address: string
  balance_sol: number
  recent_signatures: string[]
  timestamp: string
  counterparties?: string[]
  graph?: {
    nodes: Node[]
    links: Link[]
  }
}

type AiInsight = unknown

type AuditInsight = {
  auditSummary?: string
  verdict?: "trust" | "review" | "distrust"
  issuesFound?: string[]
  missingEvidence?: string[]
  shouldTrustThisInsight?: boolean
}

function formatInsightText(text: unknown) {
  if (!text) return ""

  if (typeof text === "string") {
    return text
      .replace(/^###\s*/gm, "")
      .replace(/^####\s*/gm, "\n")
      .replace(/^- \*\*(.*?)\*\*:/gm, "• $1:")
      .replace(/^\d+\.\s+\*\*(.*?)\*\*:/gm, "• $1:")
      .replace(/\*\*/g, "")
      .trim()
  }

  if (typeof text === "object" && text !== null) {
    const obj = text as any

    return [
      obj.summary ? `Summary:\n${obj.summary}` : "",
      obj.anomalies?.length
        ? `\nAnomalies:\n• ${obj.anomalies.join("\n• ")}`
        : "",
      obj.likely_causes?.length
        ? `\nCauses:\n• ${obj.likely_causes.join("\n• ")}`
        : "",
      obj.recommended_actions?.length
        ? `\nActions:\n• ${obj.recommended_actions.join("\n• ")}`
        : "",
    ]
      .filter(Boolean)
      .join("\n")
  }

  return String(text)
}

export default function Page() {
  const [filters, setFilters] = useState<Filters>(defaultFilters)
  const [isSearchOpen, setIsSearchOpen] = useState(false)
  const [selectedNode, setSelectedNode] = useState<Node | null>(null)

  const [walletAddress, setWalletAddress] = useState(
    "4XQUxCBZ7njW2Zw5SVWL199SfVn5xrHENpr4KagzYM3d"
  )
  const [nodeLimit, setNodeLimit] = useState(30)

  const [walletData, setWalletData] = useState<WalletData | null>(null)
  const [isLoadingWallet, setIsLoadingWallet] = useState(false)
  const [walletError, setWalletError] = useState("")
  const [saveMessage, setSaveMessage] = useState("")

  const [aiInsight, setAiInsight] = useState<AiInsight>(null)
  const [auditInsight, setAuditInsight] = useState<AuditInsight | null>(null)
  const [isLoadingInsights, setIsLoadingInsights] = useState(false)
  const [insightError, setInsightError] = useState("")

  const [aiPrompt, setAiPrompt] = useState("")
  const [auditPrompt, setAuditPrompt] = useState("")

  const [isPlayingInsight, setIsPlayingInsight] = useState(false)
  const [isGeneratingSpeech, setIsGeneratingSpeech] = useState(false)
  const [audioElement, setAudioElement] = useState<HTMLAudioElement | null>(null)

  const getVerdictClasses = (verdict?: string) => {
    if (verdict === "trust") {
      return "border-green-500/40 bg-green-500/10 text-green-700"
    }

    if (verdict === "review") {
      return "border-yellow-500/40 bg-yellow-500/10 text-yellow-700"
    }

    if (verdict === "distrust") {
      return "border-red-500/40 bg-red-500/10 text-red-700"
    }

    return "border-muted bg-muted/40 text-foreground"
  }

  const stopInsightAudio = useCallback(() => {
    if (audioElement) {
      audioElement.pause()
      audioElement.currentTime = 0
      audioElement.src = ""
    }

    setIsPlayingInsight(false)
  }, [audioElement])

  const playInsightAudio = useCallback(async () => {
    try {
      const text = formatInsightText(aiInsight)

      if (!text) {
        setInsightError("No AI insight available to play.")
        return
      }

      setInsightError("")
      setIsGeneratingSpeech(true)

      if (audioElement) {
        audioElement.pause()
        audioElement.currentTime = 0
        audioElement.src = ""
      }

      const res = await fetch("/api/elevenlabs", {
        method: "POST",
        headers: {
          "Content-Type": "application/json",
        },
        body: JSON.stringify({ text }),
      })

      if (!res.ok) {
        let errorMessage = "Failed to generate audio"

        try {
          const errorResult = await res.json()
          errorMessage = errorResult?.error || errorMessage
        } catch {
          // ignore json parse failure
        }

        throw new Error(errorMessage)
      }

      const blob = await res.blob()
      const url = URL.createObjectURL(blob)
      const audio = new Audio(url)

      audio.onended = () => {
        setIsPlayingInsight(false)
        URL.revokeObjectURL(url)
      }

      audio.onerror = () => {
        setIsPlayingInsight(false)
        URL.revokeObjectURL(url)
      }

      setAudioElement(audio)
      setIsPlayingInsight(true)

      await audio.play()
    } catch (err) {
      console.error(err)
      setIsPlayingInsight(false)
      setInsightError(
        err instanceof Error ? err.message : "Failed to play AI insight"
      )
    } finally {
      setIsGeneratingSpeech(false)
    }
  }, [aiInsight, audioElement])

  const fetchAiAndAuditInsights = useCallback(
    async (address: string) => {
      try {
        setIsLoadingInsights(true)
        setInsightError("")
        setAiInsight(null)
        setAuditInsight(null)

        const aiResponse = await fetch("/api/ai-insight", {
          method: "POST",
          headers: {
            "Content-Type": "application/json",
          },
          body: JSON.stringify({
            walletAddress: address,
            userPrompt: aiPrompt,
          }),
        })

        const aiResult = await aiResponse.json()

        if (!aiResponse.ok) {
          throw new Error(aiResult.error || "Failed to fetch AI insight")
        }

        const rawInsight = aiResult.insight || aiResult.aiInsight || null

        if (typeof rawInsight === "string") {
          setAiInsight(rawInsight)
        } else if (rawInsight?.summary) {
          setAiInsight(rawInsight.summary)
        } else {
          setAiInsight(null)
        }

        const auditResponse = await fetch("/api/audit-insight", {
          method: "POST",
          headers: {
            "Content-Type": "application/json",
          },
          body: JSON.stringify({
            walletAddress: address,
            userPrompt: auditPrompt,
          }),
        })

        const auditResult = await auditResponse.json()

        if (!auditResponse.ok) {
          throw new Error(
            auditResult.error || "Failed to fetch audit insight"
          )
        }

        setAuditInsight(auditResult.audit || null)
      } catch (error) {
        const errorMessage =
          error instanceof Error ? error.message : "Failed to fetch insights"
        setInsightError(errorMessage)
      } finally {
        setIsLoadingInsights(false)
      }
    },
    [aiPrompt, auditPrompt]
  )

  const fetchWalletData = useCallback(
    async (address: string, requestedNodeLimit: number) => {
      const trimmedAddress = address.trim()

      if (!trimmedAddress) {
        setWalletError("Wallet address is required")
        setWalletData(null)
        return
      }

      if (!Number.isFinite(requestedNodeLimit) || requestedNodeLimit < 1) {
        setWalletError("Node count must be at least 1")
        setWalletData(null)
        return
      }

      try {
        setIsLoadingWallet(true)
        setWalletError("")
        setSaveMessage("")
        setInsightError("")
        setAiInsight(null)
        setAuditInsight(null)

        const response = await fetch(
          `/api/solana/wallet?address=${encodeURIComponent(trimmedAddress)}&limit=${requestedNodeLimit}`,
          {
            method: "GET",
            cache: "no-store",
          }
        )

        const data = await response.json()

        if (!response.ok) {
          throw new Error(data.error || "Failed to fetch wallet data")
        }

        setWalletData(data)
        setSelectedNode(null)

        const saveResponse = await fetch("/api/snowflake/wallet", {
          method: "POST",
          headers: {
            "Content-Type": "application/json",
          },
          body: JSON.stringify({
            walletData: data,
            requestedNodeLimit,
          }),
        })

        const saveResult = await saveResponse.json()

        if (!saveResponse.ok) {
          throw new Error(
            saveResult.error || "Wallet fetched, but Snowflake save failed"
          )
        }

        setSaveMessage("Fetched and saved to Snowflake.")

        await fetchAiAndAuditInsights(trimmedAddress)
      } catch (error) {
        const errorMessage =
          error instanceof Error ? error.message : "Unknown error occurred"

        setWalletError(errorMessage)
        setWalletData(null)
        setSelectedNode(null)
      } finally {
        setIsLoadingWallet(false)
      }
    },
    [fetchAiAndAuditInsights]
  )

  const handleWalletSubmit = useCallback(
    async (e: React.FormEvent<HTMLFormElement>) => {
      e.preventDefault()
      await fetchWalletData(walletAddress, nodeLimit)
    },
    [fetchWalletData, walletAddress, nodeLimit]
  )

  const handleKeyDown = useCallback((e: KeyboardEvent) => {
    if ((e.metaKey || e.ctrlKey) && e.key.toLowerCase() === "k") {
      e.preventDefault()
      setIsSearchOpen(true)
    }

    if (e.key === "Escape") {
      setIsSearchOpen(false)
    }
  }, [])

  useEffect(() => {
    window.addEventListener("keydown", handleKeyDown)
    return () => window.removeEventListener("keydown", handleKeyDown)
  }, [handleKeyDown])

  useEffect(() => {
    return () => {
      if (audioElement) {
        audioElement.pause()
        audioElement.src = ""
      }
    }
  }, [audioElement])

  return (
    <main className="relative h-screen w-full overflow-hidden bg-background">
      <Header onSearchOpen={() => setIsSearchOpen(true)} />

      <div className="h-full w-full">
        <ForceGraph3D
          walletData={walletData}
          onNodeSelect={setSelectedNode}
        />
      </div>

      <div className="absolute left-4 top-20 z-50 w-[420px] rounded-xl border bg-background/95 p-4 shadow-lg backdrop-blur">
        <h2 className="mb-3 text-lg font-semibold">Fetch Solana Wallet Data</h2>

        <form onSubmit={handleWalletSubmit} className="space-y-3">
          <input
            type="text"
            value={walletAddress}
            onChange={(e) => setWalletAddress(e.target.value)}
            placeholder="Enter Solana wallet address"
            className="w-full rounded-md border px-3 py-2 text-sm outline-none"
          />

          <input
            type="number"
            min={1}
            max={200}
            value={nodeLimit}
            onChange={(e) => setNodeLimit(Number(e.target.value))}
            placeholder="Number of nodes"
            className="w-full rounded-md border px-3 py-2 text-sm outline-none"
          />

          <button
            type="submit"
            disabled={isLoadingWallet || isLoadingInsights}
            className="w-full rounded-md border px-3 py-2 text-sm font-medium"
          >
            {isLoadingWallet
              ? "Fetching & Saving..."
              : isLoadingInsights
                ? "Generating Insights..."
                : "Fetch Wallet Data"}
          </button>
        </form>

        {walletError && (
          <div className="mt-3 rounded-md border border-red-500/40 bg-red-500/10 p-3 text-sm text-red-600">
            {walletError}
          </div>
        )}

        {saveMessage && (
          <div className="mt-3 rounded-md border border-green-500/40 bg-green-500/10 p-3 text-sm text-green-700">
            {saveMessage}
          </div>
        )}

        {walletData && (
          <div className="mt-4 space-y-3 rounded-md border p-3 text-sm">
            <div>
              <span className="font-semibold">Address:</span>
              <p className="break-all">{walletData.address}</p>
            </div>

            <div>
              <span className="font-semibold">Balance:</span>{" "}
              {walletData.balance_sol} SOL
            </div>

            <div>
              <span className="font-semibold">Fetched At:</span>{" "}
              {new Date(walletData.timestamp).toLocaleString()}
            </div>

            <div>
              <span className="font-semibold">Graph Nodes:</span>{" "}
              {walletData.graph?.nodes?.length ?? 0}
            </div>

            <div>
              <span className="font-semibold">Graph Links:</span>{" "}
              {walletData.graph?.links?.length ?? 0}
            </div>

            <div>
              <span className="font-semibold">Recent Signatures:</span>
              <ul className="mt-2 max-h-40 space-y-1 overflow-auto">
                {walletData.recent_signatures.length > 0 ? (
                  walletData.recent_signatures.map((signature) => (
                    <li
                      key={signature}
                      className="break-all rounded border p-2 text-xs"
                    >
                      {signature}
                    </li>
                  ))
                ) : (
                  <li className="text-xs text-muted-foreground">
                    No recent signatures found
                  </li>
                )}
              </ul>
            </div>

            {walletData.counterparties && (
              <div>
                <span className="font-semibold">Counterparties:</span>
                <p>{walletData.counterparties.length}</p>
              </div>
            )}
          </div>
        )}
      </div>

      <div className="absolute bottom-4 right-4 z-40 flex w-[500px] max-h-[45vh] flex-col gap-4 overflow-y-auto">
        <div className="rounded-xl border bg-background/95 p-4 shadow-lg backdrop-blur">
          <h2 className="mb-3 text-lg font-semibold">Insight Controls</h2>

          <div className="space-y-3">
            <div>
              <label className="mb-1 block text-sm font-medium">
                AI Insight Prompt
              </label>
              <textarea
                value={aiPrompt}
                onChange={(e) => setAiPrompt(e.target.value)}
                placeholder="Focus on fraud signals, bots, and unusual fund flow..."
                className="min-h-[80px] w-full rounded-md border px-3 py-2 text-sm outline-none"
              />
            </div>

            <div>
              <label className="mb-1 block text-sm font-medium">
                Audit Insight Prompt
              </label>
              <textarea
                value={auditPrompt}
                onChange={(e) => setAuditPrompt(e.target.value)}
                placeholder="Be strict. Flag unsupported claims."
                className="min-h-[80px] w-full rounded-md border px-3 py-2 text-sm outline-none"
              />
            </div>

            <button
              type="button"
              onClick={() => fetchAiAndAuditInsights(walletAddress)}
              disabled={!walletData || isLoadingInsights}
              className="w-full rounded-md border px-3 py-2 text-sm font-medium"
            >
              {isLoadingInsights ? "Generating..." : "Regenerate Insights"}
            </button>
          </div>
        </div>

        <div className="rounded-xl border bg-background/95 p-4 shadow-lg backdrop-blur">
          <div className="mb-3 flex items-center justify-between">
            <h2 className="text-lg font-semibold">AI Insight</h2>
          </div>

          {isLoadingInsights && !aiInsight ? (
            <p className="text-sm text-muted-foreground">
              Generating AI insight...
            </p>
          ) : aiInsight ? (
            <div className="space-y-3 text-sm">
              <div className="flex gap-2">
                <button
                  type="button"
                  onClick={playInsightAudio}
                  disabled={!aiInsight || isGeneratingSpeech}
                  className="rounded-md border px-3 py-2 text-xs font-medium"
                >
                  {isGeneratingSpeech
                    ? "Generating Audio..."
                    : isPlayingInsight
                      ? "Replay"
                      : "Play"}
                </button>

                <button
                  type="button"
                  onClick={stopInsightAudio}
                  disabled={!isPlayingInsight && !isGeneratingSpeech}
                  className="rounded-md border px-3 py-2 text-xs font-medium"
                >
                  Stop
                </button>
              </div>

              <div className="rounded-md border p-3">
                <pre className="whitespace-pre-wrap break-words font-sans text-sm text-muted-foreground">
                  {formatInsightText(aiInsight)}
                </pre>
              </div>
            </div>
          ) : (
            <p className="text-sm text-muted-foreground">
              No AI insight yet.
            </p>
          )}
        </div>

        <div className="rounded-xl border bg-background/95 p-4 shadow-lg backdrop-blur">
          <div className="mb-3 flex items-center justify-between">
            <h2 className="text-lg font-semibold">Audit Insight</h2>
            {auditInsight?.verdict && (
              <span
                className={`rounded-full border px-2 py-1 text-xs font-medium uppercase ${getVerdictClasses(
                  auditInsight.verdict
                )}`}
              >
                {auditInsight.verdict}
              </span>
            )}
          </div>

          {isLoadingInsights && !auditInsight ? (
            <p className="text-sm text-muted-foreground">
              Auditing Snowflake insight...
            </p>
          ) : auditInsight ? (
            <div className="space-y-3 text-sm">
              {auditInsight.auditSummary && (
                <div>
                  <p className="font-medium">Audit Summary</p>
                  <p className="mt-1 text-muted-foreground">
                    {auditInsight.auditSummary}
                  </p>
                </div>
              )}

              {auditInsight.issuesFound &&
                auditInsight.issuesFound.length > 0 && (
                  <div>
                    <p className="font-medium">Issues Found</p>
                    <ul className="mt-1 list-disc space-y-1 pl-5 text-muted-foreground">
                      {auditInsight.issuesFound.slice(0, 2).map((item, index) => (
                        <li key={`${item}-${index}`}>{item}</li>
                      ))}
                    </ul>
                  </div>
                )}

              {auditInsight.missingEvidence &&
                auditInsight.missingEvidence.length > 0 && (
                  <div>
                    <p className="font-medium">Missing Evidence</p>
                    <ul className="mt-1 list-disc space-y-1 pl-5 text-muted-foreground">
                      {auditInsight.missingEvidence
                        .slice(0, 2)
                        .map((item, index) => (
                          <li key={`${item}-${index}`}>{item}</li>
                        ))}
                    </ul>
                  </div>
                )}

              <div className="rounded-md border border-green-500/40 bg-green-500/10 p-2 text-xs font-medium text-green-700">
                {auditInsight.shouldTrustThisInsight
                  ? "This Snowflake insight can be trusted."
                  : "This Snowflake insight audited and reviewed by DigitalOceal."}
              </div>
            </div>
          ) : (
            <p className="text-sm text-muted-foreground">
              No audit insight yet.
            </p>
          )}

          {insightError && (
            <div className="mt-3 rounded-md border border-red-500/40 bg-red-500/10 p-3 text-sm text-red-600">
              {insightError}
            </div>
          )}
        </div>
      </div>

      <NodeDetails
        node={selectedNode}
        onClose={() => setSelectedNode(null)}
        rootWalletAddress={walletData?.address}
        graphLinks={walletData?.graph?.links}
      />

      <SearchOverlay
        isOpen={isSearchOpen}
        onClose={() => setIsSearchOpen(false)}
        onSelect={(result) => {
          console.log("Selected search result:", result)
        }}
      />
    </main>
  )
}