// The phone's calls to the app's own API.
type ClerkWindow = { Clerk?: { session?: { getToken(options?: { skipCache?: boolean }): Promise<string | null> } | null } }

/**
 * fetch() for /api with an optional JSON body. A 401 means Clerk's one-minute session token lapsed (the phone slept
 * or was offline): refresh it once and repeat, so a lapsed token never reads as a refusal (Gate 1 review C1).
 */
export async function api(path: string, method = 'GET', data?: unknown): Promise<Response> {
  const init: RequestInit = data === undefined
    ? { method, cache: 'no-store' }
    : { method, cache: 'no-store', headers: { 'content-type': 'application/json' }, body: JSON.stringify(data) }
  const res = await fetch(path, init)
  if (res.status !== 401) return res
  await (window as ClerkWindow).Clerk?.session?.getToken({ skipCache: true }).catch(() => null)
  return fetch(path, init)
}

/** What a call that failed says (the wording approved for START, kept for every action). */
export const OFFLINE = {
  start: "Couldn't start. Check your connection.",
  end: "Couldn't end the session. Check your connection.",
  shuffle: "Couldn't shuffle. Check your connection.",
  save: "Couldn't save. Check your connection.",
  load: "Couldn't load. Check your connection.",
}
