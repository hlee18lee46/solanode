"use client"

import { useEffect, useState } from "react"
import { Search, Command, Activity, Zap, Wallet } from "lucide-react"
import { Button } from "@/components/ui/button"

interface HeaderProps {
  onSearchOpen?: () => void
}

type PhantomProvider = {
  isPhantom?: boolean
  publicKey?: {
    toString: () => string
  }
  connect: () => Promise<{ publicKey?: { toString: () => string } }>
  disconnect: () => Promise<void>
}

declare global {
  interface Window {
    phantom?: {
      solana?: PhantomProvider
    }
    solana?: PhantomProvider
  }
}

function shortenWalletAddress(walletAddress: string) {
  return `${walletAddress.slice(0, 4)}...${walletAddress.slice(-4)}`
}

export function Header({ onSearchOpen }: HeaderProps) {
  const [walletAddress, setWalletAddress] = useState("")
  const [isConnectingWallet, setIsConnectingWallet] = useState(false)
  const [isMounted, setIsMounted] = useState(false)

  useEffect(() => {
    setIsMounted(true)

    const phantomProvider = window?.phantom?.solana || window?.solana

    if (phantomProvider?.publicKey) {
      setWalletAddress(phantomProvider.publicKey.toString())
    }
  }, [])

  async function connectPhantomWallet() {
    try {
      setIsConnectingWallet(true)

      const phantomProvider = window?.phantom?.solana || window?.solana

      if (!phantomProvider || !phantomProvider.isPhantom) {
        window.open("https://phantom.app/", "_blank")
        return
      }

      const connectionResponse = await phantomProvider.connect()

      if (connectionResponse?.publicKey) {
        setWalletAddress(connectionResponse.publicKey.toString())
      } else if (phantomProvider.publicKey) {
        setWalletAddress(phantomProvider.publicKey.toString())
      }
    } catch (error) {
      console.error("Failed to connect Phantom wallet:", error)
    } finally {
      setIsConnectingWallet(false)
    }
  }

  async function disconnectPhantomWallet() {
    try {
      const phantomProvider = window?.phantom?.solana || window?.solana

      if (!phantomProvider) return

      await phantomProvider.disconnect()
      setWalletAddress("")
    } catch (error) {
      console.error("Failed to disconnect Phantom wallet:", error)
    }
  }

  return (
    <header className="absolute left-0 right-0 top-0 z-10 h-16">
      <div className="flex h-full items-center justify-between border-b border-border bg-card/60 px-4 backdrop-blur-md">
        <div className="flex items-center gap-3">
          <div className="flex h-9 w-9 items-center justify-center rounded-lg bg-cyan/20">
            <Activity className="h-5 w-5 text-cyan" />
          </div>
          <div>
            <h1 className="font-semibold text-foreground">SolaNode</h1>
            <p className="text-xs text-muted-foreground">3D Network Explorer</p>
          </div>
        </div>

        <Button
          variant="outline"
          onClick={onSearchOpen}
          disabled={!onSearchOpen}
          className="w-80 justify-start gap-2 border-border bg-secondary/50 hover:border-cyan/50 hover:bg-secondary"
        >
          <Search className="h-4 w-4 text-muted-foreground" />
          <span className="text-muted-foreground">
            Search address or transaction...
          </span>
          <div className="ml-auto flex items-center gap-0.5 text-xs text-muted-foreground">
            <Command className="h-3 w-3" />
            <span>K</span>
          </div>
        </Button>

        <div className="flex items-center gap-4">
          <div className="flex items-center gap-2 rounded-full border border-success/30 bg-success/10 px-3 py-1.5">
            <Zap className="h-3.5 w-3.5 text-success" />
            <span className="text-xs font-medium text-success">Live</span>
          </div>

          <div className="text-right">
            <div className="text-xs text-muted-foreground">Network</div>
            <div className="text-sm font-medium text-foreground">
              Solana Devnet
            </div>
          </div>

          {isMounted && walletAddress ? (
            <div className="flex items-center gap-2">
              <div className="rounded-full border border-cyan/30 bg-cyan/10 px-3 py-1.5 text-xs font-medium text-cyan">
                {shortenWalletAddress(walletAddress)}
              </div>
              <Button
                variant="outline"
                onClick={disconnectPhantomWallet}
                className="gap-2"
              >
                <Wallet className="h-4 w-4" />
                Disconnect
              </Button>
            </div>
          ) : (
            <Button
              onClick={connectPhantomWallet}
              disabled={isConnectingWallet}
              className="gap-2"
            >
              <Wallet className="h-4 w-4" />
              {isConnectingWallet ? "Connecting..." : "Connect Phantom"}
            </Button>
          )}
        </div>
      </div>
    </header>
  )
}