import { PHRASES } from "@/lib/oli/phrases"

export const runtime = "nodejs"
export const dynamic = "force-dynamic"

const GEMINI_URL = "https://generativelanguage.googleapis.com/v1beta/models/gemini-2.5-flash:generateContent"
const MAX_IMAGE_BASE64_LENGTH = 12_000_000

function buildPrompt(mode: "obstacles" | "read" | "color" | "guard", lang: "en" | "ta"): string {
  const language = lang === "ta" ? "Tamil" : "English"
  const essentials = [
    "In one natural scan, prioritize clearly visible Indian daily-life essentials: Indian currency denominations (₹10, ₹20, ₹50, ₹100, ₹200, ₹500), bus route number and destination, and medicine brand or generic name with its EXP expiry date.",
    "Only when a medicine is clearly visible, include its legible name and EXP date followed by: Please confirm with a pharmacist or family member before taking.",
    "Never recommend a dose or whether to take a medicine.",
    "Also report useful colors, printed numbers, and path obstacles with spatial direction (left, straight ahead, right).",
    "Never infer details that are blurry, obscured, or too small to read. Mention only what is confidently clear.",
    "Use 1-2 short, warm, simple sentences.",
    `Reply only in ${language}; translate naturally, including the medicine safety reminder.`,
  ]
  if (mode === "color") {
    return ["Name the dominant everyday color at the center of this image, only if clearly visible.", "Do not guess if unclear.", `Reply only in ${language} using a simple color name.`].join(" ")
  }
  if (mode === "guard") {
    return [
      "You are a calm walking safety assistant for a blind person.",
      "Report only immediate path obstacles visible in this frame, their direction (left, straight ahead, or right), and a brief safe action if needed.",
      "Use one short sentence. Do not guess, list unrelated objects, or repeat general advice.",
      "If no obstacle is clearly visible, say 'Clear ahead.'",
      `Reply only in ${language}.`,
    ].join(" ")
  }
  if (mode === "obstacles") {
    return ["You are calmly guiding a blind person who is walking.", ...essentials, "Prioritize immediate path hazards first, stating their direction.", "If no obstacle is visible, say the path looks clear."].join(" ")
  }
  return ["Help a blind person read this camera image.", ...essentials, "Prioritize currency denomination, bus route and destination, then medicine name and EXP date. For other text, read only clearly visible words or numbers; do not describe unreadable text."].join(" ")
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
  const mode = body.mode === "read" || body.mode === "color" || body.mode === "guard" ? body.mode : "obstacles"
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
          maxOutputTokens: 160,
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
