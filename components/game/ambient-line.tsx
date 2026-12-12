'use client'

/** A quiet one-liner after a Heart act. No number, no reward shown. */
export function AmbientLine({ line }: { line: string | null }) {
  if (!line) return null
  return (
    <p
      role="status"
      className="pointer-events-none fixed inset-x-0 bottom-24 z-40 mx-auto w-fit rounded-full border border-white/[0.08] bg-[#0B0A09]/90 px-4 py-2 text-xs italic text-white/60 animate-fade-up"
    >
      {line}
    </p>
  )
}
