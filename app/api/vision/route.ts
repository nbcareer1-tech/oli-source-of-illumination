import { PHRASES } from "@/lib/oli/phrases"

export const runtime = "nodejs"
export const dynamic = "force-dynamic"

const GEMINI_URL = "https://generativelanguage.googleapis.com/v1beta/models/gemini-2.5-flash:generateContent"
const MAX_IMAGE_BASE64_LENGTH = 12_000_000

function buildPrompt(mode: "obstacles" | "read", lang: "en" | "ta"): string {
  const language = lang === "ta" ? "Tamil" : "English"
  if (mode === "obstacles") {
    return [
      "You are guiding a blind person who is walking.",
      "Describe ONLY objects or path obstacles that are clearly visible in this camera image,",
      "and say whether each one is on the left, on the right, or straight ahead.",
      "Use 1-2 short, simple, calm sentences. Do not guess or invent anything.",
      "If nothing is in the way, say the path looks clear.",
      `Reply only in ${language}.`,
    ].join(" ")
  }
  return [
    "Read ONLY the actual printed or handwritten letters, numbers, or signs clearly visible in this image.",
    "Return just the text itself in simple words, keeping its original language. Do not describe the image.",
    "Do not invent, guess, or complete missing words.",
    `If no text is clearly readable, reply exactly: ${PHRASES.blurry[lang]}`,
  ].join(" ")
}

interface GeminiResponse {
  candidates?: { content?: { parts?: { text?: string }[] } }[]
}

export async function POST(request: Request) {
  const apiKey = process.env.GEMINI_API_KEY?.trim()
  if (!apiKey) return Response.json({ ok: false, fallback: true })

  let body: { imageBase64?: unknown; mode?: unknown; lang?: unknown }
  try {
    body = await request.json()
  } catch {
    return Response.json({ ok: false, error: "Invalid JSON" }, { status: 400 })
  }

  const imageBase64 = typeof body.imageBase64 === "string" ? body.imageBase64 : ""
  const mode = body.mode === "read" ? "read" : "obstacles"
  const lang = body.lang === "ta" ? "ta" : "en"
  if (!imageBase64 || imageBase64.length > MAX_IMAGE_BASE64_LENGTH || !/^[A-Za-z0-9+/=]+$/.test(imageBase64)) {
    return Response.json({ ok: false, error: "A valid JPEG image is required" }, { status: 400 })
  }

  try {
    const response = await fetch(GEMINI_URL, {
      method: "POST",
      headers: { "Content-Type": "application/json", "x-goog-api-key": apiKey },
      body: JSON.stringify({
        contents: [
          {
            role: "user",
            parts: [
              { text: buildPrompt(mode, lang) },
              { inline_data: { mime_type: "image/jpeg", data: imageBase64 } },
            ],
          },
        ],
        generationConfig: {
          temperature: 0.1,
          maxOutputTokens: 100,
          thinkingConfig: { thinkingBudget: 0 },
        },
      }),
      signal: AbortSignal.timeout(15000),
    })
    if (!response.ok) throw new Error(`Gemini ${response.status}`)
    const data = (await response.json()) as GeminiResponse
    const text = data.candidates?.[0]?.content?.parts
      ?.map((part) => part.text ?? "")
      .join(" ")
      .replace(/\s+/g, " ")
      .trim()
    if (!text) throw new Error("Empty Gemini response")
    return Response.json({ ok: true, text })
  } catch (error) {
    console.error("[oli] Gemini vision failed:", (error as Error).message)
    return Response.json({ ok: false, fallback: true }, { status: 502 })
  }
}
