"use client"

import { useState, useEffect, useCallback } from "react"
import { Search, X, ArrowRight, Wallet, Activity, Clock } from "lucide-react"
import { Input } from "@/components/ui/input"
import { cn } from "@/lib/utils"

interface SearchResult {
  id: string
  address: string
  type: "wallet" | "transaction" | "recent"
  label?: string
}

const mockResults: SearchResult[] = [
  { id: "1", address: "0x7a16ff8270133f063aab6c9977183d9e72835428", type: "wallet", label: "Whale Wallet" },
  { id: "2", address: "0x9f8f72aa9304c8b593d555f12ef6589cc3a579a2", type: "wallet", label: "Exchange Hot Wallet" },
  { id: "3", address: "5eykt4UsFv8P8NJdTREpY1vzqKqZKvdp", type: "transaction" },
  { id: "4", address: "7YttLkHDoNj9wyDur5pM1ejNaAvT9X4eSTYHL", type: "recent" },
]

interface SearchOverlayProps {
  isOpen: boolean
  onClose: () => void
  onSelect?: (result: SearchResult) => void
}

export function SearchOverlay({ isOpen, onClose, onSelect }: SearchOverlayProps) {
  const [query, setQuery] = useState("")
  const [results, setResults] = useState<SearchResult[]>([])
  const [selectedIndex, setSelectedIndex] = useState(0)

  useEffect(() => {
    if (query.length > 0) {
      const filtered = mockResults.filter(
        r => r.address.toLowerCase().includes(query.toLowerCase()) ||
             r.label?.toLowerCase().includes(query.toLowerCase())
      )
      setResults(filtered)
    } else {
      setResults(mockResults.slice(0, 3))
    }
    setSelectedIndex(0)
  }, [query])

  const handleKeyDown = useCallback((e: KeyboardEvent) => {
    if (!isOpen) return
    
    if (e.key === "Escape") {
      onClose()
    } else if (e.key === "ArrowDown") {
      e.preventDefault()
      setSelectedIndex(i => Math.min(i + 1, results.length - 1))
    } else if (e.key === "ArrowUp") {
      e.preventDefault()
      setSelectedIndex(i => Math.max(i - 1, 0))
    } else if (e.key === "Enter" && results[selectedIndex]) {
      onSelect?.(results[selectedIndex])
      onClose()
    }
  }, [isOpen, results, selectedIndex, onClose, onSelect])

  useEffect(() => {
    window.addEventListener("keydown", handleKeyDown)
    return () => window.removeEventListener("keydown", handleKeyDown)
  }, [handleKeyDown])

  useEffect(() => {
    if (isOpen) {
      setQuery("")
      document.body.style.overflow = "hidden"
    } else {
      document.body.style.overflow = ""
    }
    return () => {
      document.body.style.overflow = ""
    }
  }, [isOpen])

  if (!isOpen) return null

  const getIcon = (type: SearchResult["type"]) => {
    switch (type) {
      case "wallet": return <Wallet className="w-4 h-4" />
      case "transaction": return <Activity className="w-4 h-4" />
      case "recent": return <Clock className="w-4 h-4" />
    }
  }

  return (
    <div className="fixed inset-0 z-50">
      <div 
        className="absolute inset-0 bg-background/80 backdrop-blur-sm"
        onClick={onClose}
      />
      <div className="absolute top-[20%] left-1/2 -translate-x-1/2 w-full max-w-2xl px-4">
        <div className="bg-card/95 backdrop-blur-md border border-border rounded-2xl shadow-2xl overflow-hidden">
          {/* Search Input */}
          <div className="flex items-center gap-3 p-4 border-b border-border">
            <Search className="w-5 h-5 text-cyan" />
            <Input
              autoFocus
              value={query}
              onChange={(e) => setQuery(e.target.value)}
              placeholder="Search wallet address or transaction signature..."
              className="flex-1 border-0 bg-transparent text-lg placeholder:text-muted-foreground focus-visible:ring-0 focus-visible:ring-offset-0"
            />
            <div className="flex items-center gap-1 px-2 py-1 rounded-md bg-secondary text-xs text-muted-foreground">
              <span>ESC</span>
            </div>
            <button
              onClick={onClose}
              className="p-1.5 hover:bg-secondary rounded-lg transition-colors"
            >
              <X className="w-4 h-4" />
            </button>
          </div>

          {/* Results */}
          <div className="max-h-80 overflow-y-auto">
            {results.length === 0 ? (
              <div className="p-8 text-center text-muted-foreground">
                No results found
              </div>
            ) : (
              <div className="py-2">
                {results.map((result, index) => (
                  <button
                    key={result.id}
                    onClick={() => {
                      onSelect?.(result)
                      onClose()
                    }}
                    className={cn(
                      "w-full flex items-center gap-3 px-4 py-3 transition-colors",
                      selectedIndex === index
                        ? "bg-cyan/10 text-cyan"
                        : "hover:bg-secondary text-foreground"
                    )}
                  >
                    <div className={cn(
                      "p-2 rounded-lg",
                      selectedIndex === index ? "bg-cyan/20" : "bg-secondary"
                    )}>
                      {getIcon(result.type)}
                    </div>
                    <div className="flex-1 text-left">
                      <div className="font-mono text-sm truncate">
                        {result.address}
                      </div>
                      {result.label && (
                        <div className="text-xs text-muted-foreground">
                          {result.label}
                        </div>
                      )}
                    </div>
                    <ArrowRight className={cn(
                      "w-4 h-4 transition-opacity",
                      selectedIndex === index ? "opacity-100" : "opacity-0"
                    )} />
                  </button>
                ))}
              </div>
            )}
          </div>

          {/* Footer */}
          <div className="flex items-center gap-4 px-4 py-3 border-t border-border text-xs text-muted-foreground">
            <div className="flex items-center gap-1">
              <kbd className="px-1.5 py-0.5 rounded bg-secondary">↑</kbd>
              <kbd className="px-1.5 py-0.5 rounded bg-secondary">↓</kbd>
              <span>to navigate</span>
            </div>
            <div className="flex items-center gap-1">
              <kbd className="px-1.5 py-0.5 rounded bg-secondary">↵</kbd>
              <span>to select</span>
            </div>
          </div>
        </div>
      </div>
    </div>
  )
}
