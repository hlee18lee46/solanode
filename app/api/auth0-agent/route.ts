import { NextRequest, NextResponse } from "next/server"

export const runtime = "nodejs"

type LatestAiRecord = {
  walletAddress?: string
  insight?: unknown
  sourceMetrics?: unknown
  fetchedAt?: string | null
}

type AgentReply = {
  answer: string
  confidence: "low" | "medium" | "high"
  citedDataUsed: string[]
  recommendedNextStep: string
}

function tryParseJson<T>(raw: string): T | null {
  try {
    return JSON.parse(raw) as T
  } catch {
    const firstBrace = raw.indexOf("{")
    const lastBrace = raw.lastIndexOf("}")

    if (firstBrace !== -1 && lastBrace !== -1 && lastBrace > firstBrace) {
      try {
        return JSON.parse(raw.slice(firstBrace, lastBrace + 1)) as T
      } catch {
        return null
      }
    }

    return null
  }
}

export async function POST(req: NextRequest) {
  try {
    const body = await req.json()
    const walletAddress = String(body?.walletAddress || "").trim()
    const userPrompt = String(body?.userPrompt || "").trim()

    if (!walletAddress) {
      return NextResponse.json(
        { error: "walletAddress is required" },
        { status: 400 }
      )
    }

    const apiKey = process.env.GRADIENT_API_KEY
    const model = process.env.GRADIENT_MODEL_ID || "openai-gpt-oss-120b"
    const mongoUrl =
      process.env.MONGO_SERVICE_BASE_URL || "http://127.0.0.1:8010"

    if (!apiKey) {
      return NextResponse.json(
        { error: "Missing GRADIENT_API_KEY" },
        { status: 500 }
      )
    }

    // 1) Fetch latest saved insight + metrics from your Mongo service
    const latestRes = await fetch(
      `${mongoUrl}/ai/latest?wallet_address=${encodeURIComponent(walletAddress)}`,
      { cache: "no-store" }
    )

    const latestData = (await latestRes.json()) as LatestAiRecord | { error?: string }

    if (!latestRes.ok) {
      return NextResponse.json(
        {
          error: "Failed to fetch latest AI data from Mongo service",
          details: latestData,
        },
        { status: 500 }
      )
    }

    const latest = latestData as LatestAiRecord

    // 2) Build a chatbot-style agent prompt over your own data
    const prompt = `
You are an AI blockchain operations assistant.

You are chatting with a user about their blockchain analytics and prior AI insight.
Use ONLY the supplied wallet data.
Do not invent facts not supported by the provided data.

Wallet Address:
${walletAddress}

Latest Saved Insight:
${JSON.stringify(latest.insight ?? {}, null, 2)}

Source Metrics:
${JSON.stringify(latest.sourceMetrics ?? {}, null, 2)}

Fetched At:
${latest.fetchedAt ?? "unknown"}

User Question:
${userPrompt || "Summarize the latest insight and metrics for this wallet."}

Return ONLY valid JSON in exactly this format:
{
  "answer": "string",
  "confidence": "low | medium | high",
  "citedDataUsed": ["string"],
  "recommendedNextStep": "string"
}

Rules:
- Keep the answer concise but useful
- citedDataUsed should have at most 3 items
- No markdown
- No explanation outside JSON
`

    // 3) Ask the model to act as your "agent"
    const aiRes = await fetch("https://inference.do-ai.run/v1/chat/completions", {
      method: "POST",
      headers: {
        "Content-Type": "application/json",
        Authorization: `Bearer ${apiKey}`,
      },
      body: JSON.stringify({
        model,
        messages: [
          {
            role: "system",
            content:
              "You are a strict blockchain analytics assistant. Return only compact valid JSON.",
          },
          {
            role: "user",
            content: prompt,
          },
        ],
        temperature: 0.2,
        max_tokens: 900,
      }),
    })

    const aiData = await aiRes.json()

    if (!aiRes.ok) {
      return NextResponse.json(
        { error: "AI request failed", details: aiData },
        { status: 500 }
      )
    }

    const raw = aiData?.choices?.[0]?.message?.content

    if (!raw || typeof raw !== "string") {
      return NextResponse.json(
        { error: "No AI response content returned" },
        { status: 500 }
      )
    }

    const parsed = tryParseJson<AgentReply>(raw)

    if (!parsed) {
      return NextResponse.json(
        { error: "Invalid JSON from model", raw },
        { status: 500 }
      )
    }

    // 4) Optional: persist this chatbot response back to Mongo
    let saveResult: unknown = null
    try {
      const saveRes = await fetch(`${mongoUrl}/ai/agent/save`, {
        method: "POST",
        headers: {
          "Content-Type": "application/json",
        },
        body: JSON.stringify({
          walletAddress,
          userPrompt,
          agentResponse: parsed,
          originalInsight: latest.insight ?? null,
          sourceMetrics: latest.sourceMetrics ?? null,
          fetchedAt: latest.fetchedAt ?? null,
          savedAt: new Date().toISOString(),
        }),
      })

      saveResult = await saveRes.json().catch(() => null)

      if (!saveRes.ok) {
        console.warn("Agent response save failed:", saveResult)
      }
    } catch (saveErr) {
      console.warn("Agent response save request failed:", saveErr)
    }

    return NextResponse.json({
      ok: true,
      walletAddress,
      userPrompt,
      latestInsight: latest.insight ?? null,
      sourceMetrics: latest.sourceMetrics ?? null,
      agent: parsed,
      saveResult,
    })
  } catch (err) {
    console.error("auth0-agent route error:", err)

    return NextResponse.json(
      {
        error: err instanceof Error ? err.message : "Unknown server error",
      },
      { status: 500 }
    )
  }
}