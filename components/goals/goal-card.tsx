'use client'

import { useRef, useEffect } from 'react'
import { cn } from '@/lib/utils'

interface GoalCardProps {
  id: string
  category: string
  headline: string
  subline: string
  imageUrl: string
  index: number
  expanded: boolean
  note: string
  onToggle: () => void
  onNoteChange: (text: string) => void
  onNoteSave: () => void
}

export function GoalCard({ category, headline, subline, imageUrl, index, expanded, note, onToggle, onNoteChange, onNoteSave }: GoalCardProps) {
  const textareaRef = useRef<HTMLTextAreaElement>(null)

  useEffect(() => {
    if (expanded && textareaRef.current) {
      setTimeout(() => textareaRef.current?.focus(), 320)
    }
  }, [expanded])

  return (
    <div className="animate-fade-up" style={{ animationDelay: `${index * 100}ms` }}>
      <button
        onClick={onToggle}
        className="relative w-full overflow-hidden rounded-[24px] bg-[#1B1815] text-left shadow-[0_0_0_1px_rgba(255,107,26,0.18),0_18px_40px_-20px_rgba(0,0,0,0.8)] focus:outline-none focus-visible:shadow-[0_0_0_2px_#FF6B1A]"
        style={{ aspectRatio: '4/5' }}
      >
        <img src={imageUrl} alt={headline} className="absolute inset-0 w-full h-full object-cover" loading={index === 0 ? 'eager' : 'lazy'} />
        <div className="absolute inset-0 bg-gradient-to-t from-[#0B0A09] via-[#0B0A09]/25 to-[#0B0A09]/40" />
        <div className="pointer-events-none absolute inset-3 rounded-[18px] border border-[#F3EAD8]/15" />
        <div className="absolute inset-0 flex flex-col justify-between p-6 pb-8">
          <span className="rpg-label !text-[#F3EAD8]/70">{category}</span>
          <div>
            <h3 className="mb-2.5 font-display text-[2rem] font-semibold leading-none tracking-tight text-[#F3EAD8]">
              {headline}
            </h3>
            <p className="text-[14px] font-medium leading-snug text-[#F3EAD8]/70">{subline}</p>
            <div className="flex justify-end mt-6">
              <div className={cn('w-8 h-8 rounded-full border border-[#FF6B1A]/40 bg-[#0B0A09]/40 flex items-center justify-center transition-transform duration-300', expanded && 'rotate-90')}>
                <span className="text-[#F3EAD8] text-base leading-none" style={{ marginTop: 1 }}>›</span>
              </div>
            </div>
          </div>
        </div>
      </button>

      <div className={cn('overflow-hidden transition-all duration-300 ease-in-out', expanded ? 'max-h-64 opacity-100 mt-2' : 'max-h-0 opacity-0 mt-0')}>
        <div className="rpg-tile p-4">
          <p className="rpg-label mb-3">Notes</p>
          <textarea
            ref={textareaRef}
            value={note}
            onChange={(e) => onNoteChange(e.target.value)}
            onBlur={onNoteSave}
            placeholder="Add thoughts, progress, or reflections for this goal..."
            rows={4}
            className="w-full bg-transparent text-[15px] text-[#F3EAD8]/80 placeholder:text-white/25 resize-none outline-none leading-relaxed"
          />
          {note.length > 0 && (
            <p className="text-[10px] text-white/20 mt-2 text-right">Saves automatically</p>
          )}
        </div>
      </div>
    </div>
  )
}