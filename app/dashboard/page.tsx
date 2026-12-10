import { cookies } from 'next/headers'
import { redirect } from 'next/navigation'
import { createServerSupabaseClient } from '@/lib/supabase'
import { DashboardShell } from '@/components/dashboard/dashboard-shell'
import { getDailyLog, getCurrentWeeklyLog, getGameData, getProfileTimeZone } from './actions'
import { DEFAULT_DAILY_LOG, TZ_COOKIE, todayISO } from '@/lib/habits'
import type { DailyLog } from '@/types/habit'

interface DashboardPageProps {
  searchParams: Promise<{ date?: string }>
}

/** Today in `timeZone`, and the requested date clamped to it. */
function resolveDates(timeZone: string | undefined, requested: string | undefined) {
  const today = todayISO(timeZone)
  const valid = requested && /^\d{4}-\d{2}-\d{2}$/.test(requested) ? requested : today
  // Prevent future-date navigation
  return { today, selectedDate: valid > today ? today : valid }
}

export default async function DashboardPage({ searchParams }: DashboardPageProps) {
  const cookieStore = await cookies()
  const isDemo = cookieStore.get('demo_mode')?.value === '1'
  const cookieZone = cookieStore.get(TZ_COOKIE)?.value
  const params = await searchParams

  if (isDemo) {
    // The browser sets the tz cookie and refreshes if this guess was wrong.
    const { today, selectedDate } = resolveDates(cookieZone, params.date)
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

  // The user's local day: the zone saved on their profile, else the tz
  // cookie, else the server's zone. The dashboard saves the browser's
  // zone and refreshes if it differs.
  const profileZone = await getProfileTimeZone()
  const { today, selectedDate } = resolveDates(profileZone ?? cookieZone, params.date)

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
      savedTimeZone={profileZone}
    />
  )
}
