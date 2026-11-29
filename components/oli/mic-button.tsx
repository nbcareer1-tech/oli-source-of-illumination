import { Loader2, Mic, MicOff } from "lucide-react"
import { UI, type Lang } from "@/lib/oli/phrases"
import type { Phase } from "@/lib/oli/use-oli"
import { cn } from "@/lib/utils"

interface MicButtonProps {
  lang: Lang
  phase: Phase
  onToggle: () => void
}

export function MicButton({ lang, phase, onToggle }: MicButtonProps) {
  const listening = phase === "listening"
  const status =
    phase === "listening"
      ? UI.listening[lang]
      : phase === "thinking"
        ? UI.thinking[lang]
        : phase === "speaking"
          ? UI.speaking[lang]
          : UI.holdSpace[lang]

  return (
    <div className="flex flex-col items-center gap-4 pt-6">
      <div className="relative">
        {listening && (
          <span aria-hidden="true" className="absolute inset-0 animate-ping rounded-full bg-primary/40" />
        )}
        <button
          type="button"
          onClick={onToggle}
          aria-pressed={listening}
          aria-label={listening ? `${UI.listening[lang]} — tap to stop` : `${UI.tapToSpeak[lang]}, ${UI.holdSpace[lang]}`}
          className={cn(
            "relative flex size-52 flex-col items-center justify-center gap-2 rounded-full bg-primary text-primary-foreground transition-transform active:scale-95 sm:size-60",
            "shadow-[0_0_70px_10px] shadow-primary/35",
            listening && "ring-8 ring-ring/70",
          )}
        >
          {phase === "thinking" ? (
            <Loader2 aria-hidden="true" className="size-20 animate-spin" strokeWidth={2.5} />
          ) : listening ? (
            <MicOff aria-hidden="true" className="size-20" strokeWidth={2.5} />
          ) : (
            <Mic aria-hidden="true" className="size-20" strokeWidth={2.5} />
          )}
          <span className="px-6 text-center text-xl font-bold leading-tight">
            {listening ? UI.listening[lang] : UI.tapToSpeak[lang]}
          </span>
        </button>
      </div>
      <p role="status" className="min-h-7 text-center text-lg font-medium text-muted-foreground">
        {status}
      </p>
    </div>
  )
}
