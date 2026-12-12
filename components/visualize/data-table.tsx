'use client'

import { useState, useTransition } from 'react'
import { cn } from '@/lib/utils'
import { upsertDailyLog } from '@/app/dashboard/actions'
import { CORE_PILLARS, ALL_HABITS } from '@/lib/habits'
import { HabitIcon } from '@/components/ui/habit-icons'
import type { DailyLog } from '@/types/habit'

interface DataTableProps {
  logs: DailyLog[]
  onLogsChange: (logs: DailyLog[]) => void
}

type SortKey = 'log_date' | 'daily_score'
type SortDir = 'asc' | 'desc'

const PILLAR_ABBR: Record<string, string> = { happy: 'Hap', healthy: 'Hlth', wealthy: 'Grow', grounded: 'Grnd', motivated: 'Mot' }

const MONTHS = ['Jan', 'Feb', 'Mar', 'Apr', 'May', 'Jun', 'Jul', 'Aug', 'Sep', 'Oct', 'Nov', 'Dec']

/** "2026-12-12" → "12 Dec"; the year only when it isn't this year. */
function shortDate(iso: string): string {
  const [y, m, d] = iso.split('-')
  const base = `${Number(d)} ${MONTHS[Number(m) - 1]}`
  return y === String(new Date().getFullYear()) ? base : `${base} ’${y.slice(2)}`
}

function SortIcon({ active, dir }: { active: boolean; dir: SortDir }) {
  if (!active) return <span className="text-white/25 ml-1">↕</span>
  return <span className="ml-1 text-white/70">{dir === 'asc' ? '↑' : '↓'}</span>
}

export function DataTable({ logs, onLogsChange }: DataTableProps) {
  const [sortKey, setSortKey] = useState<SortKey>('log_date')
  const [sortDir, setSortDir] = useState<SortDir>('desc')
  const [filterFrom, setFilterFrom] = useState('')
  const [filterTo, setFilterTo] = useState('')
  const [editCell, setEditCell] = useState<{ date: string; field: string } | null>(null)
  const [editVal, setEditVal] = useState<string>('')
  const [, startTransition] = useTransition()

  function toggleSort(key: SortKey) {
    if (sortKey === key) setSortDir((d) => (d === 'asc' ? 'desc' : 'asc'))
    else { setSortKey(key); setSortDir('desc') }
  }

  const filtered = logs
    .filter((l) => (!filterFrom || l.log_date >= filterFrom) && (!filterTo || l.log_date <= filterTo))
    .sort((a, b) => {
      const mul = sortDir === 'asc' ? 1 : -1
      return a[sortKey] < b[sortKey] ? -mul : mul
    })

  function startEdit(date: string, field: string, current: unknown) {
    setEditCell({ date, field })
    setEditVal(current != null ? String(current) : '')
  }

  function commitEdit(log: DailyLog) {
    if (!editCell) return
    const field = editCell.field as keyof DailyLog
    let val: unknown = editVal
    if (typeof log[field] === 'number' || log[field] === null) {
      val = editVal === '' ? null : Number(editVal)
    }
    const updated = { ...log, [field]: val }
    onLogsChange(logs.map((l) => (l.log_date === log.log_date ? updated : l)))
    setEditCell(null)
    startTransition(async () => {
      await upsertDailyLog(log.log_date, { [field]: val } as Partial<DailyLog>)
    })
  }

  return (
    <section className="mb-8 animate-fade-up">
      <div className="flex flex-wrap items-center justify-between gap-2 mb-3">
        <div>
          <h2 className="journal-title text-lg leading-tight">Ledger</h2>
          <p className="mt-0.5 font-serif text-[13px] italic text-[#E3CB92]/45">Tap a pillar score to correct it</p>
        </div>
        <div className="flex items-center gap-2 text-[11px]">
          <span className="journal-label">From</span>
          <input
            type="date"
            value={filterFrom}
            onChange={(e) => setFilterFrom(e.target.value)}
            className="border border-[#C8A96E]/15 bg-[#17130F] text-white/80 rounded-full px-2.5 py-1 text-xs focus:outline-none focus:border-[#C8A96E]/40 transition-colors"
            style={{ colorScheme: 'dark' }}
          />
          <span className="journal-label">To</span>
          <input
            type="date"
            value={filterTo}
            onChange={(e) => setFilterTo(e.target.value)}
            className="border border-[#C8A96E]/15 bg-[#17130F] text-white/80 rounded-full px-2.5 py-1 text-xs focus:outline-none focus:border-[#C8A96E]/40 transition-colors"
            style={{ colorScheme: 'dark' }}
          />
        </div>
      </div>

      <div className="journal-card overflow-x-auto">
        <table className="w-full text-xs">
          <thead>
            <tr className="border-b border-[#C8A96E]/15">
              <th
                className="px-3 py-2.5 text-left journal-label cursor-pointer whitespace-nowrap hover:text-[#F6EBCB] transition-colors"
                onClick={() => toggleSort('log_date')}
              >
                Date <SortIcon active={sortKey === 'log_date'} dir={sortDir} />
              </th>
              <th
                className="px-3 py-2.5 text-left journal-label cursor-pointer whitespace-nowrap hover:text-[#F6EBCB] transition-colors"
                onClick={() => toggleSort('daily_score')}
              >
                Score <SortIcon active={sortKey === 'daily_score'} dir={sortDir} />
              </th>
              {CORE_PILLARS.map((p) => (
                <th key={p.key} className={cn('px-3 py-2 text-left font-semibold whitespace-nowrap', p.textClass)}>
                  {PILLAR_ABBR[p.key] ?? p.label.slice(0, 3)}
                </th>
              ))}
              {ALL_HABITS.slice(0, 5).map((h) => (
                <th
                  key={h.key}
                  title={h.label}
                  className="px-3 py-2 text-center font-semibold whitespace-nowrap"
                >
                  <HabitIcon habitKey={h.key} className="w-4 h-4 text-white/45 inline-block" />
                </th>
              ))}
            </tr>
          </thead>
          <tbody>
            {filtered.length === 0 && (
              <tr>
                <td colSpan={99} className="px-3 py-6 text-center text-white/30">
                  No data for selected range
                </td>
              </tr>
            )}
            {filtered.map((log) => (
              <tr key={log.log_date} className="border-b border-[#C8A96E]/[0.06] last:border-0 hover:bg-[#C8A96E]/[0.04] transition-colors">
                <td className="px-3 py-2 font-serif text-[#E3CB92]/70 whitespace-nowrap">{shortDate(log.log_date)}</td>
                <td className="px-3 py-2">
                  <span className="flex items-center gap-2">
                    <span className="w-5 font-semibold text-[#F6EBCB] tabular-nums">{log.daily_score}</span>
                    <span className="h-1 w-10 overflow-hidden rounded-full bg-[#C8A96E]/10">
                      <span className="block h-full rounded-full bg-[#C8A96E]" style={{ width: `${Math.min(100, (log.daily_score / Math.max(log.max_possible_score || 25, 1)) * 100)}%` }} />
                    </span>
                  </span>
                </td>
                {CORE_PILLARS.map((p) => {
                  const val = log[p.dbKey] as number | null
                  const isEditing = editCell?.date === log.log_date && editCell?.field === p.dbKey
                  return (
                    <td
                      key={p.key}
                      className={cn('px-3 py-2 cursor-pointer tabular-nums', val ? p.textClass : 'text-white/25')}
                      onClick={() => startEdit(log.log_date, p.dbKey as string, val)}
                    >
                      {isEditing ? (
                        <input
                          autoFocus
                          type="number"
                          min={1}
                          max={5}
                          value={editVal}
                          onChange={(e) => setEditVal(e.target.value)}
                          onBlur={() => commitEdit(log)}
                          onKeyDown={(e) => e.key === 'Enter' && commitEdit(log)}
                          className="w-10 text-center border border-white/[0.15] bg-white/[0.05] text-white/85 rounded px-1 py-0.5 focus:outline-none focus:border-white/[0.3]"
                        />
                      ) : (
                        val ?? '—'
                      )}
                    </td>
                  )
                })}
                {ALL_HABITS.slice(0, 5).map((h) => {
                  const done = !!log[h.key as keyof DailyLog]
                  return (
                    <td key={h.key} className="px-3 py-2 text-center">
                      <span
                        aria-label={done ? 'done' : 'not done'}
                        className={cn('inline-block h-2 w-2 rounded-full', done ? 'bg-[#C8A96E]' : 'border border-white/15')}
                      />
                    </td>
                  )
                })}
              </tr>
            ))}
          </tbody>
        </table>
      </div>
    </section>
  )
}
