'use client'

import { cn } from '@/lib/utils'

export type Tab = 'quests' | 'hero' | 'camp' | 'chronicle'

interface TabNavProps {
  active: Tab
  onChange: (tab: Tab) => void
}

function Icon({ active, d }: { active: boolean; d: string }) {
  return (
    <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth={active ? 1.75 : 1.5} strokeLinecap="round" strokeLinejoin="round" className="w-[22px] h-[22px]" aria-hidden="true">
      <path d={d} />
    </svg>
  )
}

// Quests: a check in a circle. Hero: a crest. Camp: a tent. Chronicle: a chart.
const ICONS: Record<Tab, string> = {
  quests: 'M9 12.75L11.25 15 15 9.75M21 12a9 9 0 11-18 0 9 9 0 0118 0z',
  hero: 'M12 3l7 3v5c0 4.5-3 8-7 10-4-2-7-5.5-7-10V6l7-3zM9.5 11.5L12 9l2.5 2.5M12 9v7',
  camp: 'M3 20h18M5 20L12 5l7 15M12 5v15M9.5 20l2.5-5 2.5 5',
  chronicle: 'M7.5 14.25v2.25m3-4.5v4.5m3-6.75v6.75m3-9v9M6 20.25h12A2.25 2.25 0 0020.25 18V6A2.25 2.25 0 0018 3.75H6A2.25 2.25 0 003.75 6v12A2.25 2.25 0 006 20.25z',
}

const TABS: { value: Tab; label: string }[] = [
  { value: 'quests', label: 'Quests' },
  { value: 'hero', label: 'Hero' },
  { value: 'camp', label: 'Camp' },
  { value: 'chronicle', label: 'Chronicle' },
]

export function TabNav({ active, onChange }: TabNavProps) {
  return (
    <nav
      className="fixed inset-x-0 bottom-0 z-50 px-4"
      style={{ paddingBottom: 'max(0.75rem, env(safe-area-inset-bottom))' }}
    >
      <div
        className="mx-auto flex max-w-[400px] gap-1 rounded-[1.75rem] border border-white/[0.08] p-1.5 shadow-[0_12px_40px_rgba(0,0,0,0.7)]"
        style={{ backgroundColor: 'rgba(24,24,24,0.92)', backdropFilter: 'blur(16px)' }}
      >
        {TABS.map((tab) => {
          const isActive = active === tab.value
          return (
            <button
              key={tab.value}
              aria-current={isActive ? 'page' : undefined}
              onClick={() => onChange(tab.value)}
              className={cn(
                'flex flex-1 flex-col items-center justify-center gap-1 rounded-[1.35rem] py-2 min-h-[52px]',
                'transition-all duration-200',
                isActive ? 'bg-[#C8A96E]/[0.16] text-[#E3CB92]' : 'text-white/35 hover:text-white/60'
              )}
            >
              <Icon active={isActive} d={ICONS[tab.value]} />
              <span className={cn('text-[9px] uppercase tracking-widest', isActive ? 'font-semibold' : 'font-medium')}>
                {tab.label}
              </span>
            </button>
          )
        })}
      </div>
    </nav>
  )
}
