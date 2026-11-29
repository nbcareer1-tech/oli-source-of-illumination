"use client"

import { useEffect, useRef } from "react"
import { Loader2, MessageCircle, Phone, X } from "lucide-react"
import { UI, type Lang } from "@/lib/oli/phrases"
import type { SosState } from "@/lib/oli/use-oli"

interface SosPanelProps {
  lang: Lang
  sos: SosState
  onClose: () => void
}

export function SosPanel({ lang, sos, onClose }: SosPanelProps) {
  const callRef = useRef<HTMLAnchorElement>(null)

  useEffect(() => {
    callRef.current?.focus()
  }, [])

  const whatsappText = sos.mapsUrl
    ? `EMERGENCY SOS! My live location: ${sos.mapsUrl}`
    : "EMERGENCY SOS! I need help right now."
  const whatsappUrl = `https://wa.me/?text=${encodeURIComponent(whatsappText)}`

  return (
    <section
      aria-labelledby="sos-title"
      className="flex flex-col gap-4 rounded-2xl border-4 border-danger bg-danger/15 p-5"
    >
      <div className="flex items-center justify-between gap-3">
        <h2 id="sos-title" className="text-2xl font-bold">
          {UI.sosTitle[lang]}
        </h2>
        <button
          type="button"
          onClick={onClose}
          aria-label={UI.close[lang]}
          className="flex size-11 items-center justify-center rounded-full border-2 border-border hover:border-primary"
        >
          <X aria-hidden="true" className="size-5" />
        </button>
      </div>

      <p className="flex items-center gap-2 text-lg" aria-live="polite">
        {sos.locating ? (
          <>
            <Loader2 aria-hidden="true" className="size-5 animate-spin" />
            {lang === "ta" ? "இருப்பிடத்தைப் பெறுகிறேன்…" : "Getting your location…"}
          </>
        ) : sos.address ? (
          sos.address
        ) : lang === "ta" ? (
          "இருப்பிடம் கிடைக்கவில்லை"
        ) : (
          "Location unavailable"
        )}
      </p>

      <div className="grid gap-3 sm:grid-cols-2">
        <a
          href={whatsappUrl}
          target="_blank"
          rel="noopener noreferrer"
          className="flex min-h-20 items-center justify-center gap-3 rounded-xl bg-safe px-4 text-xl font-bold text-white"
        >
          <MessageCircle aria-hidden="true" className="size-7" />
          {UI.whatsapp[lang]}
        </a>
        <a
          ref={callRef}
          href="tel:112"
          className="flex min-h-20 items-center justify-center gap-3 rounded-xl bg-danger px-4 text-xl font-bold text-white"
        >
          <Phone aria-hidden="true" className="size-7" />
          {UI.call112[lang]}
        </a>
      </div>
    </section>
  )
}
