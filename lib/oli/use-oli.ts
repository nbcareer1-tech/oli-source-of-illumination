"use client"

import { useEffect, useRef, useState } from "react"
import { PHRASES, parseCommand, sosReady, type Action, type Lang } from "./phrases"
import {
  analyzeWithGemini,
  captureFrame,
  describeLocation,
  detectObstacles,
  getLocation,
  preloadOfflineVision,
  readTextOffline,
  sampleCenterColor,
  startCamera,
} from "./visionClient"
import {
  AudioRecorder,
  SpeechListener,
  VoiceEngine,
  playAlertBeeps,
  speechRecognitionSupported,
  transcribeWithWispr,
  vibrate,
} from "./voiceEngine"

export type Phase = "idle" | "listening" | "thinking" | "speaking"

export interface SosState {
  locating: boolean
  mapsUrl: string | null
  address: string | null
}

interface Options {
  geminiEnabled: boolean
  wisprEnabled: boolean
}

const WISPR_MAX_RECORDING_MS = 7000

export function useOli({ geminiEnabled, wisprEnabled }: Options) {
  const [started, setStarted] = useState(false)
  const [lang, setLangState] = useState<Lang>("en")
  const [phase, setPhase] = useState<Phase>("idle")
  const [message, setMessage] = useState("")
  const [heard, setHeard] = useState("")
  const [sos, setSos] = useState<SosState | null>(null)
  const [busyAction, setBusyAction] = useState<Action | null>(null)
  const [stream, setStream] = useState<MediaStream | null>(null)
  const [cameraError, setCameraError] = useState(false)
  const [walkingGuard, setWalkingGuard] = useState(false)

  const videoRef = useRef<HTMLVideoElement>(null)
  const langRef = useRef<Lang>("en")
  const voiceRef = useRef<VoiceEngine | null>(null)
  const listenerRef = useRef<SpeechListener | null>(null)
  const recorderRef = useRef<AudioRecorder | null>(null)
  const useWisprRef = useRef(wisprEnabled)
  const listeningRef = useRef(false)
  const recordTimerRef = useRef<ReturnType<typeof setTimeout> | null>(null)
  const sayTokenRef = useRef(0)
  const actionTokenRef = useRef(0)
  const lastMessageRef = useRef("")
  const guardScanRunningRef = useRef(false)
  const guardEpochRef = useRef(0)

  const voice = () => (voiceRef.current ??= new VoiceEngine())
  const listener = () => (listenerRef.current ??= new SpeechListener())
  const recorder = () => (recorderRef.current ??= new AudioRecorder())

  useEffect(() => {
    if (videoRef.current && stream) videoRef.current.srcObject = stream
  }, [stream, started])

  useEffect(() => {
    return () => {
      stream?.getTracks().forEach((track) => track.stop())
    }
  }, [stream])

  useEffect(() => {
    return () => {
      voiceRef.current?.stop()
      listenerRef.current?.abort()
    }
  }, [])

  function setLang(next: Lang) {
    langRef.current = next
    setLangState(next)
    document.documentElement.lang = next
  }

  function announce(text: string) {
    setMessage(text)
    void voice().speak(text, langRef.current)
  }

  async function say(text: string, speakLang: Lang = langRef.current) {
    const token = ++sayTokenRef.current
    setMessage(text)
    lastMessageRef.current = text
    setPhase("speaking")
    await voice().speak(text, speakLang)
    if (token === sayTokenRef.current) setPhase((current) => (current === "speaking" ? "idle" : current))
  }

  function cancelListening() {
    listeningRef.current = false
    if (recordTimerRef.current) clearTimeout(recordTimerRef.current)
    listenerRef.current?.abort()
    if (recorderRef.current?.active) void recorderRef.current.stop()
  }

  function stopAll() {
    cancelListening()
    guardEpochRef.current++
    setWalkingGuard(false)
    actionTokenRef.current++
    sayTokenRef.current++
    voice().stop()
    setBusyAction(null)
    setPhase("idle")
  }

  function toggleWalkingGuard(enabled: boolean) {
    guardEpochRef.current++
    setWalkingGuard(enabled)
    if (enabled) {
      void say(langRef.current === "ta" ? "நடைப் பாதுகாப்பு தொடங்கியது. பாதையை கவனிக்கிறேன்." : "Walking Guard is active. I'll watch the path with you.")
    } else {
      void say(langRef.current === "ta" ? "நடைப் பாதுகாப்பு நிறுத்தப்பட்டது." : "Walking Guard stopped.")
    }
  }

  async function runColorScan() {
    guardEpochRef.current++
    const current = langRef.current
    const frame = videoRef.current ? captureFrame(videoRef.current) : null
    if (!frame) {
      await say(PHRASES.cameraUnavailable[current], current)
      return
    }
    setPhase("thinking")
    const result = (geminiEnabled ? await analyzeWithGemini(frame, "color", current) : null) ?? sampleCenterColor(frame, current)
    await say(result, current)
  }

  async function scanWalkingGuard() {
    if (!walkingGuard || busyAction || phase !== "idle" || guardScanRunningRef.current) return
    const frame = videoRef.current ? captureFrame(videoRef.current) : null
    if (!frame) return
    const current = langRef.current
    const epoch = guardEpochRef.current
    guardScanRunningRef.current = true
    try {
      const online = geminiEnabled ? await analyzeWithGemini(frame, "guard", current) : null
      const result = online ?? (await detectObstacles(frame, current))
      const brief = result.length > 150 ? `${result.slice(0, 147).trimEnd()}…` : result
      if (epoch === guardEpochRef.current) await say(brief, current)
    } catch {
      if (epoch === guardEpochRef.current) {
        await say(current === "ta" ? "பாதையை தெளிவாகப் பார்க்க முடியவில்லை. கவனமாகச் செல்லுங்கள்." : "I can't clearly see the path. Please move carefully.", current)
      }
    } finally {
      guardScanRunningRef.current = false
    }
  }

  function repeat() {
    guardEpochRef.current++
    vibrate()
    if (lastMessageRef.current) void say(lastMessageRef.current)
  }

  async function runAction(action: Action) {
    guardEpochRef.current++
    vibrate()
    cancelListening()
    voice().stop()
    const token = ++actionTokenRef.current
    const current = langRef.current
    const isCurrent = () => token === actionTokenRef.current
    setBusyAction(action)
    setPhase("thinking")

    try {
      if (action === "sos") {
        await runSos(current, isCurrent)
        return
      }

      let result: string
      if (action === "location") {
        announce(PHRASES.locating[current])
        try {
          result = describeLocation(await getLocation(current), current)
        } catch {
          result = PHRASES.locationDenied[current]
        }
      } else {
        const frame = videoRef.current ? captureFrame(videoRef.current) : null
        if (!frame) {
          result = PHRASES.cameraUnavailable[current]
        } else {
          announce(action === "obstacles" ? PHRASES.looking[current] : PHRASES.reading[current])
          const online = geminiEnabled ? await analyzeWithGemini(frame, action, current) : null
          if (online) {
            result =
              action === "read" && online !== PHRASES.blurry[current]
                ? `${PHRASES.readPrefix[current]}${online}`
                : online
          } else {
            result =
              action === "obstacles" ? await detectObstacles(frame, current) : await readTextOffline(frame, current)
          }
        }
      }
      if (isCurrent()) await say(result, current)
    } catch (error) {
      console.error("[oli] Action failed:", error)
      if (isCurrent()) await say(PHRASES.visionFailed[current], current)
    } finally {
      if (isCurrent()) setBusyAction(null)
    }
  }

  async function runSos(current: Lang, isCurrent: () => boolean) {
    setSos({ locating: true, mapsUrl: null, address: null })
    await playAlertBeeps(3)
    if (!isCurrent()) return
    announce(PHRASES.sosStart[current])
    try {
      const info = await getLocation(current)
      const place = info.address ?? `${info.latitude.toFixed(5)}, ${info.longitude.toFixed(5)}`
      setSos({ locating: false, mapsUrl: info.mapsUrl, address: place })
      if (isCurrent()) await say(sosReady(place, current), current)
    } catch {
      setSos({ locating: false, mapsUrl: null, address: null })
      if (isCurrent()) await say(PHRASES.sosNoLocation[current], current)
    }
  }

  function handleTranscript(transcript: string) {
    setHeard(transcript)
    const command = parseCommand(transcript)
    switch (command) {
      case "lang-ta":
        setLang("ta")
        void say(PHRASES.switchedTa.ta, "ta")
        break
      case "lang-en":
        setLang("en")
        void say(PHRASES.switchedEn.en, "en")
        break
      case "repeat":
        repeat()
        break
      case "guard-start":
        toggleWalkingGuard(true)
        break
      case "guard-stop":
        toggleWalkingGuard(false)
        break
      case "color":
        void runColorScan()
        break
      case "stop":
        stopAll()
        break
      case "unknown":
        void say(PHRASES.notHeard[langRef.current])
        break
      default:
        void runAction(command)
    }
  }

  async function startListening() {
    if (listeningRef.current) return
    guardEpochRef.current++
    vibrate()
    voice().stop()
    sayTokenRef.current++
    setHeard("")

    if (useWisprRef.current) {
      try {
        await recorder().start()
        listeningRef.current = true
        setPhase("listening")
        recordTimerRef.current = setTimeout(() => void stopListening(), WISPR_MAX_RECORDING_MS)
        return
      } catch {
        useWisprRef.current = false
      }
    }

    if (!speechRecognitionSupported()) {
      void say(PHRASES.noMicSupport[langRef.current])
      return
    }

    listeningRef.current = true
    setPhase("listening")
    listener().start(langRef.current, (transcript, error) => {
      listeningRef.current = false
      setPhase((current) => (current === "listening" ? "idle" : current))
      if (transcript) handleTranscript(transcript)
      else if (error === "not-allowed" || error === "service-not-allowed") void say(PHRASES.micDenied[langRef.current])
      else if (error !== "aborted") void say(PHRASES.notHeard[langRef.current])
    })
  }

  async function stopListening() {
    if (!listeningRef.current) return
    if (recorderRef.current?.active) {
      listeningRef.current = false
      if (recordTimerRef.current) clearTimeout(recordTimerRef.current)
      setPhase("thinking")
      const audio = await recorderRef.current.stop()
      const transcript = audio ? await transcribeWithWispr(audio, langRef.current) : null
      if (transcript) {
        setPhase("idle")
        handleTranscript(transcript)
      } else {
        useWisprRef.current = false
        void say(PHRASES.notHeard[langRef.current])
      }
      return
    }
    listener().stop()
  }

  function toggleListening() {
    if (listeningRef.current) void stopListening()
    else void startListening()
  }

  function toggleLanguage(next: Lang) {
    vibrate()
    if (next === langRef.current) return
    setLang(next)
    void say(next === "ta" ? PHRASES.switchedTa.ta : PHRASES.switchedEn.en, next)
  }

  async function start() {
    vibrate()
    setStarted(true)
    const camera = startCamera()
      .then((mediaStream) => {
        setStream(mediaStream)
        setCameraError(false)
      })
      .catch(() => setCameraError(true))
    const microphone = navigator.mediaDevices
      ?.getUserMedia({ audio: true })
      .then((mic) => mic.getTracks().forEach((track) => track.stop()))
      .catch(() => undefined)
    navigator.geolocation?.getCurrentPosition(
      () => undefined,
      () => undefined,
      { timeout: 10000 },
    )
    await Promise.allSettled([camera, microphone])
    if (!geminiEnabled) preloadOfflineVision()
    await say(PHRASES.greeting[langRef.current])
  }

  const handlersRef = useRef({ startListening, stopListening, toggleListening, runAction, stopAll, scanWalkingGuard })
  handlersRef.current = { startListening, stopListening, toggleListening, runAction, stopAll, scanWalkingGuard }

  useEffect(() => {
    if (!started || !walkingGuard) return
    const timer = window.setInterval(() => void handlersRef.current.scanWalkingGuard(), 4500)
    return () => window.clearInterval(timer)
  }, [started, walkingGuard])

  useEffect(() => {
    if (!started) return
    const actionKeys: Record<string, Action> = { "1": "location", "2": "obstacles", "3": "read", "4": "sos" }

    const onKeyDown = (event: KeyboardEvent) => {
      if (event.metaKey || event.ctrlKey || event.altKey) return
      const handlers = handlersRef.current
      if (event.code === "Space") {
        event.preventDefault()
        if (!event.repeat) void handlers.startListening()
      } else if (event.key === "m" || event.key === "M") {
        if (!event.repeat) handlers.toggleListening()
      } else if (actionKeys[event.key]) {
        event.preventDefault()
        void handlers.runAction(actionKeys[event.key])
      } else if (event.key === "Escape") {
        handlers.stopAll()
      }
    }
    const onKeyUp = (event: KeyboardEvent) => {
      if (event.code === "Space") {
        event.preventDefault()
        void handlersRef.current.stopListening()
      }
    }
    window.addEventListener("keydown", onKeyDown)
    window.addEventListener("keyup", onKeyUp)
    return () => {
      window.removeEventListener("keydown", onKeyDown)
      window.removeEventListener("keyup", onKeyUp)
    }
  }, [started])

  return {
    started,
    lang,
    phase,
    message,
    heard,
    sos,
    busyAction,
    walkingGuard,
    cameraReady: !!stream && !cameraError,
    videoRef,
    start,
    runAction,
    toggleListening,
    toggleLanguage,
    repeat,
    stopAll,
    closeSos: () => setSos(null),
  }
}
