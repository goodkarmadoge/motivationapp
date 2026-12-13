// When a new version deploys while the app is open, the old page's server
// actions no longer match the server: the call fails ("Failed to fetch",
// "Server Action … was not found") or never answers. Reloading picks up the
// new version. Reload at most once a minute so a real outage cannot loop.

const KEY = 'stale-client-reload'
const GAP_MS = 60_000

const STALE = /failed to fetch|load failed|networkerror|server action|failed-to-find-server-action|not found on the server|no answer from the trail/i

/** True when an error looks like an outdated page talking to a newer server (or a dropped call). */
export function looksStale(e: unknown): boolean {
  return e instanceof Error && STALE.test(e.message)
}

/** Reloads once if the error looks stale and we are online. Returns true when a reload starts. */
export function reloadIfStale(e: unknown): boolean {
  if (typeof window === 'undefined' || !looksStale(e) || !navigator.onLine) return false
  const last = Number(sessionStorage.getItem(KEY) ?? 0)
  if (Date.now() - last < GAP_MS) return false
  sessionStorage.setItem(KEY, String(Date.now()))
  window.location.reload()
  return true
}
