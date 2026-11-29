import { Loader2, MapPin, ScanEye, ScanText, Siren, type LucideIcon } from "lucide-react"
import { ACTIONS, type Action, type Lang } from "@/lib/oli/phrases"
import { cn } from "@/lib/utils"

const ICONS: Record<Action, LucideIcon> = {
  location: MapPin,
  obstacles: ScanEye,
  read: ScanText,
  sos: Siren,
}

interface ActionGridProps {
  lang: Lang
  busyAction: Action | null
  onAction: (action: Action) => void
}

export function ActionGrid({ lang, busyAction, onAction }: ActionGridProps) {
  return (
    <nav aria-label={lang === "ta" ? "முக்கிய செயல்கள்" : "Main actions"}>
      <ul className="grid grid-cols-2 gap-3">
        {ACTIONS.map((action) => {
          const Icon = ICONS[action.id]
          const busy = busyAction === action.id
          const isSos = action.id === "sos"
          return (
            <li key={action.id}>
              <button
                type="button"
                onClick={() => onAction(action.id)}
                aria-busy={busy}
                aria-keyshortcuts={action.key}
                className={cn(
                  "relative flex min-h-40 w-full flex-col items-start justify-between gap-3 rounded-2xl border-2 p-4 text-left transition-colors",
                  isSos
                    ? "border-danger bg-danger text-white hover:bg-danger/90"
                    : "border-border bg-card text-card-foreground hover:border-primary",
                )}
              >
                <span className="flex w-full items-start justify-between">
                  {busy ? (
                    <Loader2 aria-hidden="true" className={cn("size-10 animate-spin", !isSos && "text-primary")} />
                  ) : (
                    <Icon aria-hidden="true" className={cn("size-10", !isSos && "text-primary")} strokeWidth={2.25} />
                  )}
                  <kbd
                    aria-hidden="true"
                    className={cn(
                      "flex size-8 items-center justify-center rounded-lg border-2 font-mono text-base font-bold",
                      isSos ? "border-white/70" : "border-border text-muted-foreground",
                    )}
                  >
                    {action.key}
                  </kbd>
                </span>
                <span className="flex flex-col gap-1">
                  <span className="text-xl font-bold leading-tight sm:text-2xl">{action.label[lang]}</span>
                  <span className={cn("text-sm", isSos ? "text-white/90" : "text-muted-foreground")}>
                    {action.hint[lang]}
                  </span>
                </span>
              </button>
            </li>
          )
        })}
      </ul>
    </nav>
  )
}
