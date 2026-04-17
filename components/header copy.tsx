"use client"

import { useEffect, useState } from "react"
import { Wallet, Menu } from "lucide-react"
import { Button } from "@/components/ui/button"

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

export default function LandingHeader() {
  const [isMounted, setIsMounted] = useState(false)
  const [walletAddress, setWalletAddress] = useState("")
  const [isConnectingWallet, setIsConnectingWallet] = useState(false)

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
    <header className="sticky top-0 z-50 border-b border-white/10 bg-black/40 backdrop-blur-xl">
      <div className="mx-auto flex max-w-7xl items-center justify-between px-6 py-4 md:px-10 lg:px-16">
        <div className="flex items-center gap-3">
          <div className="flex h-11 w-11 items-center justify-center rounded-2xl border border-white/10 bg-white/5">
            <Wallet className="h-5 w-5 text-emerald-300" />
          </div>
          <div>
            <p className="text-sm font-medium text-white">SolanaScope</p>
            <p className="text-xs text-white/50">
              Wallet Visualization Platform
            </p>
          </div>
        </div>

        <nav className="hidden items-center gap-8 md:flex">
          <a
            href="#features"
            className="text-sm text-white/70 transition hover:text-white"
          >
            Features
          </a>
          <a
            href="#visualization"
            className="text-sm text-white/70 transition hover:text-white"
          >
            Visualization
          </a>
          <a
            href="#workflow"
            className="text-sm text-white/70 transition hover:text-white"
          >
            Workflow
          </a>
        </nav>

        <div className="flex items-center gap-3">
          {isMounted && walletAddress ? (
            <>
              <div className="hidden rounded-2xl border border-emerald-400/20 bg-emerald-400/10 px-4 py-2 text-sm text-emerald-300 sm:block">
                {shortenWalletAddress(walletAddress)}
              </div>
              <Button
                onClick={disconnectPhantomWallet}
                variant="outline"
                className="rounded-2xl border-white/15 bg-white/5 text-white hover:bg-white/10"
              >
                Disconnect
              </Button>
            </>
          ) : (
            <Button
              onClick={connectPhantomWallet}
              disabled={isConnectingWallet}
              className="rounded-2xl"
            >
              {isConnectingWallet ? "Connecting..." : "Connect Phantom"}
            </Button>
          )}

          <Button
            variant="outline"
            size="icon"
            className="rounded-2xl border-white/15 bg-white/5 text-white hover:bg-white/10 md:hidden"
          >
            <Menu className="h-5 w-5" />
          </Button>
        </div>
      </div>
    </header>
  )
}