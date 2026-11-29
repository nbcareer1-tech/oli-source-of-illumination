import { Power } from "lucide-react"
import { UI } from "@/lib/oli/phrases"

export function StartScreen({ onStart }: { onStart: () => void }) {
  return (
    <section aria-labelledby="start-title" className="flex flex-1 flex-col items-center justify-center gap-8 py-10 text-center">
      <div className="flex flex-col gap-2">
        <h1 id="start-title" className="text-balance text-4xl font-bold sm:text-5xl">
          Oli <span className="text-primary">ஒளி</span>
        </h1>
        <p className="text-lg text-muted-foreground">
          {UI.tagline.en} · {UI.tagline.ta}
        </p>
      </div>

      <button
        type="button"
        autoFocus
        onClick={onStart}
        className="flex w-full flex-col items-center gap-3 rounded-3xl bg-primary px-6 py-10 text-primary-foreground shadow-[0_0_60px_8px] shadow-primary/30 transition-transform active:scale-[0.98]"
      >
        <Power aria-hidden="true" className="size-14" strokeWidth={2.5} />
        <span className="text-3xl font-bold">{UI.start.en}</span>
        <span className="text-2xl font-bold">{UI.start.ta}</span>
      </button>

      <div className="flex flex-col gap-2 text-pretty text-base text-muted-foreground">
        <p>{UI.startHint.en}</p>
        <p>{UI.startHint.ta}</p>
      </div>
    </section>
  )
}
