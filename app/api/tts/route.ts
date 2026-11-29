import { MsEdgeTTS, OUTPUT_FORMAT } from "msedge-tts"

export const runtime = "nodejs"
export const dynamic = "force-dynamic"

const VOICES = {
  en: "en-IN-NeerjaNeural",
  ta: "ta-IN-PallaviNeural",
} as const

const MAX_TEXT_LENGTH = 1200

function escapeXml(text: string): string {
  return text
    .replace(/&/g, "&amp;")
    .replace(/</g, "&lt;")
    .replace(/>/g, "&gt;")
    .replace(/"/g, "&quot;")
    .replace(/'/g, "&apos;")
}

async function synthesize(text: string, voice: string): Promise<Buffer> {
  const tts = new MsEdgeTTS()
  try {
    await tts.setMetadata(voice, OUTPUT_FORMAT.AUDIO_24KHZ_48KBITRATE_MONO_MP3)
    const { audioStream } = tts.toStream(escapeXml(text), { rate: "-8%", pitch: "+4Hz" })
    return await new Promise<Buffer>((resolve, reject) => {
      const chunks: Buffer[] = []
      const timer = setTimeout(() => reject(new Error("TTS timed out")), 12000)
      audioStream.on("data", (chunk: Buffer) => chunks.push(chunk))
      audioStream.on("end", () => {
        clearTimeout(timer)
        resolve(Buffer.concat(chunks))
      })
      audioStream.on("error", (error: Error) => {
        clearTimeout(timer)
        reject(error)
      })
    })
  } finally {
    tts.close()
  }
}

export async function POST(request: Request) {
  let body: { text?: unknown; lang?: unknown }
  try {
    body = await request.json()
  } catch {
    return Response.json({ ok: false, error: "Invalid JSON" }, { status: 400 })
  }

  const text = typeof body.text === "string" ? body.text.trim().slice(0, MAX_TEXT_LENGTH) : ""
  const lang = body.lang === "ta" ? "ta" : "en"
  if (!text) return Response.json({ ok: false, error: "Text is required" }, { status: 400 })

  try {
    const audio = await synthesize(text, VOICES[lang])
    if (audio.length === 0) throw new Error("No audio returned")
    return new Response(new Uint8Array(audio), {
      headers: { "Content-Type": "audio/mpeg", "Cache-Control": "no-store" },
    })
  } catch (error) {
    console.error("[oli] Neural TTS unavailable:", (error as Error).message)
    return Response.json({ ok: false, fallback: true }, { status: 503 })
  }
}
