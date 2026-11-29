import type { Lang } from "./phrases"

const BROWSER_VOICE_PREFERENCES: Record<Lang, string[]> = {
  en: ["Neerja", "Heera", "Google UK English Female", "Veena", "Female"],
  ta: ["Pallavi", "Google தமிழ்", "Valluvar", "Tamil"],
}

const LOCALES: Record<Lang, string> = { en: "en-IN", ta: "ta-IN" }

export function vibrate(ms = 40) {
  if (typeof navigator !== "undefined" && "vibrate" in navigator) {
    try {
      navigator.vibrate(ms)
    } catch {
      // Some browsers throw when vibration is blocked by policy; haptics are optional.
    }
  }
}

export async function playAlertBeeps(count = 3): Promise<void> {
  const AudioCtx = window.AudioContext ?? (window as unknown as { webkitAudioContext?: typeof AudioContext }).webkitAudioContext
  if (!AudioCtx) return
  const ctx = new AudioCtx()
  const beepLength = 0.22
  const gap = 0.14
  for (let i = 0; i < count; i++) {
    const start = ctx.currentTime + i * (beepLength + gap)
    const oscillator = ctx.createOscillator()
    const gain = ctx.createGain()
    oscillator.type = "square"
    oscillator.frequency.setValueAtTime(880, start)
    gain.gain.setValueAtTime(0.0001, start)
    gain.gain.exponentialRampToValueAtTime(0.25, start + 0.02)
    gain.gain.exponentialRampToValueAtTime(0.0001, start + beepLength)
    oscillator.connect(gain).connect(ctx.destination)
    oscillator.start(start)
    oscillator.stop(start + beepLength)
  }
  const totalMs = count * (beepLength + gap) * 1000 + 80
  await new Promise((resolve) => setTimeout(resolve, totalMs))
  await ctx.close().catch(() => undefined)
}

export class VoiceEngine {
  private audio: HTMLAudioElement | null = null
  private objectUrl: string | null = null
  private request: AbortController | null = null
  private finishCurrent: (() => void) | null = null
  private token = 0
  private neuralFailures = 0

  stop() {
    this.token++
    this.request?.abort()
    this.request = null
    if (this.audio) {
      this.audio.pause()
      this.audio.src = ""
      this.audio = null
    }
    if (this.objectUrl) {
      URL.revokeObjectURL(this.objectUrl)
      this.objectUrl = null
    }
    if (typeof window !== "undefined" && "speechSynthesis" in window) {
      window.speechSynthesis.cancel()
    }
    this.finishCurrent?.()
    this.finishCurrent = null
  }

  async speak(text: string, lang: Lang): Promise<void> {
    this.stop()
    const token = this.token
    if (!text.trim()) return

    if (this.neuralFailures < 2) {
      const played = await this.playNeural(text, lang, token)
      if (played || token !== this.token) return
    }
    if (token !== this.token) return
    await this.speakWithBrowser(text, lang, token)
  }

  private async playNeural(text: string, lang: Lang, token: number): Promise<boolean> {
    const controller = new AbortController()
    this.request = controller
    const timeout = setTimeout(() => controller.abort(), 9000)
    try {
      const response = await fetch("/api/tts", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ text, lang }),
        signal: controller.signal,
      })
      if (!response.ok) throw new Error(`TTS ${response.status}`)
      const blob = await response.blob()
      if (token !== this.token) return true
      if (blob.size < 200) throw new Error("Empty TTS audio")

      this.objectUrl = URL.createObjectURL(blob)
      const audio = new Audio(this.objectUrl)
      this.audio = audio
      await new Promise<void>((resolve, reject) => {
        this.finishCurrent = resolve
        audio.onended = () => resolve()
        audio.onerror = () => reject(new Error("Audio playback failed"))
        audio.play().catch(reject)
      })
      this.neuralFailures = 0
      return true
    } catch {
      if (token !== this.token) return true
      this.neuralFailures++
      return false
    } finally {
      clearTimeout(timeout)
      if (this.request === controller) this.request = null
    }
  }

  private async speakWithBrowser(text: string, lang: Lang, token: number): Promise<void> {
    if (typeof window === "undefined" || !("speechSynthesis" in window)) return
    const voices = await loadBrowserVoices()
    if (token !== this.token) return

    const utterance = new SpeechSynthesisUtterance(text)
    utterance.lang = LOCALES[lang]
    utterance.rate = 0.9
    utterance.pitch = 1.12
    const voice = pickBrowserVoice(voices, lang)
    if (voice) utterance.voice = voice

    await new Promise<void>((resolve) => {
      this.finishCurrent = resolve
      utterance.onend = () => resolve()
      utterance.onerror = () => resolve()
      window.speechSynthesis.speak(utterance)
    })
  }
}

function loadBrowserVoices(): Promise<SpeechSynthesisVoice[]> {
  const synth = window.speechSynthesis
  const existing = synth.getVoices()
  if (existing.length > 0) return Promise.resolve(existing)
  return new Promise((resolve) => {
    const done = () => {
      synth.onvoiceschanged = null
      resolve(synth.getVoices())
    }
    synth.onvoiceschanged = done
    setTimeout(done, 1500)
  })
}

function pickBrowserVoice(voices: SpeechSynthesisVoice[], lang: Lang): SpeechSynthesisVoice | undefined {
  const locale = LOCALES[lang].toLowerCase()
  const languagePrefix = lang
  for (const preferred of BROWSER_VOICE_PREFERENCES[lang]) {
    const match = voices.find(
      (v) => v.name.includes(preferred) && v.lang.toLowerCase().startsWith(languagePrefix),
    )
    if (match) return match
  }
  return (
    voices.find((v) => v.lang.toLowerCase().replace("_", "-") === locale) ??
    voices.find((v) => v.lang.toLowerCase().startsWith(languagePrefix))
  )
}

interface RecognitionResultEvent {
  results: ArrayLike<{ isFinal: boolean; 0: { transcript: string } }>
}

interface Recognition {
  lang: string
  continuous: boolean
  interimResults: boolean
  maxAlternatives: number
  onresult: ((event: RecognitionResultEvent) => void) | null
  onerror: ((event: { error: string }) => void) | null
  onend: (() => void) | null
  start(): void
  stop(): void
  abort(): void
}

type RecognitionConstructor = new () => Recognition

function getRecognitionConstructor(): RecognitionConstructor | null {
  if (typeof window === "undefined") return null
  const w = window as unknown as {
    SpeechRecognition?: RecognitionConstructor
    webkitSpeechRecognition?: RecognitionConstructor
  }
  return w.SpeechRecognition ?? w.webkitSpeechRecognition ?? null
}

export function speechRecognitionSupported(): boolean {
  return getRecognitionConstructor() !== null
}

export class SpeechListener {
  private recognition: Recognition | null = null

  get active() {
    return this.recognition !== null
  }

  start(lang: Lang, onDone: (transcript: string, error?: string) => void) {
    this.abort()
    const Ctor = getRecognitionConstructor()
    if (!Ctor) {
      onDone("", "not-supported")
      return
    }
    const recognition = new Ctor()
    recognition.lang = LOCALES[lang]
    recognition.continuous = false
    recognition.interimResults = false
    recognition.maxAlternatives = 1
    let transcript = ""
    let error: string | undefined

    recognition.onresult = (event) => {
      transcript = Array.from(event.results)
        .map((result) => result[0].transcript)
        .join(" ")
        .trim()
    }
    recognition.onerror = (event) => {
      error = event.error
    }
    recognition.onend = () => {
      if (this.recognition === recognition) this.recognition = null
      onDone(transcript, transcript ? undefined : error)
    }
    this.recognition = recognition
    try {
      recognition.start()
    } catch {
      this.recognition = null
      onDone("", "start-failed")
    }
  }

  stop() {
    this.recognition?.stop()
  }

  abort() {
    const recognition = this.recognition
    this.recognition = null
    if (recognition) {
      recognition.onend = null
      recognition.abort()
    }
  }
}

export class AudioRecorder {
  private recorder: MediaRecorder | null = null
  private stream: MediaStream | null = null
  private chunks: Blob[] = []

  get active() {
    return this.recorder !== null
  }

  async start() {
    this.stream = await navigator.mediaDevices.getUserMedia({ audio: true })
    this.chunks = []
    this.recorder = new MediaRecorder(this.stream)
    this.recorder.ondataavailable = (event) => {
      if (event.data.size > 0) this.chunks.push(event.data)
    }
    this.recorder.start()
  }

  stop(): Promise<string | null> {
    const recorder = this.recorder
    if (!recorder) return Promise.resolve(null)
    return new Promise((resolve) => {
      recorder.onstop = async () => {
        this.stream?.getTracks().forEach((track) => track.stop())
        this.stream = null
        this.recorder = null
        try {
          const blob = new Blob(this.chunks, { type: recorder.mimeType })
          resolve(await blobToWav16kBase64(blob))
        } catch {
          resolve(null)
        }
      }
      recorder.stop()
    })
  }
}

async function blobToWav16kBase64(blob: Blob): Promise<string> {
  const decodeCtx = new AudioContext()
  const decoded = await decodeCtx.decodeAudioData(await blob.arrayBuffer())
  await decodeCtx.close()

  const sampleRate = 16000
  const offline = new OfflineAudioContext(1, Math.ceil(decoded.duration * sampleRate), sampleRate)
  const source = offline.createBufferSource()
  source.buffer = decoded
  source.connect(offline.destination)
  source.start()
  const samples = (await offline.startRendering()).getChannelData(0)

  const buffer = new ArrayBuffer(44 + samples.length * 2)
  const view = new DataView(buffer)
  const writeString = (offset: number, value: string) => {
    for (let i = 0; i < value.length; i++) view.setUint8(offset + i, value.charCodeAt(i))
  }
  writeString(0, "RIFF")
  view.setUint32(4, 36 + samples.length * 2, true)
  writeString(8, "WAVE")
  writeString(12, "fmt ")
  view.setUint32(16, 16, true)
  view.setUint16(20, 1, true)
  view.setUint16(22, 1, true)
  view.setUint32(24, sampleRate, true)
  view.setUint32(28, sampleRate * 2, true)
  view.setUint16(32, 2, true)
  view.setUint16(34, 16, true)
  writeString(36, "data")
  view.setUint32(40, samples.length * 2, true)
  for (let i = 0; i < samples.length; i++) {
    const s = Math.max(-1, Math.min(1, samples[i]))
    view.setInt16(44 + i * 2, s < 0 ? s * 0x8000 : s * 0x7fff, true)
  }

  const bytes = new Uint8Array(buffer)
  let binary = ""
  for (let i = 0; i < bytes.length; i += 0x8000) {
    binary += String.fromCharCode(...bytes.subarray(i, i + 0x8000))
  }
  return btoa(binary)
}

export async function transcribeWithWispr(audioBase64: string, lang: Lang): Promise<string | null> {
  try {
    const response = await fetch("/api/transcribe", {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ audioBase64, lang }),
    })
    const data = (await response.json()) as { ok: boolean; text?: string }
    return data.ok && data.text ? data.text : null
  } catch {
    return null
  }
}
