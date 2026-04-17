import { NextRequest, NextResponse } from "next/server"
import snowflake from "snowflake-sdk"

export const runtime = "nodejs"
export const dynamic = "force-dynamic"

type AiInsightRequestBody = {
  walletAddress?: string
  model?: string
  userPrompt?: string
}

type SnowflakeInsightRow = {
  INSIGHT_JSON?: string
}

type SourceMetricsRow = {
  WALLET_ADDRESS?: string
  TIMESTAMP?: string
  STORE_ID?: string
  DEVICE_ID?: string
  TXN_COUNT?: number
  SUCCESS_RATE?: number
  DECLINE_RATE?: number
  AVG_LATENCY_MS?: number
  ERROR_EVENT_COUNT?: number
  INCIDENT_FLAG?: boolean
  RISK_SCORE?: number
  GRAPH_LINK_COUNT?: number
  GRAPH_NODE_COUNT?: number
  BALANCE_SOL?: number
  FETCHED_AT?: string
}

function getRequiredEnv(name: string): string {
  const value = process.env[name]
  if (!value) {
    throw new Error(`Missing required environment variable: ${name}`)
  }
  return value
}

function createSnowflakeConnection() {
  return snowflake.createConnection({
    account: getRequiredEnv("SNOWFLAKE_ACCOUNT"),
    username: getRequiredEnv("SNOWFLAKE_USER"),
    password: getRequiredEnv("SNOWFLAKE_PASSWORD"),
    warehouse: getRequiredEnv("SNOWFLAKE_WAREHOUSE"),
    database: getRequiredEnv("SNOWFLAKE_DATABASE"),
    schema: getRequiredEnv("SNOWFLAKE_SCHEMA"),
    role: process.env.SNOWFLAKE_ROLE,
  })
}

function connectAsync(connection: snowflake.Connection): Promise<void> {
  return new Promise((resolve, reject) => {
    connection.connect((error) => {
      if (error) {
        reject(error)
        return
      }
      resolve()
    })
  })
}

function executeAsync<T = Record<string, unknown>>(
  connection: snowflake.Connection,
  sqlText: string,
  binds: unknown[] = []
): Promise<T[]> {
  return new Promise((resolve, reject) => {
    connection.execute({
      sqlText,
      binds,
      complete: (error, _stmt, rows) => {
        if (error) {
          reject(error)
          return
        }
        resolve((rows as T[]) ?? [])
      },
    })
  })
}

function destroyAsync(connection: snowflake.Connection): Promise<void> {
  return new Promise((resolve) => {
    connection.destroy(() => resolve())
  })
}

export async function POST(request: NextRequest) {
  let connection: snowflake.Connection | null = null

  try {
    const body = (await request.json()) as AiInsightRequestBody
    const walletAddress = body.walletAddress?.trim()
    const model = body.model?.trim() || "mistral-large2"
    const userPrompt = body.userPrompt?.trim() || ""

    if (!walletAddress) {
      return NextResponse.json(
        { error: "walletAddress is required" },
        { status: 400 }
      )
    }

    const tableName =
      process.env.SNOWFLAKE_WALLET_SUMMARY_TABLE || "MY_DB.PUBLIC.OPS_METRICS"

    const mongoServiceBaseUrl =
      process.env.MONGO_SERVICE_BASE_URL || "http://127.0.0.1:8010"

    connection = createSnowflakeConnection()
    await connectAsync(connection)

    const sqlText = `
      WITH latest_wallet AS (
        SELECT
          WALLET_ADDRESS,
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
          GRAPH_NODE_COUNT,
          BALANCE_SOL,
          FETCHED_AT
        FROM ${tableName}
        WHERE WALLET_ADDRESS = ?
        ORDER BY FETCHED_AT DESC
        LIMIT 1
      ),
      prompt_data AS (
        SELECT OBJECT_CONSTRUCT(
          'wallet_address', WALLET_ADDRESS,
          'timestamp', TIMESTAMP,
          'store_id', STORE_ID,
          'device_id', DEVICE_ID,
          'txn_count', TXN_COUNT,
          'success_rate', SUCCESS_RATE,
          'decline_rate', DECLINE_RATE,
          'avg_latency_ms', AVG_LATENCY_MS,
          'error_event_count', ERROR_EVENT_COUNT,
          'incident_flag', INCIDENT_FLAG,
          'risk_score', RISK_SCORE,
          'graph_link_count', GRAPH_LINK_COUNT,
          'graph_node_count', GRAPH_NODE_COUNT,
          'balance_sol', BALANCE_SOL,
          'fetched_at', FETCHED_AT
        ) AS metrics
        FROM latest_wallet
      )
      SELECT TO_JSON(
        AI_COMPLETE(
          ?,
          CONCAT(
            'You are a fintech and blockchain risk analyst. ',
            'Analyze the wallet, transaction, and operational metrics below. ',
            'Return practical AI insight for a dashboard. ',
            'Focus on fraud risk, suspicious patterns, operational anomalies, and what the user should do next. ',
            'Be concise and business-friendly. ',
            'Additional user instruction: ',
            ?,
            '. Data: ',
            TO_JSON(metrics)
          ),
          OBJECT_CONSTRUCT(
            'temperature', 0.2,
            'max_tokens', 500
          ),
          TYPE OBJECT(
            summary STRING,
            risk_level STRING,
            anomalies ARRAY(STRING),
            likely_causes ARRAY(STRING),
            recommended_actions ARRAY(STRING),
            confidence FLOAT
          )
        )
      ) AS INSIGHT_JSON
      FROM prompt_data
    `

    const insightRows = await executeAsync<SnowflakeInsightRow>(
      connection,
      sqlText,
      [walletAddress, model, userPrompt || "No extra instruction"]
    )

    if (!insightRows.length || !insightRows[0]?.INSIGHT_JSON) {
      return NextResponse.json(
        { error: "No wallet data found for AI insight generation" },
        { status: 404 }
      )
    }

    let parsedInsight: unknown
    try {
      parsedInsight = JSON.parse(insightRows[0].INSIGHT_JSON)
    } catch {
      return NextResponse.json(
        {
          error: "Snowflake returned non-JSON insight output",
          raw: insightRows[0].INSIGHT_JSON,
        },
        { status: 500 }
      )
    }

    const sourceMetricsRows = await executeAsync<SourceMetricsRow>(
      connection,
      `
      SELECT
        WALLET_ADDRESS,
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
        GRAPH_NODE_COUNT,
        BALANCE_SOL,
        FETCHED_AT
      FROM ${tableName}
      WHERE WALLET_ADDRESS = ?
      ORDER BY FETCHED_AT DESC
      LIMIT 1
      `,
      [walletAddress]
    )

    const sourceMetrics = sourceMetricsRows[0] || {}

    const mongoSaveResponse = await fetch(`${mongoServiceBaseUrl}/ai/save`, {
      method: "POST",
      headers: {
        "Content-Type": "application/json",
      },
      body: JSON.stringify({
        walletAddress,
        modelName: "snowflake-cortex",
        insight: parsedInsight,
        sourceMetrics,
        fetchedAt:
          typeof sourceMetrics.FETCHED_AT === "string"
            ? sourceMetrics.FETCHED_AT
            : new Date().toISOString(),
      }),
    })

    const mongoSaveResult = await mongoSaveResponse.json()

    if (!mongoSaveResponse.ok) {
      return NextResponse.json(
        {
          error: "Failed to save AI insight to MongoDB",
          details: mongoSaveResult,
        },
        { status: 500 }
      )
    }

    return NextResponse.json({
      ok: true,
      walletAddress,
      model,
      userPrompt,
      insight: parsedInsight,
      savedToMongo: true,
    })
  } catch (error) {
    console.error("AI insight route error:", error)

    return NextResponse.json(
      {
        ok: false,
        error: error instanceof Error ? error.message : "Unknown server error",
      },
      { status: 500 }
    )
  } finally {
    if (connection) {
      await destroyAsync(connection)
    }
  }
}