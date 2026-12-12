// The automated runs' own users in the Clerk development instance, so tests never touch the owner's visits.
// Sign-in: a one-time Backend API sign-in token redeemed in the page with the `ticket` strategy (what
// @clerk/testing does, without the package). Needs CLERK_SECRET_KEY.
// Clerk redeems a token only for a user with an identification (measured 11 Dec 2026: a user with only an
// external_id gets `sign_in_no_identification_for_user`, through a sign-in token and an Agent Task alike), and this
// instance has email switched off (Google only), so adding an address needs email on for a moment:
// the fixed test user was set up once by hand (STACK.md, "Test user"); createThrowaways does it per run.
import { execSync } from 'node:child_process'
import { mkdtempSync, rmSync, writeFileSync } from 'node:fs'
import { tmpdir } from 'node:os'
import { join } from 'node:path'
import { isDeepStrictEqual } from 'node:util'

const API = 'https://api.clerk.com/v1'
// The fixed test accounts: A (every flow) and B (the accounts flow: what A makes, B never sees)
const EXTERNAL_IDS = { a: 'gympal-check', b: 'gympal-check-b' }
const THROWAWAY = 'gympal-throwaway-'
const APP = 'app_3B1tF1MuLepM04cOUisKwrwdL6Y'
// The instance's recorded email settings (Google only) and the moment's change that lets a user get an address
const EMAIL_OFF = { immutable: false, required_for_sign_up: false, sign_in_strategies: [], used_for_sign_in: false, used_for_sign_up: false, verification_strategies: [], verify_at_sign_up: false }
const EMAIL_ON = { used_for_sign_up: true, verification_strategies: ['email_code'] }

async function clerkApi(path, init = {}) {
  const res = await fetch(API + path, {
    ...init,
    headers: { authorization: `Bearer ${process.env.CLERK_SECRET_KEY}`, 'content-type': 'application/json' },
  })
  const body = await res.json()
  if (!res.ok) throw Object.assign(new Error(`Clerk ${init.method ?? 'GET'} ${path}: ${res.status} ${JSON.stringify(body).slice(0, 300)}`), { status: res.status, code: body.errors?.[0]?.code })
  return body
}

const cachedIds = {}
/** A test account's Clerk id ('a', the default, or 'b'). */
export async function testUserId(which = 'a') {
  if (cachedIds[which]) return cachedIds[which]
  const [user] = await clerkApi(`/users?external_id=${EXTERNAL_IDS[which]}`)
  if (!user) throw new Error(`No Clerk user with external_id ${EXTERNAL_IDS[which]}: ${which === 'b' ? 'run createSecondTestUser() once' : 'set it up per STACK.md, "Test user"'}`)
  return (cachedIds[which] = user.id)
}

const signInToken = async (userId) => (await clerkApi('/sign_in_tokens', {
  method: 'POST',
  body: JSON.stringify({ user_id: userId, expires_in_seconds: 300 }),
})).token

/** Signs the page in as the given Clerk user (one with an email address). */
export async function signInAs(page, base, userId) {
  const token = await signInToken(userId)
  await page.goto(`${base}/sign-in`)
  await page.waitForFunction(() => window.Clerk?.loaded && window.Clerk.client)
  // setActive makes Clerk navigate once more after it resolves (a handshake on /sign-in, sometimes on to /train): return
  // only once the page has been still for 600 ms, or the caller's own goto is interrupted (measured 11 Dec 2026: a
  // navigation 100 ms after setActive in 3 of 3 sign-ins; the session flow crashed on it on production)
  let last = Date.now()
  const moved = (frame) => { if (frame === page.mainFrame()) last = Date.now() }
  page.on('framenavigated', moved)
  try {
    await page.evaluate(async (ticket) => {
      const res = await window.Clerk.client.signIn.create({ strategy: 'ticket', ticket })
      if (res.status !== 'complete') throw new Error(`ticket sign-in: ${res.status}`)
      await window.Clerk.setActive({ session: res.createdSessionId })
    }, token)
    last = Date.now()
    while (Date.now() - last < 600) await page.waitForTimeout(100)
    await page.waitForLoadState('load')
  } finally {
    page.off('framenavigated', moved)
  }
}

/**
 * Signs the page in on a sign-in address carrying a `redirect_url`, through Clerk's sign-in component as the Google
 * return goes: the component redeems the ticket in the address, then follows its redirect_url (measured at Gate 6).
 */
export async function signInThrough(page, base, userId, path) {
  await page.goto(`${base}${path}${path.includes('?') ? '&' : '?'}__clerk_ticket=${await signInToken(userId)}`)
  await page.waitForURL((url) => !url.pathname.startsWith('/sign-in'), { timeout: 20000 })
  await page.waitForLoadState('load')
}

/** Signs the page in as test account A, or B. */
export async function signIn(page, base, which = 'a') {
  await signInAs(page, base, await testUserId(which))
}

// The Clerk CLI (logged in on this machine) reads and changes the instance's settings; the Backend API cannot
const clerkConfig = () => JSON.parse(execSync(`clerk config pull --app ${APP} --instance dev`, { encoding: 'utf8', stdio: ['ignore', 'pipe', 'pipe'] }))
function patchConfig(patch) {
  const dir = mkdtempSync(join(tmpdir(), 'gympal-clerk-'))
  try {
    writeFileSync(join(dir, 'patch.json'), JSON.stringify(patch))
    execSync(`clerk config patch --app ${APP} --instance dev --yes --file "${join(dir, 'patch.json')}"`, { stdio: ['ignore', 'pipe', 'pipe'] })
  } finally {
    rmSync(dir, { recursive: true, force: true })
  }
}

/**
 * `n` new Clerk users for one run of a destructive flow (delete, journey, a first request), each with a +clerk_test
 * address so a sign-in token works. Email is on only while the addresses are added (one window for all), then set back; the instance's whole config must read
 * the same afterwards, or this throws. Refuses to start when email is not in its recorded Google-only state (a run
 * that crashed in between, or someone changed the instance): that needs a person, not an automatic undo.
 */
export async function createThrowaways(n) {
  const at = Date.now()
  return createWithEmail(Array.from({ length: n }, (_, i) => `${THROWAWAY}${at}-${i}`))
}

/** Test account B, made once (Task 3.5); a second call finds it. */
export async function createSecondTestUser() {
  const [user] = await clerkApi(`/users?external_id=${EXTERNAL_IDS.b}`)
  return user ? user.id : (await createWithEmail([EXTERNAL_IDS.b]))[0]
}

async function createWithEmail(externalIds) {
  const before = clerkConfig()
  if (!isDeepStrictEqual(before.auth_email, EMAIL_OFF)) {
    throw new Error(`Clerk auth_email is not the recorded Google-only state: ${JSON.stringify(before.auth_email)}. If a run crashed, restore it with clerk config patch --app ${APP} --file <{"auth_email": ${JSON.stringify(EMAIL_OFF)}}>`)
  }
  const ids = []
  // Ctrl+C ends Node without running `finally`: email sign-up must not stay on for the instance production uses (finish
  // review R5)
  const interrupted = () => {
    patchConfig({ auth_email: EMAIL_OFF })
    process.exit(130)
  }
  process.once('SIGINT', interrupted)
  patchConfig({ auth_email: EMAIL_ON })
  try {
    for (const externalId of externalIds) {
      const { id } = await clerkApi('/users', { method: 'POST', body: JSON.stringify({ external_id: externalId }) })
      ids.push(id)
      await clerkApi('/email_addresses', {
        method: 'POST',
        body: JSON.stringify({ user_id: id, email_address: `${externalId}+clerk_test@example.com`, verified: true, primary: true }),
      })
    }
  } catch (e) {
    for (const id of ids) await clerkApi(`/users/${id}`, { method: 'DELETE' }).catch(() => {}) // half-made: never leave them
    throw e
  } finally {
    patchConfig({ auth_email: EMAIL_OFF })
    process.off('SIGINT', interrupted)
    const after = clerkConfig()
    if (!isDeepStrictEqual(after, before)) {
      const changed = Object.keys({ ...before, ...after }).filter((k) => !isDeepStrictEqual(before[k], after[k]))
      throw new Error(`The Clerk instance config changed while making ${externalIds.join(', ')}: ${changed.join(', ')}`)
    }
  }
  return ids
}

/** Deletes a user createThrowaways made; refuses any other. Already gone counts as done. */
export async function deleteThrowaway(id) {
  let user
  try {
    user = await clerkApi(`/users/${id}`)
  } catch (e) {
    if (e.status === 404) return 'gone'
    throw e
  }
  if (!user.external_id?.startsWith(THROWAWAY)) throw new Error(`Refusing to delete ${id}: not a throwaway user (external_id ${user.external_id})`)
  try {
    await clerkApi(`/users/${id}`, { method: 'DELETE' })
    return 'deleted'
  } catch (e) {
    if (e.status === 404) return 'gone'
    throw e
  }
}
