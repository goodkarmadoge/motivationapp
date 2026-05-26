'use client'

import { useEffect, useState, useTransition } from 'react'
import { CORE_PILLARS } from '@/lib/habits'
import { deleteAiInsightCache } from '@/app/dashboard/actions'
import type { AiInsight } from '@/types/habit'

interface AiInsightCardProps {
  today: string
}

function PillarBar({ label, value, color }: { label: string; value: number; color: string }) {
  return (
    <div className="flex items-center gap-3">
      <span className="text-[10px] font-semibold text-white/35 uppercase tracking-[0.15em] w-[64px] shrink-0">{label}</span>
      <div className="flex-1 h-[3px] rounded-full bg-white/[0.07] overflow-hidden">
        <div
          className="h-full rounded-full transition-all duration-700"
          style={{ width: `${((value - 1) / 4) * 100}%`, backgroundColor: color }}
        />
      </div>
      <span className="text-[11px] font-semibold tabular-nums text-white/50 w-6 text-right">{value.toFixed(1)}</span>
    </div>
  )
}

export function AiInsightCard({ today }: AiInsightCardProps) {
  const [insight, setInsight] = useState<AiInsight | null>(null)
  const [cacheChecked, setCacheChecked] = useState(false)
  const [generating, setGenerating] = useState(false)
  const [error, setError] = useState<string | null>(null)
  const [, startTransition] = useTransition()

  useEffect(() => {
    let cancelled = false
    async function checkCache() {
      try {
        const res = await fetch(`/api/ai-insight?date=${today}`)
        if (!cancelled && res.ok) {
          const data = await res.json()
          setInsight(data ?? null)
        }
      } catch {
        // cache miss is fine
      } finally {
        if (!cancelled) setCacheChecked(true)
      }
    }
    checkCache()
    return () => { cancelled = true }
  }, [today])

  async function handleGenerate() {
    setGenerating(true)
    setError(null)
    try {
      const res = await fetch('/api/ai-insight', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ date: today }),
      })
      if (!res.ok) {
        const body = await res.json().catch(() => ({ error: 'Unknown error' }))
        throw new Error(body.error ?? 'Failed to generate insight')
      }
      setInsight(await res.json())
    } catch (e) {
      setError(e instanceof Error ? e.message : 'Failed to generate insight')
    } finally {
      setGenerating(false)
    }
  }

  function handleRegenerate() {
    startTransition(async () => {
      await deleteAiInsightCache(today)
      setInsight(null)
      handleGenerate()
    })
  }

  // Determine which fields to render — v2 structured or v1 fallback
  const findings: string[] = insight?.insight_findings ?? []
  const headline = insight?.insight_headline ?? null
  const textAnalysis = insight?.text_analysis ?? null
  const narrative = insight?.weekly_narrative ?? null
  const pillars = insight?.predicted_pillars ?? null
  const legacyCorrelation = !headline && insight?.correlation_text ? insight.correlation_text : null

  return (
    <section className="mb-8 animate-fade-up">
      {/* Header */}
      <div className="flex items-start justify-between mb-4">
        <div>
          <p className="text-[10px] font-semibold text-white/30 uppercase tracking-[0.22em] mb-1">
            Intelligence Report
          </p>
          <h2 className="text-[1.05rem] font-semibold tracking-tight text-white/88 leading-tight">
            AI Insight
          </h2>
        </div>
        {insight && !generating && (
          <button
            onClick={handleRegenerate}
            className="text-[10px] uppercase tracking-[0.2em] font-semibold text-white/30 hover:text-white/70 transition-colors mt-1 border border-white/[0.08] rounded-lg px-3 py-1.5"
          >
            Refresh
          </button>
        )}
      </div>

      <div className="rounded-2xl border border-white/[0.07] bg-white/[0.025] overflow-hidden">

        {/* Loading skeleton */}
        {!cacheChecked && (
          <div className="p-6 space-y-4 animate-pulse">
            <div className="h-5 bg-white/[0.07] rounded w-4/5" />
            <div className="space-y-2">
              <div className="h-3 bg-white/[0.05] rounded w-full" />
              <div className="h-3 bg-white/[0.05] rounded w-3/4" />
              <div className="h-3 bg-white/[0.05] rounded w-5/6" />
            </div>
          </div>
        )}

        {/* Empty state */}
        {cacheChecked && !insight && !generating && !error && (
          <div className="p-8 flex flex-col items-center gap-5">
            <div className="text-center">
              <p className="text-[11px] uppercase tracking-[0.2em] font-semibold text-white/25 mb-3">Ready to analyse</p>
              <p className="text-sm text-white/45 leading-relaxed max-w-[260px]">
                Surface correlations between your habits, journal entries, and wellbeing scores.
              </p>
            </div>
            <button
              onClick={handleGenerate}
              className="px-6 py-2.5 rounded-xl bg-[#C8A96E]/[0.1] border border-[#C8A96E]/25 text-[13px] font-semibold text-[#C8A96E]/90 hover:bg-[#C8A96E]/[0.18] transition-all"
            >
              Generate Insight
            </button>
          </div>
        )}

        {/* Generating */}
        {generating && (
          <div className="p-8 flex flex-col items-center gap-3">
            <div className="w-5 h-5 rounded-full border-2 border-[#C8A96E]/30 border-t-[#C8A96E] animate-spin" />
            <p className="text-[11px] uppercase tracking-[0.2em] font-semibold text-white/30">
              Analysing your data…
            </p>
          </div>
        )}

        {/* Error */}
        {error && !generating && (
          <div className="p-6 space-y-3">
            <p className="text-sm text-red-400/90">{error}</p>
            <button
              onClick={handleGenerate}
              className="text-[11px] uppercase tracking-[0.18em] font-semibold text-white/40 hover:text-white/80 transition-colors"
            >
              Try again
            </button>
          </div>
        )}

        {/* Insight content */}
        {insight && !generating && (
          <div>
            {/* Headline — editorial hero */}
            {headline && (
              <div className="px-6 pt-6 pb-5 border-b border-white/[0.06]">
                <p className="text-[10px] font-semibold text-[#C8A96E]/60 uppercase tracking-[0.22em] mb-2">
                  Key Finding
                </p>
                <p
                  className="text-[1.2rem] font-bold text-white/90 leading-snug tracking-tight"
                  style={{ fontFamily: 'Georgia, "Times New Roman", serif' }}
                >
                  {headline}
                </p>
              </div>
            )}

            {/* Numbered findings */}
            {findings.length > 0 && (
              <div className="px-6 py-5 border-b border-white/[0.06]">
                <p className="text-[10px] font-semibold text-white/30 uppercase tracking-[0.22em] mb-4">
                  Data Points
                </p>
                <ol className="space-y-4">
                  {findings.map((f, i) => (
                    <li key={i} className="flex gap-3.5">
                      <span
                        className="text-[22px] font-bold text-[#C8A96E]/30 leading-none tabular-nums shrink-0 mt-[-2px]"
                        style={{ fontFamily: 'Georgia, "Times New Roman", serif' }}
                      >
                        {String(i + 1).padStart(2, '0')}
                      </span>
                      <p className="text-[13px] text-white/68 leading-relaxed">{f}</p>
                    </li>
                  ))}
                </ol>
              </div>
            )}

            {/* Legacy correlation text (v1 cached insights) */}
            {legacyCorrelation && !findings.length && (
              <div className="px-6 py-5 border-b border-white/[0.06]">
                <p className="text-[10px] font-semibold text-white/30 uppercase tracking-[0.22em] mb-3">Correlations</p>
                <p className="text-[13px] text-white/68 leading-relaxed">{legacyCorrelation}</p>
              </div>
            )}

            {/* Journal text analysis */}
            {textAnalysis && (
              <div className="px-6 py-5 border-b border-white/[0.06]">
                <p className="text-[10px] font-semibold text-white/30 uppercase tracking-[0.22em] mb-3">
                  Journal Analysis
                </p>
                <p className="text-[13px] text-white/60 leading-relaxed italic">{textAnalysis}</p>
              </div>
            )}

            {/* Predicted pillars */}
            {pillars && (
              <div className="px-6 py-5 border-b border-white/[0.06]">
                <p className="text-[10px] font-semibold text-white/30 uppercase tracking-[0.22em] mb-4">
                  Predicted Scores
                </p>
                <div className="space-y-3">
                  {CORE_PILLARS.map((p) => (
                    <PillarBar
                      key={p.key}
                      label={p.label}
                      value={pillars[p.key] ?? 3}
                      color={p.color}
                    />
                  ))}
                </div>
              </div>
            )}

            {/* Editorial narrative */}
            {narrative && (
              <div className="px-6 py-5">
                <p className="text-[10px] font-semibold text-[#C8A96E]/50 uppercase tracking-[0.22em] mb-3">
                  Weekly Read
                </p>
                <p className="text-[13px] text-white/65 leading-relaxed">{narrative}</p>
              </div>
            )}
          </div>
        )}
      </div>
    </section>
  )
}
