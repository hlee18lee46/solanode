import { NextRequest, NextResponse } from "next/server"
import snowflake from "snowflake-sdk"
import fs from "fs"
import path from "path"
import crypto from "crypto"

type GraphNode = {
  id?: string
  label?: string
  type?: string
  connections?: number
  balanceSol?: number
  transactionCount?: number
  firstSeen?: string
  riskScore?: number
}

type WalletData = {
  address: string
  balance_sol: number
  recent_signatures: string[]
  timestamp: string
  counterparties?: string[]
  graph?: {
    nodes?: GraphNode[]
    links?: unknown[]
  }
}

type Bind = string | number | null

function getPrivateKey(): string {
  const keyPath = path.resolve(
    process.cwd(),
    process.env.SNOWFLAKE_PRIVATE_KEY_PATH!
  )

  if (!fs.existsSync(keyPath)) {
    throw new Error(`Key file not found at ${keyPath}`)
  }

  const pem = fs.readFileSync(keyPath, "utf8")

  const key = crypto.createPrivateKey({
    key: pem,
    format: "pem",
    passphrase: process.env.SNOWFLAKE_PRIVATE_KEY_PASSPHRASE,
  })

  const exported = key.export({
    format: "pem",
    type: "pkcs8",
  })

  return typeof exported === "string"
    ? exported
    : exported.toString("utf8")
}

function createConnection() {
  return snowflake.createConnection({
    account: process.env.SNOWFLAKE_ACCOUNT,
    username: process.env.SNOWFLAKE_USER,
    warehouse: process.env.SNOWFLAKE_WAREHOUSE,
    database: process.env.SNOWFLAKE_DATABASE,
    schema: process.env.SNOWFLAKE_SCHEMA,
    role: process.env.SNOWFLAKE_ROLE,
    authenticator: "SNOWFLAKE_JWT" as const,
    privateKey: getPrivateKey(),
  })
}

function connect(conn: snowflake.Connection) {
  return new Promise<void>((resolve, reject) => {
    conn.connect((err) => {
      if (err) {
        console.error("❌ Snowflake connect error:", err)
        reject(err)
        return
      }
      console.log("✅ Snowflake connected")
      resolve()
    })
  })
}

function exec(conn: snowflake.Connection, sql: string, binds?: Bind[]) {
  return new Promise<unknown>((resolve, reject) => {
    conn.execute({
      sqlText: sql,
      binds,
      complete: (err, _stmt, rows) => {
        if (err) {
          console.error("❌ Snowflake execute error:", err)
          reject(err)
          return
        }
        resolve(rows)
      },
    })
  })
}

function close(conn: snowflake.Connection) {
  return new Promise<void>((resolve) => {
    conn.destroy(() => {
      console.log("🔌 Connection closed")
      resolve()
    })
  })
}

export async function POST(req: NextRequest) {
  let conn: snowflake.Connection | null = null

  try {
    console.log("🔥 Snowflake route hit")

    const { walletData, requestedNodeLimit } = (await req.json()) as {
      walletData: WalletData
      requestedNodeLimit: number
    }

    if (!walletData?.address) {
      return NextResponse.json(
        { ok: false, error: "Missing wallet address" },
        { status: 400 }
      )
    }

    conn = createConnection()
    await connect(conn)

    await exec(conn, `USE WAREHOUSE ${process.env.SNOWFLAKE_WAREHOUSE}`)
    await exec(conn, `USE DATABASE ${process.env.SNOWFLAKE_DATABASE}`)
    await exec(conn, `USE SCHEMA ${process.env.SNOWFLAKE_SCHEMA}`)

    const graphNodeCount = walletData.graph?.nodes?.length ?? 0
    const graphLinkCount = walletData.graph?.links?.length ?? 0

    const insertSql = `
      insert into MY_DB.PUBLIC.OPS_METRICS (
        TIMESTAMP,
        STORE_ID,
        DEVICE_ID,
        TXN_COUNT,
        SUCCESS_RATE,
        DECLINE_RATE,
        AVG_LATENCY_MS,
        ERROR_EVENT_COUNT,
        INCIDENT_FLAG,
        RISK_SCORE,
        GRAPH_LINK_COUNT,
        WALLET_DATA,
        GRAPH_NODE_COUNT,
        FETCHED_AT,
        BALANCE_SOL,
        WALLET_ADDRESS,
        FIRST_SEEN,
        NODE_ID,
        NODE_LABEL,
        NODE_TYPE,
        CONNECTIONS,
        TRANSACTION_COUNT
      )
      select
        ?,                -- TIMESTAMP
        ?,                -- STORE_ID
        ?,                -- DEVICE_ID
        ?,                -- TXN_COUNT
        ?,                -- SUCCESS_RATE
        ?,                -- DECLINE_RATE
        ?,                -- AVG_LATENCY_MS
        ?,                -- ERROR_EVENT_COUNT
        ?,                -- INCIDENT_FLAG
        ?,                -- RISK_SCORE
        ?,                -- GRAPH_LINK_COUNT
        parse_json(?),    -- WALLET_DATA
        ?,                -- GRAPH_NODE_COUNT
        ?::timestamp_ntz, -- FETCHED_AT
        ?,                -- BALANCE_SOL
        ?,                -- WALLET_ADDRESS
        ?::timestamp_ntz, -- FIRST_SEEN
        ?,                -- NODE_ID
        ?,                -- NODE_LABEL
        ?,                -- NODE_TYPE
        ?,                -- CONNECTIONS
        ?                 -- TRANSACTION_COUNT
    `

    const summaryPayload = {
      kind: "wallet_summary",
      requestedNodeLimit,
      wallet: walletData,
      storedAt: new Date().toISOString(),
    }

    const summaryBinds: Bind[] = [
      walletData.timestamp,
      "SOLANA_WALLET_GRAPH",
      "SUMMARY",
      walletData.recent_signatures?.length ?? 0,
      null,
      null,
      null,
      null,
      null,
      null,
      graphLinkCount,
      JSON.stringify(summaryPayload),
      graphNodeCount,
      walletData.timestamp,
      walletData.balance_sol ?? 0,
      walletData.address,
      null,
      null,
      null,
      null,
      null,
      null,
    ]

    await exec(conn, insertSql, summaryBinds)

    const nodes = walletData.graph?.nodes ?? []

    for (const node of nodes) {
      const nodePayload = {
        kind: "wallet_node",
        requestedNodeLimit,
        walletAddress: walletData.address,
        fetchedAt: walletData.timestamp,
        node,
      }

      const nodeBinds: Bind[] = [
        walletData.timestamp,
        walletData.address,
        "NODE",
        node.transactionCount ?? 0,
        null,
        null,
        null,
        null,
        null,
        node.riskScore ?? 0,
        graphLinkCount,
        JSON.stringify(nodePayload),
        graphNodeCount,
        walletData.timestamp,
        node.balanceSol ?? 0,
        walletData.address,
        node.firstSeen ?? null,
        node.id ?? null,
        node.label ?? null,
        node.type ?? null,
        node.connections ?? 0,
        node.transactionCount ?? 0,
      ]

      await exec(conn, insertSql, nodeBinds)
    }

    console.log("✅ Inserted summary row and node detail rows")

    await close(conn)

    return NextResponse.json({
      ok: true,
      message: "Wallet summary and node details saved to Snowflake",
      inserted: {
        walletAddress: walletData.address,
        summaryRows: 1,
        nodeRows: nodes.length,
        graphNodeCount,
        graphLinkCount,
      },
    })
  } catch (err) {
    console.error("💥 Snowflake route error:", err)

    if (conn) {
      try {
        await close(conn)
      } catch {}
    }

    return NextResponse.json(
      {
        ok: false,
        error: err instanceof Error ? err.message : String(err),
      },
      { status: 500 }
    )
  }
}