import { NextResponse } from "next/server"
import { Connection, PublicKey } from "@solana/web3.js"

const connection = new Connection("https://api.devnet.solana.com", "confirmed")

const EXCLUDED_ADDRESSES = new Set([
  "11111111111111111111111111111111",
  "SysvarRent111111111111111111111111111111111",
  "SysvarC1ock11111111111111111111111111111111",
  "SysvarRecentB1ockHashes11111111111111111111",
  "SysvarFees111111111111111111111111111111111",
  "ComputeBudget111111111111111111111111111111",
  "AddressLookupTab1e1111111111111111111111111",
  "TokenkegQfeZyiNwAJbNbGKPFXCWuBvf9Ss623VQ5DA",
  "ATokenGPvbdGVxr1b2hvZbsiqW5xWH25efTNsLJA8knL",
])

type GraphNode = {
  id: string
  label: string
  type: "normal"
  connections: number
  balanceSol?: number
  transactionCount?: number
  firstSeen?: string
  riskScore?: number
}

type GraphLink = {
  source: string
  target: string
  signature: string
  blockTime: number | null
}

export async function GET(request: Request) {
  const { searchParams } = new URL(request.url)
  const address = searchParams.get("address")
  const limitParam = searchParams.get("limit")
  const limit = Math.min(Math.max(Number(limitParam) || 30, 1), 50)

  if (!address) {
    return NextResponse.json(
      { error: "Wallet address is required" },
      { status: 400 }
    )
  }

  try {
    let pubKey: PublicKey

    try {
      pubKey = new PublicKey(address)
    } catch {
      return NextResponse.json(
        { error: "Invalid wallet address" },
        { status: 400 }
      )
    }

    const balanceLamports = await connection.getBalance(pubKey)

    const signatures = await connection.getSignaturesForAddress(pubKey, {
      limit,
    })

    const parsedTransactions = await Promise.all(
      signatures.map(async (signatureInfo) => {
        try {
          const parsedTransaction = await connection.getParsedTransaction(
            signatureInfo.signature,
            {
              maxSupportedTransactionVersion: 0,
            }
          )

          return {
            signatureInfo,
            parsedTransaction,
          }
        } catch (error) {
          console.error(
            `Failed to parse transaction ${signatureInfo.signature}:`,
            error
          )
          return {
            signatureInfo,
            parsedTransaction: null,
          }
        }
      })
    )

    const counterpartySet = new Set<string>()
    const links: GraphLink[] = []
    const counterpartyTransactionCount = new Map<string, number>()

    for (const item of parsedTransactions) {
      const parsedTransaction = item.parsedTransaction
      if (!parsedTransaction) continue

      const accountKeys = parsedTransaction.transaction.message.accountKeys

      const accountAddresses = accountKeys
        .map((accountKey: any) => {
          if (accountKey?.pubkey) {
            return accountKey.pubkey.toString()
          }
          return accountKey.toString()
        })
        .filter((accountAddress) => accountAddress !== address)
        .filter((accountAddress) => !EXCLUDED_ADDRESSES.has(accountAddress))

      const uniqueCounterpartiesInTransaction = [...new Set(accountAddresses)]

      for (const counterpartyAddress of uniqueCounterpartiesInTransaction) {
        counterpartySet.add(counterpartyAddress)

        const currentCount =
          counterpartyTransactionCount.get(counterpartyAddress) || 0

        counterpartyTransactionCount.set(
          counterpartyAddress,
          currentCount + 1
        )

        links.push({
          source: address,
          target: counterpartyAddress,
          signature: item.signatureInfo.signature,
          blockTime: item.signatureInfo.blockTime ?? null,
        })
      }
    }

    const counterpartyAddresses = Array.from(counterpartySet)

    const counterpartyBalanceEntries = await Promise.all(
      counterpartyAddresses.map(async (counterpartyAddress) => {
        try {
          const counterpartyPubKey = new PublicKey(counterpartyAddress)
          const counterpartyLamports = await connection.getBalance(counterpartyPubKey)

          return [
            counterpartyAddress,
            counterpartyLamports / 1_000_000_000,
          ] as const
        } catch (error) {
          console.error(
            `Failed to fetch balance for counterparty ${counterpartyAddress}:`,
            error
          )
          return [counterpartyAddress, undefined] as const
        }
      })
    )

    const counterpartyBalanceMap = new Map(counterpartyBalanceEntries)

    const mainWalletNode: GraphNode = {
      id: address,
      label: address,
      type: "normal",
      connections: counterpartyAddresses.length,
      balanceSol: balanceLamports / 1_000_000_000,
      transactionCount: signatures.length,
      firstSeen:
        signatures.length > 0 && signatures[signatures.length - 1].blockTime
          ? new Date(
              signatures[signatures.length - 1].blockTime! * 1000
            ).toISOString()
          : new Date().toISOString(),
      riskScore: 10,
    }

    const counterpartyNodes: GraphNode[] = counterpartyAddresses.map(
      (counterpartyAddress) => ({
        id: counterpartyAddress,
        label: counterpartyAddress,
        type: "normal",
        connections: counterpartyTransactionCount.get(counterpartyAddress) || 1,
        balanceSol: counterpartyBalanceMap.get(counterpartyAddress),
        transactionCount:
          counterpartyTransactionCount.get(counterpartyAddress) || 1,
        riskScore: 20,
      })
    )

    const walletData = {
      address,
      balance_sol: balanceLamports / 1_000_000_000,
      recent_signatures: signatures.map((signatureInfo) => signatureInfo.signature),
      timestamp: new Date().toISOString(),
      counterparties: counterpartyAddresses,
      graph: {
        nodes: [mainWalletNode, ...counterpartyNodes],
        links,
      },
    }

    console.log("========================================")
    console.log("🚀 NEW SOLANA FLOW DATA FETCHED:")
    console.log(JSON.stringify(walletData, null, 2))
    console.log("========================================")

    return NextResponse.json(walletData)
  } catch (error) {
    console.error("❌ Solana Fetch Error:", error)
    return NextResponse.json(
      { error: "Failed to fetch from Devnet" },
      { status: 500 }
    )
  }
}