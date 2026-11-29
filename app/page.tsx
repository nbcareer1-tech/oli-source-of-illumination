import { OliApp } from "@/components/oli/oli-app"

export const dynamic = "force-dynamic"

export default function Page() {
  return (
    <OliApp
      geminiEnabled={Boolean(process.env.GEMINI_API_KEY?.trim())}
      wisprEnabled={Boolean(process.env.WISPR_API_KEY?.trim())}
    />
  )
}
