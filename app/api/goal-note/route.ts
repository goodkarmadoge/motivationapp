import { NextRequest, NextResponse } from 'next/server'
import { createServerSupabaseClient } from '@/lib/supabase'

export async function GET(req: NextRequest) {
  try {
    const supabase = await createServerSupabaseClient()
    const { data: { user } } = await supabase.auth.getUser()
    if (!user) return NextResponse.json({})

    const date = req.nextUrl.searchParams.get('date')
    if (!date || !/^\d{4}-\d{2}-\d{2}$/.test(date)) return NextResponse.json({})

    const { data } = await supabase
      .from('goal_notes_daily')
      .select('goal_id, note_text')
      .eq('user_id', user.id)
      .eq('log_date', date)

    const result: Record<string, string> = {}
    for (const row of data ?? []) { result[row.goal_id] = row.note_text ?? '' }
    return NextResponse.json(result)
  } catch { return NextResponse.json({}) }
}

export async function POST(req: NextRequest) {
  try {
    const supabase = await createServerSupabaseClient()
    const { data: { user } } = await supabase.auth.getUser()
    if (!user) return NextResponse.json({ error: 'Unauthorized' }, { status: 401 })

    const { goalId, noteText, date } = await req.json()
    if (!goalId || typeof noteText !== 'string' || !date) {
      return NextResponse.json({ error: 'Invalid payload' }, { status: 400 })
    }
    if (!/^\d{4}-\d{2}-\d{2}$/.test(date)) {
      return NextResponse.json({ error: 'Invalid date' }, { status: 400 })
    }

    await supabase.from('goal_notes_daily').upsert(
      {
        user_id: user.id,
        goal_id: goalId,
        log_date: date,
        note_text: noteText,
        updated_at: new Date().toISOString(),
      },
      { onConflict: 'user_id,goal_id,log_date' }
    )
    return NextResponse.json({ ok: true })
  } catch (err) {
    console.error('[goal-note]', err)
    return NextResponse.json({ error: 'Failed to save' }, { status: 500 })
  }
}
