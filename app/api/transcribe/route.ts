export const runtime = "nodejs"
export const dynamic = "force-dynamic"

const WISPR_URL = "https://platform-api.wisprflow.ai/api/v1/dash/api"
const MAX_AUDIO_BASE64_LENGTH = 8_000_000

export async function POST(request: Request) {
  const wisprKey = process.env.WISPR_API_KEY?.trim()
  if (!wisprKey) return Response.json({ ok: false, fallback: true })

  let body: { audioBase64?: unknown; lang?: unknown }
  try {
    body = await request.json()
  } catch {
    return Response.json({ ok: false, error: "Invalid JSON" }, { status: 400 })
  }

  const audioBase64 = typeof body.audioBase64 === "string" ? body.audioBase64 : ""
  const lang = body.lang === "ta" ? "ta" : "en"
  if (!audioBase64 || audioBase64.length > MAX_AUDIO_BASE64_LENGTH) {
    return Response.json({ ok: false, error: "Audio is required" }, { status: 400 })
  }

  try {
    const response = await fetch(WISPR_URL, {
      method: "POST",
      headers: { "Content-Type": "application/json", Authorization: `Bearer ${wisprKey}` },
      body: JSON.stringify({
        audio: audioBase64,
        language: [lang],
        context: { app: { type: "other" } },
      }),
      signal: AbortSignal.timeout(15000),
    })
    if (!response.ok) throw new Error(`Wispr ${response.status}`)
    const data = (await response.json()) as { text?: string; transcript?: string }
    const text = (data.text ?? data.transcript ?? "").trim()
    if (!text) throw new Error("Empty transcript")
    return Response.json({ ok: true, text })
  } catch (error) {
    console.error("[oli] Wispr transcription failed:", (error as Error).message)
    return Response.json({ ok: false, fallback: true }, { status: 502 })
  }
}
