import { Sparkles, WifiOff } from "lucide-react"
import { UI, type Lang } from "@/lib/oli/phrases"
import { cn } from "@/lib/utils"

interface AppHeaderProps {
  lang: Lang
  geminiEnabled: boolean
  onLanguageChange: (lang: Lang) => void
}

export function AppHeader({ lang, geminiEnabled, onLanguageChange }: AppHeaderProps) {
  return (
    <header className="border-b border-border bg-background/95">
      <div className="mx-auto flex max-w-xl flex-wrap items-center justify-between gap-3 px-4 py-3">
        <div className="flex items-center gap-3">
          <span aria-hidden="true" className="size-9 rounded-full bg-primary shadow-[0_0_24px_4px] shadow-primary/40" />
          <div className="leading-tight">
            <p className="text-xl font-bold">
              Oli <span className="text-primary">ஒளி</span>
            </p>
            <p className="text-sm text-muted-foreground">{UI.tagline[lang]}</p>
          </div>
        </div>

        <div className="flex flex-wrap items-center gap-2">
          <span
            className={cn(
              "inline-flex items-center gap-1.5 rounded-full border-2 px-3 py-1 text-xs font-semibold",
              geminiEnabled
                ? "border-primary bg-primary text-primary-foreground"
                : "border-primary text-primary",
            )}
          >
            {geminiEnabled ? (
              <Sparkles aria-hidden="true" className="size-3.5" />
            ) : (
              <WifiOff aria-hidden="true" className="size-3.5" />
            )}
            {geminiEnabled ? UI.gemini.en : UI.zeroKey.en}
          </span>

          <div role="group" aria-label="Language / மொழி" className="flex rounded-full border-2 border-border p-0.5">
            {(["en", "ta"] as const).map((option) => (
              <button
                key={option}
                type="button"
                aria-pressed={lang === option}
                onClick={() => onLanguageChange(option)}
                className={cn(
                  "min-h-10 rounded-full px-3 text-sm font-semibold transition-colors",
                  lang === option ? "bg-primary text-primary-foreground" : "text-foreground hover:text-primary",
                )}
              >
                {option === "en" ? "English" : "தமிழ்"}
              </button>
            ))}
          </div>
        </div>
      </div>
    </header>
  )
}
