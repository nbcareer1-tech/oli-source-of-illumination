import type { RefObject } from "react"
import { CameraOff } from "lucide-react"
import { UI, type Lang } from "@/lib/oli/phrases"

interface CameraViewProps {
  lang: Lang
  ready: boolean
  videoRef: RefObject<HTMLVideoElement | null>
}

export function CameraView({ lang, ready, videoRef }: CameraViewProps) {
  return (
    <section aria-labelledby="camera-title" className="flex flex-col gap-2">
      <h2 id="camera-title" className="text-sm font-bold tracking-[0.2em] text-muted-foreground">
        {UI.cameraLabel[lang].toUpperCase()}
      </h2>
      <div className="relative aspect-video overflow-hidden rounded-2xl border-2 border-border bg-card">
        <video
          ref={videoRef}
          autoPlay
          playsInline
          muted
          aria-label={UI.cameraLabel[lang]}
          className="size-full object-cover"
        />
        {!ready && (
          <div className="absolute inset-0 flex flex-col items-center justify-center gap-2 text-muted-foreground">
            <CameraOff aria-hidden="true" className="size-8" />
            <p>{UI.cameraOff[lang]}</p>
          </div>
        )}
      </div>
    </section>
  )
}
