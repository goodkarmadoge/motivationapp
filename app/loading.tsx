import { MotivationLogoMark } from '@/components/ui/motivation-logo'

export default function Loading() {
  return (
    <div className="flex min-h-screen items-center justify-center bg-ink">
      <div className="flex flex-col items-center gap-6">
        <MotivationLogoMark size={84} className="motion-safe:animate-pulse" />
        <p className="journal-label">Breaking camp…</p>
      </div>
    </div>
  )
}
