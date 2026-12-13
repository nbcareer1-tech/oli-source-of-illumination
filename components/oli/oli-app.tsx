"use client"

import { UI } from "@/lib/oli/phrases"
import { useOli } from "@/lib/oli/use-oli"
import { ActionGrid } from "./action-grid"
import { AppHeader } from "./app-header"
import { CameraView } from "./camera-view"
import { MicButton } from "./mic-button"
import { OliSays } from "./oli-says"
import { SosPanel } from "./sos-panel"
import { StartScreen } from "./start-screen"

interface OliAppProps {
  geminiEnabled: boolean
  wisprEnabled: boolean
}

export function OliApp({ geminiEnabled, wisprEnabled }: OliAppProps) {
  const oli = useOli({ geminiEnabled, wisprEnabled })

  return (
    <div className="flex min-h-dvh flex-col">
      <AppHeader lang={oli.lang} geminiEnabled={geminiEnabled} onLanguageChange={oli.toggleLanguage} />
      <main className="mx-auto flex w-full max-w-xl flex-1 flex-col gap-6 px-4 pb-10">
        {!oli.started ? (
          <StartScreen onStart={oli.start} />
        ) : (
          <>
            <h1 className="sr-only">Oli — {UI.tagline[oli.lang]}</h1>
            <MicButton lang={oli.lang} phase={oli.phase} onToggle={oli.toggleListening} />
            {oli.walkingGuard && (
              <p role="status" aria-live="polite" className="mx-auto rounded-full border border-safe/40 bg-safe/10 px-4 py-2 text-sm font-semibold text-safe">
                {oli.lang === "ta" ? "நடைப் பாதுகாப்பு இயக்கத்தில்" : "Walking Guard Active"}
              </p>
            )}
            {oli.sos && <SosPanel lang={oli.lang} sos={oli.sos} onClose={oli.closeSos} />}
            <ActionGrid lang={oli.lang} busyAction={oli.busyAction} onAction={oli.runAction} />
            <OliSays
              lang={oli.lang}
              message={oli.message}
              heard={oli.heard}
              onRepeat={oli.repeat}
              onStop={oli.stopAll}
            />
            <CameraView lang={oli.lang} ready={oli.cameraReady} videoRef={oli.videoRef} />
            <p className="text-center text-sm text-muted-foreground">{UI.shortcuts[oli.lang]}</p>
          </>
        )}
      </main>
    </div>
  )
}
