import type { ObjectDetection } from "@tensorflow-models/coco-ssd"
import type { Worker as TesseractWorker } from "tesseract.js"
import {
  PHRASES,
  closePhrase,
  objectName,
  positionPhrase,
  type HorizontalPosition,
  type Lang,
} from "./phrases"

export type VisionMode = "obstacles" | "read" | "color" | "guard"

export async function startCamera(): Promise<MediaStream> {
  try {
    return await navigator.mediaDevices.getUserMedia({
      video: { facingMode: { ideal: "environment" }, width: { ideal: 1920 }, height: { ideal: 1080 } },
      audio: false,
    })
  } catch {
    return navigator.mediaDevices.getUserMedia({ video: true, audio: false })
  }
}

export function captureFrame(video: HTMLVideoElement): HTMLCanvasElement | null {
  const width = video.videoWidth
  const height = video.videoHeight
  if (!width || !height || video.readyState < 2) return null
  const canvas = document.createElement("canvas")
  canvas.width = width
  canvas.height = height
  const ctx = canvas.getContext("2d")
  if (!ctx) return null
  ctx.drawImage(video, 0, 0, width, height)
  return canvas
}

export async function analyzeWithGemini(
  canvas: HTMLCanvasElement,
  mode: VisionMode,
  lang: Lang,
): Promise<string | null> {
  try {
    const imageBase64 = canvas.toDataURL("image/jpeg", 0.88).split(",")[1]
    const response = await fetch("/api/vision", {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ imageBase64, mode, lang }),
    })
    const data = (await response.json()) as { ok: boolean; text?: string }
    return data.ok && data.text ? data.text : null
  } catch {
    return null
  }
}

let cocoModelPromise: Promise<ObjectDetection> | null = null

function loadCocoModel(): Promise<ObjectDetection> {
  if (!cocoModelPromise) {
    cocoModelPromise = (async () => {
      const tf = await import("@tensorflow/tfjs")
      await tf.ready()
      const cocoSsd = await import("@tensorflow-models/coco-ssd")
      return cocoSsd.load({ base: "lite_mobilenet_v2" })
    })().catch((error) => {
      cocoModelPromise = null
      throw error
    })
  }
  return cocoModelPromise
}

export function preloadOfflineVision() {
  loadCocoModel().catch(() => undefined)
}

function horizontalPosition(centerX: number, width: number): HorizontalPosition {
  const ratio = centerX / width
  if (ratio < 0.36) return "left"
  if (ratio > 0.64) return "right"
  return "center"
}

function withArticle(name: string): string {
  return /^[aeiou]/i.test(name) ? `an ${name}` : `a ${name}`
}

function joinList(items: string[], lang: Lang): string {
  if (items.length <= 1) return items.join("")
  if (lang === "ta") return items.join(", ")
  return `${items.slice(0, -1).join(", ")} and ${items[items.length - 1]}`
}

const COLOR_NAMES: Record<string, { en: string; ta: string }> = {
  red: { en: "red", ta: "சிவப்பு" },
  orange: { en: "orange", ta: "ஆரஞ்சு" },
  yellow: { en: "yellow", ta: "மஞ்சள்" },
  green: { en: "green", ta: "பச்சை" },
  blue: { en: "blue", ta: "நீலம்" },
  purple: { en: "purple", ta: "ஊதா" },
  pink: { en: "pink", ta: "இளஞ்சிவப்பு" },
  brown: { en: "brown", ta: "பழுப்பு" },
  black: { en: "black", ta: "கருப்பு" },
  white: { en: "white", ta: "வெள்ளை" },
  gray: { en: "gray", ta: "சாம்பல்" },
}

export function sampleCenterColor(canvas: HTMLCanvasElement, lang: Lang): string {
  const ctx = canvas.getContext("2d", { willReadFrequently: true })
  if (!ctx) return lang === "ta" ? "நிறம் தெளிவாகத் தெரியவில்லை." : "The color is not clear."
  const size = 80
  const x = Math.max(0, Math.floor((canvas.width - size) / 2))
  const y = Math.max(0, Math.floor((canvas.height - size) / 2))
  const width = Math.min(size, canvas.width)
  const height = Math.min(size, canvas.height)
  const pixels = ctx.getImageData(x, y, width, height).data
  let red = 0
  let green = 0
  let blue = 0
  let count = 0
  for (let i = 0; i < pixels.length; i += 4) {
    if (pixels[i + 3] < 128) continue
    red += pixels[i]
    green += pixels[i + 1]
    blue += pixels[i + 2]
    count++
  }
  if (!count) return lang === "ta" ? "நிறம் தெளிவாகத் தெரியவில்லை." : "The color is not clear."
  red /= count
  green /= count
  blue /= count
  const max = Math.max(red, green, blue)
  const min = Math.min(red, green, blue)
  if (max - min < 24) {
    const name = max < 55 ? "black" : min > 205 ? "white" : "gray"
    return lang === "ta" ? `மையத்தில் ${COLOR_NAMES[name].ta} நிறம் தெரிகிறது.` : `I see ${COLOR_NAMES[name].en} in the center.`
  }
  let name: keyof typeof COLOR_NAMES
  if (red > green * 1.35 && red > blue * 1.35) name = green > blue * 1.4 && green > 75 ? "orange" : "red"
  else if (green > red * 1.22 && green > blue * 1.12) name = red > 130 ? "yellow" : "green"
  else if (blue > red * 1.15 && blue > green * 1.08) name = red > 115 ? "purple" : "blue"
  else if (red > 150 && blue > 100 && green < red * 0.8) name = "pink"
  else name = "brown"
  return lang === "ta" ? `மையத்தில் ${COLOR_NAMES[name].ta} நிறம் தெரிகிறது.` : `I see ${COLOR_NAMES[name].en} in the center.`
}

export async function detectObstacles(canvas: HTMLCanvasElement, lang: Lang): Promise<string> {
  const model = await loadCocoModel()
  const predictions = (await model.detect(canvas, 20, 0.45))
    .filter((p) => p.score >= 0.45)
    .sort((a, b) => b.bbox[2] * b.bbox[3] - a.bbox[2] * a.bbox[3])
    .slice(0, 3)

  if (predictions.length === 0) return PHRASES.pathClear[lang]

  const frameArea = canvas.width * canvas.height
  const parts = predictions.map((prediction) => {
    const [x, , w, h] = prediction.bbox
    const position = positionPhrase(horizontalPosition(x + w / 2, canvas.width), lang)
    const name = objectName(prediction.class, lang)
    const isClose = (w * h) / frameArea > 0.25
    if (lang === "ta") return `${position} ${isClose ? `${closePhrase(lang)} ` : ""}${name}`
    return `${withArticle(name)} ${position}${isClose ? `, ${closePhrase(lang)}` : ""}`
  })

  const suffix = lang === "ta" ? " உள்ளது. கவனமாகச் செல்லுங்கள்." : ". Please move carefully."
  return `${PHRASES.seePrefix[lang]}${joinList(parts, lang)}${suffix}`
}

const ocrWorkers = new Map<string, Promise<TesseractWorker>>()

function getOcrWorker(languages: string): Promise<TesseractWorker> {
  let worker = ocrWorkers.get(languages)
  if (!worker) {
    worker = (async () => {
      const Tesseract = await import("tesseract.js")
      const instance = await Tesseract.createWorker(languages)
      await instance.setParameters({ tessedit_pageseg_mode: Tesseract.PSM.SINGLE_BLOCK })
      return instance
    })().catch((error) => {
      ocrWorkers.delete(languages)
      throw error
    })
    ocrWorkers.set(languages, worker)
  }
  return worker
}

function preprocessForOcr(source: HTMLCanvasElement): HTMLCanvasElement {
  const scale = 2
  const canvas = document.createElement("canvas")
  canvas.width = source.width * scale
  canvas.height = source.height * scale
  const ctx = canvas.getContext("2d", { willReadFrequently: true })
  if (!ctx) return source
  ctx.imageSmoothingQuality = "high"
  ctx.drawImage(source, 0, 0, canvas.width, canvas.height)

  const image = ctx.getImageData(0, 0, canvas.width, canvas.height)
  const pixels = image.data
  const contrast = 1.3
  for (let i = 0; i < pixels.length; i += 4) {
    const gray = 0.299 * pixels[i] + 0.587 * pixels[i + 1] + 0.114 * pixels[i + 2]
    const value = Math.max(0, Math.min(255, (gray - 128) * contrast + 128))
    pixels[i] = pixels[i + 1] = pixels[i + 2] = value
  }
  ctx.putImageData(image, 0, 0)
  return canvas
}

function countClearCharacters(text: string): number {
  return (text.match(/[\p{L}\p{N}]/gu) ?? []).length
}

export async function readTextOffline(canvas: HTMLCanvasElement, lang: Lang): Promise<string> {
  const worker = await getOcrWorker("tam+eng")
  const { data } = await worker.recognize(preprocessForOcr(canvas))
  const cleaned = data.text
    .split("\n")
    .map((line) => line.replace(/[^\p{L}\p{N}\p{M}\s.,:;!?₹%/&()'"-]/gu, "").replace(/\s+/g, " ").trim())
    .filter((line) => countClearCharacters(line) >= 2)
    .join(". ")

  if (countClearCharacters(cleaned) < 2 || data.confidence < 35) return PHRASES.blurry[lang]
  return `${PHRASES.readPrefix[lang]}${cleaned}`
}

export interface LocationInfo {
  latitude: number
  longitude: number
  address: string | null
  mapsUrl: string
}

function getPosition(): Promise<GeolocationPosition> {
  return new Promise((resolve, reject) => {
    if (!("geolocation" in navigator)) {
      reject(new Error("Geolocation unavailable"))
      return
    }
    navigator.geolocation.getCurrentPosition(resolve, reject, {
      enableHighAccuracy: true,
      timeout: 15000,
      maximumAge: 10000,
    })
  })
}

interface NominatimAddress {
  road?: string
  pedestrian?: string
  neighbourhood?: string
  suburb?: string
  quarter?: string
  city_district?: string
  city?: string
  town?: string
  village?: string
  county?: string
  state_district?: string
  state?: string
  postcode?: string
}

function formatAddress(address: NominatimAddress, lang: Lang): string | null {
  const street = address.road ?? address.pedestrian
  const area = address.neighbourhood ?? address.suburb ?? address.quarter ?? address.city_district
  const city = address.city ?? address.town ?? address.village ?? address.county ?? address.state_district
  const parts = [street, area, city].filter((part, index, all): part is string => !!part && all.indexOf(part) === index)
  if (parts.length === 0) return null
  return parts.join(lang === "ta" ? ", " : ", ")
}

export async function getLocation(lang: Lang): Promise<LocationInfo> {
  const position = await getPosition()
  const { latitude, longitude } = position.coords
  const mapsUrl = `https://www.google.com/maps?q=${latitude.toFixed(6)},${longitude.toFixed(6)}`
  let address: string | null = null
  try {
    const url = `https://nominatim.openstreetmap.org/reverse?format=jsonv2&zoom=18&addressdetails=1&accept-language=${lang}&lat=${latitude}&lon=${longitude}`
    const response = await fetch(url, { headers: { Accept: "application/json" } })
    if (response.ok) {
      const data = (await response.json()) as { address?: NominatimAddress }
      if (data.address) address = formatAddress(data.address, lang)
    }
  } catch {
    address = null
  }
  return { latitude, longitude, address, mapsUrl }
}

export function describeLocation(info: LocationInfo, lang: Lang): string {
  if (info.address) {
    return lang === "ta"
      ? `நீங்கள் இப்போது ${info.address} பகுதியில் இருக்கிறீர்கள். கவலைப்படாதீர்கள், நான் உங்களுடன் இருக்கிறேன்.`
      : `You are at ${info.address}. You're doing great, I'm right here with you.`
  }
  const coords = `${info.latitude.toFixed(4)}, ${info.longitude.toFixed(4)}`
  return lang === "ta"
    ? `தெரு பெயர் கிடைக்கவில்லை, ஆனால் உங்கள் இருப்பிடம் ${coords}.`
    : `I couldn't find the street name, but your position is latitude and longitude ${coords}.`
}
