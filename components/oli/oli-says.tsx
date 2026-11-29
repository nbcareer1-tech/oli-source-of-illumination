import { Repeat, VolumeX } from "lucide-react"
import { UI, type Lang } from "@/lib/oli/phrases"

interface OliSaysProps {
  lang: Lang
  message: string
  heard: string
  onRepeat: () => void
  onStop: () => void
}

export function OliSays({ lang, message, heard, onRepeat, onStop }: OliSaysProps) {
  return (
    <section aria-labelledby="oli-says-title" className="flex flex-col gap-4 rounded-2xl border-2 border-primary/60 bg-card p-5">
      <h2 id="oli-says-title" className="text-sm font-bold tracking-[0.2em] text-primary">
        {UI.oliSays[lang]}
      </h2>
      <p aria-live="polite" className="min-h-16 text-pretty text-2xl font-medium leading-relaxed">
        {message || "…"}
      </p>
      {heard && (
        <p className="text-base text-muted-foreground">
          <span className="font-semibold">{UI.youSaid[lang]}:</span> {`"${heard}"`}
        </p>
      )}
      <div className="grid grid-cols-2 gap-3">
        <button
          type="button"
          onClick={onRepeat}
          disabled={!message}
          className="flex min-h-14 items-center justify-center gap-2 rounded-xl bg-secondary text-lg font-semibold text-secondary-foreground transition-colors hover:bg-secondary/80 disabled:opacity-50"
        >
          <Repeat aria-hidden="true" className="size-5" />
          {UI.repeat[lang]}
        </button>
        <button
          type="button"
          onClick={onStop}
          aria-keyshortcuts="Escape"
          className="flex min-h-14 items-center justify-center gap-2 rounded-xl border-2 border-border text-lg font-semibold transition-colors hover:border-primary"
        >
          <VolumeX aria-hidden="true" className="size-5" />
          {UI.stopVoice[lang]}
        </button>
      </div>
    </section>
  )
}
