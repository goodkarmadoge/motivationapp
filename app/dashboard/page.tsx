import { cookies } from 'next/headers'
import { redirect } from 'next/navigation'
import { createServerSupabaseClient } from '@/lib/supabase'
import { DashboardShell } from '@/components/dashboard/dashboard-shell'
import { getDailyLog, getCurrentWeeklyLog, getGameData } from './actions'
import { DEFAULT_DAILY_LOG, TZ_COOKIE, todayISO } from '@/lib/habits'
import type { DailyLog } from '@/types/habit'

interface DashboardPageProps {
  searchParams: Promise<{ date?: string }>
}

export default async function DashboardPage({ searchParams }: DashboardPageProps) {
  const cookieStore = await cookies()
  const isDemo = cookieStore.get('demo_mode')?.value === '1'
  // The user's local day. The dashboard sets the tz cookie and refreshes
  // if the server's guess (UTC before the cookie exists) was wrong.
  const today = todayISO(cookieStore.get(TZ_COOKIE)?.value)

  const params = await searchParams
  let selectedDate = params.date && /^\d{4}-\d{2}-\d{2}$/.test(params.date) ? params.date : today

  // Prevent future-date navigation
  if (selectedDate > today) {
    selectedDate = today
  }

  if (isDemo) {
    const initialLog: DailyLog = { ...DEFAULT_DAILY_LOG, log_date: selectedDate }
    return (
      <DashboardShell
        key={selectedDate}
        initialLog={initialLog}
        initialWeeklyLog={null}
        initialGame={null}
        today={today}
        selectedDate={selectedDate}
        isDemo
      />
    )
  }

  const supabase = await createServerSupabaseClient()
  const { data: { user } } = await supabase.auth.getUser()
  if (!user) redirect('/sign-in')

  const [existingLog, weeklyLog, game] = await Promise.all([
    getDailyLog(selectedDate),
    getCurrentWeeklyLog(today),
    // If the game tables are missing (migration 004 not run yet) the
    // dashboard still loads and habits keep saving the old way.
    getGameData(selectedDate, today).catch((err) => {
      console.error('Game data unavailable', err)
      return null
    }),
  ])

  const initialLog: DailyLog = existingLog ?? {
    ...DEFAULT_DAILY_LOG,
    log_date: selectedDate,
    user_id: user.id,
  }

  const meta = user.user_metadata as { full_name?: string; name?: string } | undefined
  const firstName =
    meta?.full_name?.trim().split(/\s+/)[0] ||
    meta?.name?.trim().split(/\s+/)[0] ||
    user.email?.split('@')[0] ||
    'there'

  return (
    <DashboardShell
      key={selectedDate}
      initialLog={initialLog}
      initialWeeklyLog={weeklyLog}
      initialGame={game}
      today={today}
      selectedDate={selectedDate}
      userFirstName={firstName}
    />
  )
}
