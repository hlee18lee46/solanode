import { NextRequest, NextResponse } from "next/server"

export const runtime = "nodejs"

export async function POST(req: NextRequest) {
  try {
    const { walletAddress, userPrompt } = await req.json()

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

    const mongoRes = await fetch(
      `${mongoUrl}/ai/latest?wallet_address=${encodeURIComponent(walletAddress)}`,
      { cache: "no-store" }
    )

    const mongoData = await mongoRes.json()

    if (!mongoRes.ok) {
      return NextResponse.json(
        { error: "Mongo fetch failed", details: mongoData },
        { status: 500 }
      )
    }

    const prompt = `
You are auditing another AI model's blockchain risk analysis.

Audit the Snowflake Cortex output against the provided source metrics.

Wallet Address:
${mongoData.walletAddress}

Snowflake Cortex Output:
${JSON.stringify(mongoData.insight || {}, null, 2)}

Source Metrics:
${JSON.stringify(mongoData.sourceMetrics || {}, null, 2)}

Additional user instruction:
${userPrompt || "No extra instruction"}

Return ONLY valid JSON in exactly this format:
{
  "auditSummary": "string",
  "verdict": "trust | review | distrust",
  "issuesFound": ["string"],
  "missingEvidence": ["string"],
  "shouldTrustThisInsight": true
}

Rules:
- Keep it concise
- Max 2 items per array
- No markdown
- No explanation outside JSON
`

    const aiRes = await fetch(
      "https://inference.do-ai.run/v1/chat/completions",
      {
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
                "You are a strict AI auditor. Return only compact valid JSON.",
            },
            {
              role: "user",
              content: prompt,
            },
          ],
          temperature: 0.1,
          max_tokens: 800,
        }),
      }
    )

    const aiData = await aiRes.json()

    if (!aiRes.ok) {
      return NextResponse.json(
        { error: "AI request failed", details: aiData },
        { status: 500 }
      )
    }

    const raw = aiData?.choices?.[0]?.message?.content

    if (!raw) {
      return NextResponse.json(
        { error: "No AI response" },
        { status: 500 }
      )
    }

    let parsed

    try {
      parsed = JSON.parse(raw)
    } catch {
      const firstBrace = raw.indexOf("{")
      const lastBrace = raw.lastIndexOf("}")

      if (firstBrace !== -1 && lastBrace !== -1 && lastBrace > firstBrace) {
        try {
          parsed = JSON.parse(raw.slice(firstBrace, lastBrace + 1))
        } catch {
          return NextResponse.json(
            { error: "Invalid JSON from model", raw },
            { status: 500 }
          )
        }
      } else {
        return NextResponse.json(
          { error: "Invalid JSON from model", raw },
          { status: 500 }
        )
      }
    }

    return NextResponse.json({
      ok: true,
      walletAddress,
      userPrompt: userPrompt || "",
      originalInsight: mongoData.insight,
      audit: parsed,
    })
  } catch (err) {
    console.error("audit-insight error:", err)

    return NextResponse.json(
      {
        error:
          err instanceof Error ? err.message : "Unknown server error",
      },
      { status: 500 }
    )
  }
}