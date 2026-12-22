// GymPal 24/7 click-through suite (CLAUDE.md §2). Signs in as the Clerk test user, never the owner, and
// deletes that user's sessions, vault rows and settings at the start and the end of every run.
// Usage: node scripts/check-ui-flows.mjs <base URL> [--only flow,flow] [--width 375] [--headed]
// Without --width every flow (the keys of `flows` below) runs at 375 and 1440; --width 1920 is the wide check. The
// `desktop` flow runs from 1024 px only. Prints FAIL lines and a count; exit 1 on any FAIL.
// Screenshots: %TEMP%/gympal-ui-shots.
import { createHmac } from 'node:crypto'
import { createRequire } from 'node:module'
import { mkdirSync, readFileSync } from 'node:fs'
import { tmpdir } from 'node:os'
import { join } from 'node:path'
import { neon } from '@neondatabase/serverless'
import { createThrowaways, deleteThrowaway, signIn, signInAs, signInThrough, testUserId } from './test-user.mjs'
import { addDays, addMonths, dayOf, formatDate, formatDay, formatDuration, formatMonth, today as todayIn } from '../src/lib/time.ts'
import { equipment } from '../src/lib/gyms/stations.ts'
import { getExerciseByName } from '../src/lib/exercises.ts'
import { FOCUS_IDS, FOCUSES } from '../src/lib/focus.ts'
// The library's names, read as JSON
const CATALOG = JSON.parse(readFileSync(join(import.meta.dirname, '../src/lib/exercise-catalog.json'), 'utf8'))

const { chromium } = createRequire('C:/Users/Kasutaja/.claude/scripts/')('playwright')
process.loadEnvFile(join(import.meta.dirname, '../.env.local'))

const args = process.argv.slice(2)
const flag = (name) => (args.includes(name) ? args[args.indexOf(name) + 1] : null)
const base = (args.find((a) => /^https?:/.test(a)) ?? process.env.BASE ?? 'http://localhost:3000').replace(/\/$/, '')
const only = flag('--only')?.split(',')
const widths = flag('--width') ? [Number(flag('--width'))] : [375, 1440]
const shots = join(tmpdir(), 'gympal-ui-shots')
mkdirSync(shots, { recursive: true })

// The owner role: the suite plants and counts rows across accounts, which row-level security would hide from the app role
const sql = neon(process.env.DATABASE_OWNER_URL)
const uid = await testUserId()
// This PC's clock behind the database's, in whole seconds (Windows here keeps no time sync: 1.5 s on 19 Dec 2026). The
// clock steps add it, so they test the app and not the PC
const [{ ms: dbNow }] = await sql`SELECT extract(epoch FROM now()) * 1000 AS ms`
const SKEW = Math.max(0, Math.round((Number(dbNow) - Date.now()) / 1000))
let passed = 0
let failed = 0
// Clerk's handshakes and errors and the app's redirects to sign-in, from every page: a failure prints the last
// minute's, so a page that lost its session says how (the token-lapse gotcha in STACK.md)
const authLog = []

function ok(cond, name, detail) {
  if (cond) {
    passed++
    if (process.env.VERBOSE) console.log(`ok   ${name}`)
  }
  else {
    failed++
    console.log(`FAIL ${name}${detail === undefined ? '' : ` — ${JSON.stringify(detail).slice(0, 300)}`}`)
    const recent = authLog.filter((e) => Date.now() - e.at < 60_000)
    if (recent.length) console.log(`     auth, last minute: ${recent.map((e) => `${((Date.now() - e.at) / 1000).toFixed(1)}s ago ${e.text}`).join(' | ')}`)
  }
}

// A made-up second user for ownership checks: rows are inserted straight into the database, never the owner's.
const OTHER = 'user_check_other'
// Their accounts (Spec update 5): made here if the app has not made them yet; every planted row links to one
const accountOf = async (clerkUserId) =>
  (await sql`INSERT INTO accounts (clerk_user_id) VALUES (${clerkUserId}) ON CONFLICT (clerk_user_id) DO UPDATE SET clerk_user_id = EXCLUDED.clerk_user_id RETURNING id`)[0].id
const A = await accountOf(uid)
const O = await accountOf(OTHER)
/** The test account's settings back to the defaults, at Keila Vesiveski (or the gym given), the row kept: deleting it
 *  would delete its visits and routines. */
const resetSettings = (id = A, gym = 'keila-vesiveski') => sql`UPDATE accounts SET default_sets = 3, default_vault_id = NULL, membership_start = NULL,
  membership_months = NULL, membership_price_cents = NULL, gym_id = (SELECT id FROM gyms WHERE slug = ${gym}), updated_at = now() WHERE id = ${id}`
/** An account's selected gym, by slug (null: none). */
const gymOf = async (id) => (await sql`SELECT g.slug FROM accounts a LEFT JOIN gyms g ON g.id = a.gym_id WHERE a.id = ${id}`)[0].slug
/** What each club lacks (spec 4.3; src/lib/gyms/stations.test.ts proves the seeded stations say so). */
const VESIVESKI_LACKS = ['Leg Extensions', 'Lying Leg Curls', 'Standing Calf Raises', 'Hyperextensions (Back Extensions)', 'Dips - Triceps Version']
const KESKUS_LACKS = ['Hack Squat', 'Smith Machine Squat', 'Smith Machine Incline Bench Press', 'Standing Calf Raises', 'Butterfly', 'Hyperextensions (Back Extensions)', 'Dips - Triceps Version']

/** Throwaway users made for this run outside the delete flow (the stale sign-ins, the journey's), removed at its end. */
const throwaways = []
/** A throwaway's Clerk user (deleteThrowaway refuses any other id, so first) and its account (the owner role: whatever
 *  the app left); already gone is fine. */
async function dropThrowaway(id) {
  const result = await deleteThrowaway(id)
  await sql`DELETE FROM accounts WHERE clerk_user_id = ${id}`
  return result
}

const clearSessions = () => sql`DELETE FROM workout_sessions WHERE account_id IN (${A}, ${O})`
const clearVault = () => sql`DELETE FROM vault_workouts WHERE account_id IN (${A}, ${O})`
const vaultCount = async () => (await sql`SELECT count(*)::int AS n FROM vault_workouts WHERE account_id = ${A}`)[0].n

async function cleanup() {
  await sql`DELETE FROM gyms WHERE slug = 'suite-no-kettlebells'`
  await clearSessions()
  await clearVault()
  await resetSettings()
}

let lastPage // the newest page, so a crashed flow can report where it was
async function newPage(browser, width) {
  const ctx = await browser.newContext(
    width < 768
      ? { viewport: { width, height: 812 }, isMobile: true, hasTouch: true, deviceScaleFactor: 2 }
      : { viewport: { width, height: 900 } },
  )
  const page = (lastPage = await ctx.newPage())
  page.errors = []
  page.on('pageerror', (e) => page.errors.push(e.message))
  page.on('response', (r) => {
    const url = r.url().replace(/\?.*/, '')
    const to = (r.headers().location ?? '').replace(/\?.*/, '')
    const clerk = url.includes('clerk.accounts.dev')
    const toSignIn = to.endsWith('/sign-in') && !clerk && !url.endsWith('/sign-in') // not signIn()'s own handshake
    const handshake = to.includes('handshake') ? !url.endsWith('/sign-in') : clerk && url.includes('handshake') && !to.endsWith('/sign-in')
    if (toSignIn || handshake || (clerk && r.status() >= 400)) {
      authLog.push({ at: Date.now(), text: `${r.status()} ${r.request().method()} ${url}${to ? ` → ${to}` : ''}` })
    }
  })
  return { ctx, page }
}

/** A screenshot as evidence, with colour and turn transitions finished (never caught mid-way). */
const snap = (page, file, options) => page.screenshot({ path: join(shots, file), animations: 'disabled', ...options })

/** Waits up to 5 s for the locator to show. */
const seen = (loc, timeout = 5000) => loc.waitFor({ timeout }).then(() => true, () => false)

/**
 * Back online, then a fresh Clerk session token, as a phone's Clerk does on reconnecting. Clerk's one-minute token can
 * lapse while the test is offline; a page load in the second after reconnecting then meets the lapsed token, Clerk's
 * handshake gives up after three redirects and the page lands on sign-in (seen on production 7 Dec: GET /vault 307 ×3,
 * then /sign-in, then a 401). The app's own calls refresh on a 401 (api-client); the test's page loads cannot.
 */
async function backOnline(ctx, page) {
  await ctx.setOffline(false)
  await page.evaluate(() => window.Clerk?.session?.getToken({ skipCache: true }).catch(() => null))
}

/** Equal as JSON. */
const same = (a, b) => JSON.stringify(a) === JSON.stringify(b)

/** Polls `fn` until it is true or `ms` pass. */
async function until(fn, ms = 8000) {
  for (const end = Date.now() + ms; Date.now() < end; await new Promise((r) => setTimeout(r, 250))) if (await fn()) return true
  return false
}

/** The font family Chrome paints the first match of `selector` with (what is drawn, not what the CSS asks for). */
async function paintedFont(page, selector) {
  const cdp = await page.context().newCDPSession(page)
  try {
    await cdp.send('DOM.enable')
    await cdp.send('CSS.enable')
    const { root } = await cdp.send('DOM.getDocument')
    const { nodeId } = await cdp.send('DOM.querySelector', { nodeId: root.nodeId, selector })
    const { fonts } = nodeId ? await cdp.send('CSS.getPlatformFontsForNode', { nodeId }) : { fonts: [] }
    return fonts.map((x) => x.familyName).join()
  } finally {
    await cdp.detach()
  }
}

/** A label of a Segmented control (its text may carry a count). */
const segment = (group, text) => group.locator('label').filter({ hasText: text })
/** A Segmented control's choices sit in one row: nothing clipped, nothing pushed out of the group or the screen. */
const fitsOneRow = (group) => group.evaluate((g) => {
  const r = g.getBoundingClientRect()
  const labels = [...g.querySelectorAll('label')].map((l) => l.getBoundingClientRect())
  const words = [...g.querySelectorAll('label > span')]
  return g.scrollWidth <= g.clientWidth && r.right <= innerWidth && labels.every((l) => l.top === labels[0].top && l.right <= r.right + 0.5)
    && words.every((w) => w.scrollWidth <= w.clientWidth)
})
/** The exercise detail's facts: behind the Info tab on the phone, beside the photos from 1024 px. */
const openInfo = async (detail, width) => { if (width < 1024) await segment(detail.getByRole('radiogroup', { name: 'Show' }), 'Info').click() }
const exerciseRows = (page) => page.locator('main ul button')
/** In the builder's library: a tab, then an exercise's row (adds it, or takes it out again). */
async function tapLibrary(builder, tab, name) {
  const library = builder.getByRole('region', { name: 'Library' })
  await segment(builder.getByRole('radiogroup', { name: 'Body group' }), tab).click() // the tabs sit in the bar on the phone
  await library.getByRole('button').filter({ hasText: name }).click()
}
/**
 * Drags `from` (a grip) straight up or down onto `to` (a row), past its middle, in 10 px steps, then lets go. `touch`:
 * real touch events through CDP (Playwright's mouse sends pointerType mouse even in a touch context), held `hold` ms
 * first, past the library's 250 ms (0: a swipe). `during` runs before letting go (a screenshot, Escape).
 */
async function drag(page, from, to, { touch = false, hold = touch ? 350 : 0, during } = {}) {
  const [a, b] = await Promise.all([from.boundingBox(), to.boundingBox()])
  const [x, y0] = [a.x + a.width / 2, a.y + a.height / 2]
  const y1 = b.y + b.height * (b.y < a.y ? 0.25 : 0.75)
  const cdp = touch ? await page.context().newCDPSession(page) : null
  const finger = (type, y) => cdp.send('Input.dispatchTouchEvent', { type, touchPoints: y === undefined ? [] : [{ x, y }] })
  try {
    if (touch) await finger('touchStart', y0)
    else {
      await page.mouse.move(x, y0)
      await page.mouse.down()
    }
    await page.waitForTimeout(hold)
    const steps = Math.ceil(Math.abs(y1 - y0) / 10)
    for (let i = 1; i <= steps; i++) {
      const y = y0 + ((y1 - y0) * i) / steps
      await (touch ? finger('touchMove', y) : page.mouse.move(x, y))
      await page.waitForTimeout(16)
    }
    if (during) await during()
    await (touch ? finger('touchEnd') : page.mouse.up())
  } finally {
    await cdp?.detach()
  }
}
/** A Vault row's line under its name (`Default · 39 min · 5 exercises`); the desktop panel repeats it, so read the row. */
const vaultMeta = async (page, name) => {
  const row = page.getByRole('button', { name: new RegExp(`^${name}`) })
  if (!(await seen(row, 10000))) return `not shown at ${page.url()}: ${await pageText(page)}`
  // UI repair: the mark is the red DEFAULT Tag on the row (drawn in capitals), the meta line reads `39 min · 5 exercises`
  const lines = (await row.innerText()).split('\n').map((l) => l.trim()).filter(Boolean)
  const tagged = lines.some((l) => /^default$/i.test(l))
  return (tagged ? 'Default · ' : '') + (lines.find((l) => /^\d+ min · /.test(l)) ?? lines.at(-1))
}
/** The red DEFAULT tags on screen (the phone's rows; from lg the panel repeats it): their rows' names. */
const taggedRows = (page) => page.locator('main li').filter({ has: page.getByText(/^default$/i) }).locator('button').evaluateAll((els) => els.map((e) => e.innerText.split('\n')[0].trim()))
/** A question in its ConfirmSheet (the builder's Overlay is a second open dialog, so a question is found by its title). */
const question = (page, title) => page.getByRole('dialog', { name: title })
/** Answers "Discard …?" with DISCARD and waits for every dialog to be gone. */
async function discard(page, title = 'Discard this routine?') {
  await question(page, title).getByRole('button', { name: 'Discard' }).click()
  await sheetClosed(page)
}
/** The builder's rows: each name and the height it is drawn at (one line is 24 px). */
const nameHeights = (routine) => routine.locator('li p').evaluateAll((els) => els.filter((e, i) => i % 2 === 0).map((e) => [e.innerText, Math.round(e.getBoundingClientRect().height)]))
/** The Vault list a row sits in (Spec update 3): its section's heading, Automatic or Manual; 'none' when not shown. */
const vaultList = async (page, name) => (await page.locator('main section:not([aria-label])').filter({ has: page.getByRole('button', { name: new RegExp(`^${name}`) }) })
  .locator('h2').first().innerText({ timeout: 5000 }).catch(() => 'none')).trim()
/** What the page shows, for a failure's detail. */
const pageText = async (page) => (await page.locator('body').innerText().catch(() => '')).replace(/\s+/g, ' ').slice(0, 200)

const clockText = (page) => page.getByText(/^\+?\d{1,2}:\d{2}(:\d{2})?$/).first()
const toSeconds = (text) => text.replace('+', '').split(':').map(Number).reduce((s, n) => s * 60 + n, 0)

/** Seconds since Start as the screen shows them (a countdown shows "left"; a count-up is the elapsed time). */
async function shownElapsed(page, plannedMin) {
  const secs = toSeconds(await clockText(page).innerText())
  const countdown = (await page.getByText(/^left$/i).count()) > 0
  return countdown ? plannedMin * 60 - secs : secs
}

const lengthPicker = (page) => page.getByRole('radiogroup', { name: 'Workout length' })
/** Where Train's length picker and START sit (their tops). */
const trainSpots = async (page) => (await Promise.all([lengthPicker(page), page.getByRole('button', { name: 'Start session' })].map(box))).map((b) => Math.round(b.y))
const focusPicker = (page) => page.getByRole('radiogroup', { name: 'Workout focus' })

/** A tab of the app (a tap, not a load: the app keeps the pages already visited for Back). */
async function go(page, name) {
  await page.getByRole('navigation', { name: 'Main' }).getByRole('link', { name, exact: true }).click()
  await page.waitForURL(new RegExp(`/${name.toLowerCase()}`))
}
const tapTrain = (page) => go(page, 'Train')

/** START SESSION at 30, 45 or 60 min in a focus, or on 'Custom' (the default workout); waits for the Session's first row. */
async function startSession(page, minutes = 30, load = true, focus = 'Full body') {
  if (load) await page.goto(`${base}/train`)
  await lengthPicker(page).getByText(minutes === 'Custom' ? minutes : `${minutes} min`, { exact: true }).click()
  if (minutes !== 'Custom') await segment(focusPicker(page), focus).click()
  await page.getByRole('button', { name: 'Start session' }).click()
  await page.waitForURL(/\/workout/)
  await page.getByRole('checkbox').first().waitFor()
}


const exerciseNames = (page) => page.getByRole('checkbox').evaluateAll((els) => els.map((e) => e.getAttribute('aria-label')))
const tickButton = (page, i) => page.getByRole('checkbox').nth(i)
/** A session card's line under its name: `3 × 12 · Barbell`, `15 min · Machine`. */
const cardLine = async (page, i) => (await tickButton(page, i).locator('xpath=..').locator('p').innerText()).trim()
const sheet = (page) => page.getByRole('dialog')
const sheetClosed = (page) => until(async () => (await page.getByRole('dialog').count()) === 0)
/** Delete account (spec 4.6): its sheet, the page on sign-in, the line there. */
const deleteSheet = (page) => question(page, 'Delete your account?')
const onSignIn = (page) => until(() => new URL(page.url()).pathname === '/sign-in', 15000)
const deletedLine = (page) => page.getByRole('status').filter({ hasText: 'Your account is deleted.' })
/** The sheet's DELETE ACCOUNT, pressed only for a user in `allowed` (throwaways this run made). */
async function confirmDelete(page, allowed) {
  await page.waitForFunction(() => window.Clerk?.loaded, null, { timeout: 15000 })
  const id = await page.evaluate(() => window.Clerk.user?.id)
  if (!allowed.has(id)) throw new Error(`refusing to delete ${id}: not a throwaway this run made`)
  await deleteSheet(page).getByRole('button', { name: 'Delete account', exact: true }).click()
}
/** A day of the month grid, by its accessible name. */
const dayCell = (page, day, visit = false) => page.getByRole('button', { name: `${formatDay(day, true)}${visit ? ', visit' : ''}`, exact: true })
/** A Summary tile's text, label to caption: "Visits 2 in this membership". */
const tileText = async (region, label) => (await region.getByText(label, { exact: true }).locator('xpath=..').innerText()).replace(/\s+/g, ' ').trim()
/** The running session's rows as the server has them (test account A's, or the account given). */
const storedRows = (id = A) => sql`SELECT e.exercise_name AS name, e.completed FROM workout_exercises e JOIN workout_sessions s ON s.id = e.session_id
                             WHERE s.account_id = ${id} AND s.completed_at IS NULL ORDER BY e.order_index`

/** END SESSION, then the sheet's END SESSION or END AND DISCARD; back on Train. */
async function endSession(page) {
  await page.getByRole('button', { name: 'End session' }).click()
  await sheet(page).getByRole('button', { name: /^End (session|and discard)$/ }).click()
  await page.waitForURL(/\/train/)
}

/** fetch() inside the signed-in page, so Clerk's session cookie goes along. */
const call = (page, method, path, data) =>
  page.evaluate(async ([method, path, data]) => {
    const res = await fetch(path, { method, headers: { 'content-type': 'application/json' }, body: data === undefined ? undefined : JSON.stringify(data) })
    return { status: res.status, body: await res.json().catch(() => undefined) }
  }, [method, path, data])

/** A locator's box (an empty one off screen); `a` left of `b`, side by side (sharing some height); `a` under `b`, aligned left. */
const box = async (loc) => (await loc.first().boundingBox()) ?? { x: -1, y: -1, width: 0, height: 0 }
const leftOf = (a, b) => a.width > 0 && b.width > 0 && a.x + a.width <= b.x + 1 && a.y < b.y + b.height && b.y < a.y + a.height
const below = (a, b) => a.y >= b.y + b.height - 1 && Math.abs(a.x - b.x) < 2
/** The page itself never scrolls sideways. */
const noSideways = (page) => page.evaluate(() => document.documentElement.scrollWidth <= innerWidth)

const SQUATS = ['Barbell Squat', 'Goblet Squat', 'Leg Press']
const CARDIO = ['Rowing, Stationary', 'Running, Treadmill', 'Bicycling, Stationary']
/** Every strength exercise of the library, by name (for routines of any length). */
const STRENGTH = JSON.parse(readFileSync(join(import.meta.dirname, '../src/lib/exercise-catalog.json'), 'utf8')).map((x) => x.name).filter((n) => !CARDIO.includes(n))
/** The routine of spec A1.3: 39 min at 3 sets, 31 at 2. */
const LEGS = ['Barbell Squat', 'Leg Extensions', 'Lying Leg Curls', 'Standing Calf Raises']
const ROW_AND_LEGS = { custom: true, name: 'Row and legs', exercises: [{ name: 'Rowing, Stationary', minutes: 15 }, ...LEGS.map((name) => ({ name }))] }
/** The clock of a Row and legs session just started. */
const ROUTINE_CLOCK = /^(39:00|38:5\d)$/

/** A closed 47 min workout at 10:00 Tallinn on `day`: Barbell Squat done, Plank not. Returns the session row. */
async function seedWorkoutDay(day) {
  const at = `${day} 10:00`
  const [real] = await sql`INSERT INTO workout_sessions (account_id, duration, exercise_count, completed_count, started_at, completed_at, actual_duration)
    VALUES (${A}, 45, 2, 1, ${at}::timestamp AT TIME ZONE 'Europe/Tallinn', (${at}::timestamp AT TIME ZONE 'Europe/Tallinn') + interval '47 minutes', 2820) RETURNING id`
  await sql`INSERT INTO workout_exercises (session_id, exercise_name, sets, reps, order_index, completed)
    VALUES (${real.id}, 'Barbell Squat', 3, 12, 0, true), (${real.id}, 'Plank', 3, 12, 1, false)`
  return real
}

/** Review focus 1: closed sessions at 00:30 on the 1st of this Tallinn month and at 23:30 the day before. Their days. */
async function seedMonthEdge() {
  const rows = await sql`WITH m AS (SELECT date_trunc('month', now() AT TIME ZONE 'Europe/Tallinn') AT TIME ZONE 'Europe/Tallinn' AS first)
    INSERT INTO workout_sessions (account_id, duration, exercise_count, started_at, completed_at, actual_duration)
    SELECT ${A}, 30, 5, at, at + interval '10 minutes', 600 FROM m, LATERAL (VALUES (first + interval '30 minutes'), (first - interval '30 minutes')) v(at)
    RETURNING started_at`
  return rows.map((r) => dayOf(r.started_at))
}

/** The routine cap on the screens (spec §5.6): B at 50 routines; the builder and Session's Save to Vault say so and stay. */
async function capShown(browser, width, t, B) {
  const LINE = 'You have 50 routines. Delete one to save another.'
  await sql`DELETE FROM vault_workouts WHERE account_id = ${B}`
  await sql`INSERT INTO vault_workouts (account_id, name, duration, exercises, custom, origin)
    SELECT ${B}, 'Cap ' || g, 6, '[{"name":"Plank"}]', true, 'manual' FROM generate_series(1, 50) g`
  const { ctx, page } = await newPage(browser, width)
  await signIn(page, base, 'b')
  await page.goto(`${base}/vault`)
  await page.getByRole('button', { name: 'New routine' }).click()
  const builder = page.getByRole('dialog', { name: /^(New routine|Add exercises)$/ })
  await segment(builder.getByRole('radiogroup', { name: 'Mode' }), 'Manual').click()
  if (width < 1024) await builder.getByRole('button', { name: 'Add exercises' }).click()
  await tapLibrary(builder, 'Core', 'Plank')
  if (width < 1024) await builder.getByRole('button', { name: 'Done' }).click()
  await builder.getByLabel('Name').fill('One too many')
  await builder.getByRole('button', { name: 'Save' }).click()
  ok(await seen(builder.getByText(LINE, { exact: true })) && await builder.isVisible(), t(`accounts: at 50 the builder says "${LINE}" and stays open`))
  await call(page, 'POST', '/api/session', { minutes: 30, focus: 'full-body' })
  await page.goto(`${base}/workout`)
  await page.getByRole('button', { name: 'Save to Vault' }).click()
  const [{ n }] = await sql`SELECT count(*)::int AS n FROM vault_workouts WHERE account_id = ${B}`
  ok(await seen(page.getByText(LINE, { exact: true })) && n === 50, t('accounts: at 50 Save to Vault in Session says the same line and saves nothing'), n)
  ok(page.errors.length === 0, t('accounts: no page errors at the cap'), page.errors)
  await ctx.close()
}

const flows = {
  /** The session routes (plan Task 1.6) as real calls by the test user. Once per run. */
  async api(browser, width, t) {
    if (width !== widths[0]) return
    const { ctx, page } = await newPage(browser, width)
    await signIn(page, base)
    await page.goto(`${base}/exercises`)
    await clearSessions()

    let r = await call(page, 'GET', '/api/session')
    ok(r.status === 200 && r.body === null, t('api: GET with nothing running → null'), r)
    ok((await call(page, 'POST', '/api/session', { minutes: 50, focus: 'full-body' })).status === 400, t('api: minutes other than 30, 45, 60 → 400'))
    r = await call(page, 'POST', '/api/session', { minutes: 60, focus: 'full-body' })
    const s1 = r.body
    ok(r.status === 200 && s1?.duration === 60 && s1.focus === 'full-body' && s1.exercises.length === 10 && CARDIO.includes(s1.exercises[0].exerciseName) && s1.exercises[0].minutes === 5
      && s1.exercises.slice(1).every((x) => x.id && x.sets === 3 && x.reps === 12) && s1.exercises.every((x) => !('movementPattern' in x) && !('tier' in x)),
      t('api: start 60 Full body → cardio at 5 min, then 9 at 3 × 12 with row ids; no pattern or tier on a row (Spec update 6)'), r)
    ok((await call(page, 'POST', '/api/session', { minutes: 30, focus: 'full-body' })).body?.id === s1.id, t('api: a second start returns the running one'))
    ok((await call(page, 'GET', '/api/session')).body?.id === s1.id, t('api: GET returns the running session'))

    const [, first] = s1.exercises // the squat slot
    r = await call(page, 'PATCH', `/api/session/${s1.id}/exercise/${first.id}`, { completed: true })
    ok(r.body?.completed === true, t('api: PATCH tick'), r)
    ok((await call(page, 'GET', '/api/session')).body?.exercises[1].completed === true, t('api: the tick reads back'))
    const [{ completed_count }] = await sql`SELECT completed_count FROM workout_sessions WHERE id = ${s1.id}`
    ok(completed_count === 1, t('api: completed_count kept in step'), { completed_count })

    const to = SQUATS.find((n) => !s1.exercises.some((x) => x.exerciseName === n))
    r = await call(page, 'PATCH', `/api/session/${s1.id}/exercise/${first.id}`, { swapTo: to })
    ok(r.body?.exerciseName === to && r.body.sets === 3 && r.body.reps === 12 && r.body.completed === false,
      t('api: swap keeps the session\'s 3 × 12 and unticks (finding C10)'), r)
    ok((await call(page, 'PATCH', `/api/session/${s1.id}/exercise/${first.id}`, { swapTo: 'Plank' })).status === 400, t('api: swap to another movement → 400'))

    r = await call(page, 'POST', `/api/session/${s1.id}/shuffle`)
    ok(r.status === 200 && r.body.length === 10 && r.body.every((x) => !x.completed) && r.body.slice(1).every((x) => x.sets === 3), t('api: shuffle → 10 new unticked rows'), r)
    ok((await call(page, 'GET', '/api/session')).body?.exercises.map((x) => x.id).join() === r.body.map((x) => x.id).join(), t('api: shuffle is stored'))

    r = await call(page, 'POST', `/api/session/${s1.id}/end`)
    const [{ n: left }] = await sql`SELECT (SELECT count(*) FROM workout_sessions WHERE id = ${s1.id}) + (SELECT count(*) FROM workout_exercises WHERE session_id = ${s1.id}) AS n`
    ok(r.body?.saved === false && Number(left) === 0, t('api: End under 5 min → saved false, session and exercises gone'), { r, left })

    const s2 = (await call(page, 'POST', '/api/session', { minutes: 30, focus: 'full-body' })).body
    await sql`UPDATE workout_sessions SET started_at = now() - interval '6 minutes' WHERE id = ${s2.id}`
    r = await call(page, 'POST', `/api/session/${s2.id}/end`)
    ok(r.body?.saved === true && r.body.seconds >= 360 && r.body.seconds < 400, t('api: End after 6 min → saved with its real seconds'), r)
    ok((await call(page, 'POST', `/api/session/${s2.id}/end`)).body?.seconds === r.body?.seconds, t('api: a repeated End returns the same result'))

    const [stale] = await sql`INSERT INTO workout_sessions (account_id, duration, exercise_count, started_at)
                              VALUES (${A}, 30, 0, now() - interval '4 hours') RETURNING id`
    ok((await call(page, 'GET', '/api/session')).body === null, t('api: a session open 4 h is not running any more'))
    const [closed] = await sql`SELECT actual_duration, completed_at - started_at = interval '30 minutes' AS at_plan FROM workout_sessions WHERE id = ${stale.id}`
    ok(closed.actual_duration === 1800 && closed.at_plan, t('api: 3-hour rule closed it at its planned 30 min'), closed)

    const [other] = await sql`INSERT INTO workout_sessions (account_id, duration, exercise_count) VALUES (${O}, 30, 1) RETURNING id`
    const [otherEx] = await sql`INSERT INTO workout_exercises (session_id, exercise_name, sets, reps, order_index)
                                VALUES (${other.id}, 'Plank', 3, 12, 0) RETURNING id`
    const denied = [
      await call(page, 'PATCH', `/api/session/${other.id}/exercise/${otherEx.id}`, { completed: true }),
      await call(page, 'POST', `/api/session/${other.id}/shuffle`),
      await call(page, 'POST', `/api/session/${other.id}/end`),
      await call(page, 'POST', '/api/session/not-a-uuid/end'),
    ].map((x) => x.status)
    const [untouched] = await sql`SELECT s.completed_at IS NULL AND NOT e.completed AND e.exercise_name = 'Plank' AS ok
                                  FROM workout_sessions s JOIN workout_exercises e ON e.session_id = s.id WHERE s.id = ${other.id}`
    ok(denied.every((s) => s === 404) && untouched?.ok, t('api: another user\'s session → 404 and unchanged'), { denied, untouched })

    // Vault ownership and content (Gate 1 review I4, I5): another user's row survives a delete; stored content is
    // never trusted: a non-list is a 404, not a server error, and sets and reps come from the catalog
    await clearSessions()
    // Saved-from-session fixtures (custom false) sit under Automatic, as Save to Vault and migration 0004 put them (finish review R1)
    const [otherVault] = await sql`INSERT INTO vault_workouts (account_id, name, duration, exercises, origin) VALUES (${O}, 'Other', 30, '[]', 'automatic') RETURNING id`
    await call(page, 'DELETE', '/api/vault', { id: otherVault.id })
    const [{ n: kept }] = await sql`SELECT count(*)::int AS n FROM vault_workouts WHERE id = ${otherVault.id}`
    ok(kept === 1, t('api: deleting another user\'s vault workout changes nothing'), { kept })
    const [broken] = await sql`INSERT INTO vault_workouts (account_id, name, duration, exercises, origin) VALUES (${A}, 'Broken', 30, '{"not":"a list"}', 'automatic') RETURNING id`
    r = await call(page, 'POST', '/api/session', { vaultId: broken.id })
    ok(r.status === 404, t('api: a vault workout with no usable exercises → 404, not a server error'), r.status)
    const [crafted] = await sql`INSERT INTO vault_workouts (account_id, name, duration, exercises, origin)
                                VALUES (${A}, 'Crafted', 30, '[{"name":"Plank","movementPattern":"squat","tier":"Z","sets":999,"reps":-1}, null]', 'automatic') RETURNING id`
    r = await call(page, 'POST', '/api/session', { vaultId: crafted.id })
    const plank = r.body?.exercises?.[0]
    ok(r.body?.exercises?.length === 1 && plank.sets === 3 && plank.reps === 12 && !('movementPattern' in plank) && r.body.focus === 'lower',
      t('api: a vault start takes sane sets × reps from the catalog; a core-only routine is Lower (spec §5.5)'), r)
    await clearSessions()

    // A save keeps a name, a length of 30, 45 or 60 and catalog exercises with sane sets × reps (plan Task 3.2).
    // Red on production 6 Dec: the old route stored whatever the phone sent
    const rowsBefore = await vaultCount()
    const refused = await Promise.all([
      call(page, 'POST', '/api/vault', { name: 'X', duration: 30, exercises: [{ name: 'Not in the catalog', sets: 3, reps: 12 }] }),
      call(page, 'POST', '/api/vault', { name: '  ', duration: 30, exercises: [{ name: 'Plank', sets: 3, reps: 12 }] }),
      call(page, 'POST', '/api/vault', { name: 'X', duration: 4, exercises: [{ name: 'Plank', sets: 3, reps: 12 }] }),
      call(page, 'POST', '/api/vault', { name: 'X', duration: 181, exercises: [{ name: 'Plank', sets: 3, reps: 12 }] }),
      call(page, 'POST', '/api/vault', { name: 'X', duration: 30, exercises: 'Plank' }),
    ])
    ok(refused.every((x) => x.status === 400) && (await vaultCount()) === rowsBefore,
      t('vault: a save without a name, a length of 5 to 180 or a catalog exercise → 400, nothing stored'), refused.map((x) => x.status))
    // Addendum 1: any library exercise can be saved, cardio by its minutes (a step, else 10); Phase 1 answered 400 here
    r = await call(page, 'POST', '/api/vault', { name: 'Arms and row', duration: 50, exercises: [{ name: 'Barbell Curl', sets: 3, reps: 12 }, { name: 'Rowing, Stationary', minutes: 15 }, { name: 'Running, Treadmill', minutes: 12 }] })
    const [armsRow] = r.body?.id ? await sql`SELECT exercises, custom FROM vault_workouts WHERE id = ${r.body.id}` : []
    ok(r.status === 200 && r.body.minutes === 50 && armsRow?.custom === false
      && JSON.stringify(armsRow.exercises) === '[{"name":"Barbell Curl","sets":3,"reps":12},{"name":"Rowing, Stationary","minutes":15},{"name":"Running, Treadmill","minutes":10}]',
      t('vault: a save holds library exercises and cardio minutes, any length of 5 to 180'), { status: r.status, armsRow })
    await sql`DELETE FROM vault_workouts WHERE id = ${r.body?.id ?? null}`
    r = await call(page, 'POST', '/api/vault', { name: ' Mine ', duration: 45, exercises: [{ name: 'Plank', sets: 999, reps: 0, movementPattern: 'squat', junk: 'x' }, { name: 'nope' }] })
    const [mine] = r.body?.id ? await sql`SELECT name, exercises FROM vault_workouts WHERE id = ${r.body.id}` : []
    ok(r.status === 200 && mine?.name === 'Mine' && JSON.stringify(mine.exercises) === '[{"name":"Plank","sets":3,"reps":12}]',
      t('vault: a save keeps only catalog names with sane sets × reps'), { status: r.status, mine })
    r = await call(page, 'GET', '/api/vault')
    // Finish review R10: the same save again (a retry after a lost reply, a second device) stores nothing new
    const again = await call(page, 'POST', '/api/vault', { name: 'Mine', duration: 45, exercises: [{ name: 'Plank', sets: 3, reps: 12 }] })
    const [{ n: mineRows }] = await sql`SELECT count(*)::int AS n FROM vault_workouts WHERE account_id = ${A} AND name = 'Mine'`
    ok(again.status === 200 && again.body?.id === r.body?.find?.((w) => w.name === 'Mine')?.id && mineRows === 1, t('vault: the same workout saved twice is one row (finish review R10)'), { status: again.status, mineRows })
    const listed = r.body?.find?.((w) => w.name === 'Mine')
    ok(JSON.stringify(listed?.exercises) === '[{"name":"Plank","sets":3,"reps":12}]' && listed.minutes === 45 && listed.custom === false && !('clerkUserId' in listed),
      t('vault: the list reads each workout through the catalog'), listed)
    // Finish review R11: Shuffle in a session started from the Vault gives a generated workout, so the Vault's name goes
    const fromVault = (await call(page, 'POST', '/api/session', { vaultId: listed?.id })).body
    await call(page, 'POST', `/api/session/${fromVault?.id}/shuffle`)
    r = await call(page, 'GET', '/api/session')
    ok(fromVault?.title === 'Mine' && r.body?.id === fromVault.id && r.body.title === null && r.body.focus === 'lower' && r.body.exercises.length === 7, t('api: a shuffled Vault session drops the Vault name, keeps its focus (finish review R11)'), { before: fromVault?.title, after: r.body?.title })
    await clearSessions()
    await clearVault()

    // Routines built by hand (Addendum 1, plan Task 2.3): the total, the default, sets per exercise, the limits
    await resetSettings()
    const vaultItem = async (id) => (await call(page, 'GET', '/api/vault')).body?.find?.((w) => w.id === id)
    r = await call(page, 'POST', '/api/vault', ROW_AND_LEGS)
    const legsId = r.body?.id
    let w = await vaultItem(legsId)
    ok(r.status === 200 && w?.minutes === 39 && w.isDefault && w.custom && w.exercises[0].minutes === 15 && w.exercises.slice(1).every((x) => x.sets === 3 && x.reps === 12),
      t('routines: Row and legs lists 39 min, the default, rowing 15, strength 3 × 12'), w)
    const [legsRow] = await sql`SELECT exercises FROM vault_workouts WHERE id = ${legsId ?? null}`
    ok(JSON.stringify(legsRow?.exercises) === JSON.stringify(ROW_AND_LEGS.exercises), t('routines: stored as names and cardio minutes only'), legsRow)
    // Finish review R4: SAVE again after a lost reply (the same name and list) adds no twin
    const beforeRetry = await vaultCount()
    r = await call(page, 'POST', '/api/vault', ROW_AND_LEGS)
    ok(r.status === 200 && r.body?.id === legsId && (await vaultCount()) === beforeRetry, t('routines: the same routine built twice is one row (finish review R4)'), { status: r.status, same: r.body?.id === legsId })
    await call(page, 'PUT', '/api/settings', { defaultSets: 2 })
    w = await vaultItem(legsId)
    ok(w?.minutes === 31 && w.exercises.slice(1).every((x) => x.sets === 2 && x.reps === 12), t('routines: Sets per exercise 2 → 31 min, rows 2 × 12'), w)
    // Flow 18, review focus 4: Sets changed between building and starting; the session runs at the new sets
    r = await call(page, 'POST', '/api/session', { vaultId: legsId })
    ok(r.body?.duration === 31 && r.body.exercises.slice(1).every((x) => x.sets === 2 && x.reps === 12), t('sessions: a routine started at 2 sets runs 31 min with 2 × 12 rows'), r.body)
    await clearSessions()
    await call(page, 'PUT', '/api/settings', { defaultSets: 3 })
    const upper = (await call(page, 'POST', '/api/vault', { custom: true, name: 'Upper day', exercises: [{ name: 'Pullups' }, { name: 'Barbell Curl' }] })).body
    ok(upper?.isDefault === false && (await vaultItem(legsId))?.isDefault === true, t('routines: a second routine is not the default'), upper)
    r = await call(page, 'PUT', '/api/settings', { defaultVaultId: upper?.id })
    ok(r.body?.defaultVaultId === upper?.id && (await vaultItem(upper?.id))?.isDefault && !(await vaultItem(legsId))?.isDefault, t('routines: defaultVaultId moves the default'), r.body)
    r = await call(page, 'PUT', '/api/vault', { id: upper?.id, name: 'Arms', exercises: [{ name: 'Barbell Curl' }, { name: 'Triceps Pushdown' }, { name: 'Running, Treadmill', minutes: 20 }] })
    w = await vaultItem(upper?.id)
    ok(r.status === 200 && w?.name === 'Arms' && w.exercises.map((x) => x.name).join('|') === 'Barbell Curl|Triceps Pushdown|Running, Treadmill' && w.minutes === 32,
      t('routines: EDIT changes the name, the list and the minutes'), w)

    const vaultBefore = await vaultCount()
    const notRoutines = await Promise.all([
      { name: 'X', exercises: STRENGTH.slice(0, 21).map((name) => ({ name })) },
      { name: 'X', exercises: [{ name: 'Pullups' }, { name: 'Pullups' }] },
      { name: 'X', exercises: [{ name: 'Rowing, Stationary', minutes: 12 }] },
      { name: 'X', exercises: [...CARDIO.map((name) => ({ name, minutes: 45 })), ...STRENGTH.slice(0, 8).map((name) => ({ name }))] }, // 183 min
      { name: '  ', exercises: [{ name: 'Pullups' }] },
      { name: 'X', exercises: [{ name: 'Not in the catalog' }] },
      { name: 'X', exercises: [] },
      { name: 'X', exercises: [{ name: 'Pullups', minutes: 10 }] },
      { name: 'X', exercises: [{ name: 'Rowing, Stationary' }] },
    ].map((b) => call(page, 'POST', '/api/vault', { custom: true, ...b })))
    ok(notRoutines.every((x) => x.status === 400) && (await vaultCount()) === vaultBefore,
      t('routines: 21 exercises, one twice, 12 min, over 180 min, no name, an unknown exercise, none, minutes on strength or none on cardio → 400'), notRoutines.map((x) => x.status))
    const [theirs] = await sql`INSERT INTO vault_workouts (account_id, name, duration, exercises, custom) VALUES (${O}, 'Theirs', 6, '[{"name":"Pullups"}]', true) RETURNING id`
    const notMine = [
      (await call(page, 'PUT', '/api/vault', { id: theirs.id, name: 'Mine now', exercises: [{ name: 'Pullups' }] })).status,
      (await call(page, 'PUT', '/api/settings', { defaultVaultId: theirs.id })).status,
    ]
    const [theirsAfter] = await sql`SELECT name FROM vault_workouts WHERE id = ${theirs.id}`
    ok(notMine.every((x) => x === 404) && theirsAfter?.name === 'Theirs', t('routines: another user\'s workout → 404 on EDIT and as the default, unchanged'), notMine)
    // Gate 2 review m3, red on 5a8af31 (404): a defaultVaultId that is not an id is a bad value
    r = await call(page, 'PUT', '/api/settings', { defaultVaultId: 'not-an-id' })
    ok(r.status === 400, t('routines: a defaultVaultId that is not an id → 400 (Gate 2 review m3)'), r.status)
    await call(page, 'DELETE', '/api/vault', { id: upper?.id })
    ok((await vaultItem(legsId))?.isDefault === true, t('routines: deleting the default hands it to the oldest'))
    ok((await call(page, 'PUT', '/api/vault', { id: upper?.id, name: 'Back', exercises: [{ name: 'Pullups' }] })).status === 404, t('routines: EDIT of a workout deleted elsewhere → 404 (review focus 3)'))
    const [ghost] = await sql`INSERT INTO vault_workouts (account_id, name, duration, exercises, custom) VALUES (${A}, 'Ghost', 30, '[{"name":"Gone"}]', true) RETURNING id`
    w = await vaultItem(ghost.id)
    ok(w?.exercises.length === 0 && w.minutes === 0 && (await call(page, 'POST', '/api/session', { vaultId: ghost.id })).status === 404,
      t('routines: a workout whose exercises left the catalog lists none and starts nothing'), w)
    await sql`DELETE FROM vault_workouts WHERE id = ${ghost.id}`

    // Spec update 3 (U3.5, plan Task 2.1): which list a workout sits in. POST origin 'automatic' (Create automatically) is
    // automatic, none or any other value manual; EDIT keeps it; Save to Vault is automatic; the twin check compares it
    const AUTO = { custom: true, name: 'Full body · 45 min', exercises: [{ name: 'Rowing, Stationary', minutes: 5 }, { name: 'Hack Squat' }, { name: 'Pull Through' }] }
    const [auto, plain, odd] = await Promise.all([
      { ...AUTO, origin: 'automatic' },
      { custom: true, name: 'No origin', exercises: [{ name: 'Pullups' }] },
      { custom: true, name: 'Odd origin', exercises: [{ name: 'Pullups' }], origin: 'x' },
    ].map(async (b) => (await call(page, 'POST', '/api/vault', b)).body))
    ok(auto?.origin === 'automatic' && plain?.origin === 'manual' && odd?.origin === 'manual', t('origin: POST with automatic → automatic; none or another value → manual'), [auto?.origin, plain?.origin, odd?.origin])
    const autoRows = await vaultCount()
    r = await call(page, 'POST', '/api/vault', { ...AUTO, origin: 'automatic' })
    ok(r.body?.id === auto?.id && (await vaultCount()) === autoRows, t('origin: the same automatic routine posted twice is one row (review focus 3)'), { same: r.body?.id === auto?.id })
    const byHand = (await call(page, 'POST', '/api/vault', AUTO)).body
    ok(byHand?.origin === 'manual' && byHand.id !== auto?.id && (await vaultCount()) === autoRows + 1, t('origin: the same name and list built by hand is a manual row of its own'), byHand)
    r = await call(page, 'PUT', '/api/vault', { id: auto?.id, name: 'Full body, mine', exercises: [{ name: 'Hack Squat' }], origin: 'manual' })
    const [autoAfter] = await sql`SELECT origin FROM vault_workouts WHERE id = ${auto?.id ?? null}`
    ok(r.body?.origin === 'automatic' && r.body.name === 'Full body, mine' && autoAfter?.origin === 'automatic', t('origin: EDIT with origin manual changes the routine, not its list'), { body: r.body?.origin, row: autoAfter })
    const saved = (await call(page, 'POST', '/api/vault', { name: 'Full body · 30 min', duration: 30, exercises: [{ name: 'Plank', sets: 3, reps: 12 }] })).body
    const everyRow = (await call(page, 'GET', '/api/vault')).body
    ok(saved?.origin === 'automatic' && saved.custom === false && everyRow?.length === autoRows + 2 && everyRow.every((x) => ['manual', 'automatic'].includes(x.origin)),
      t('origin: Save to Vault → automatic (review focus 2); GET lists origin on every row'), { saved: saved?.origin, listed: everyRow?.map?.((x) => x.origin) })
    await sql`DELETE FROM vault_workouts WHERE id = ANY(${[auto, plain, odd, byHand, saved].map((x) => x?.id).filter(Boolean)})`
    // Migration 0004's backfill (review focus 2): no workout saved from a session sits under Manual. A production data
    // check (finish review R4, STACK.md): every row but this suite's own fixtures, counted only, never read or changed
    const [{ n: leftManual }] = await sql`SELECT count(*)::int AS n FROM vault_workouts WHERE custom = false AND origin = 'manual' AND account_id NOT IN (${A}, ${O})`
    ok(leftManual === 0, t('origin: no saved-from-session workout sits under Manual (migration 0004\'s backfill)'), { leftManual })

    // Review focus 5: a workout saved before this build lists and starts as before; EDIT makes it a built routine. Saved
    // from a session, so migration 0004 put it under Automatic
    const [old] = await sql`INSERT INTO vault_workouts (account_id, name, duration, exercises, origin) VALUES
      (${A}, 'Full body · 60 min', 60, '[{"name":"Barbell Squat","sets":4,"reps":10},{"name":"Plank","sets":4,"reps":10}]', 'automatic') RETURNING id`
    await call(page, 'PUT', '/api/settings', { defaultSets: 2 })
    w = await vaultItem(old.id)
    const oldStart = (await call(page, 'POST', '/api/session', { vaultId: old.id })).body
    ok(w?.custom === false && w.minutes === 60 && w.exercises.every((x) => x.sets === 4 && x.reps === 10) && oldStart?.duration === 60 && oldStart.exercises.every((x) => x.sets === 4 && x.minutes === null),
      t('routines: a saved workout keeps its 60 min and 4 × 10 whatever Sets per exercise says (review focus 5)'), { w, oldStart })
    await clearSessions()
    r = await call(page, 'PUT', '/api/vault', { id: old.id, name: 'Full body · 60 min', exercises: [{ name: 'Barbell Squat' }, { name: 'Plank' }] })
    ok(r.body?.custom === true && r.body.minutes === 8 && r.body.exercises.every((x) => x.sets === 2 && x.reps === 12), t('routines: EDIT makes it a built routine at Settings\' sets'), r.body)
    await sql`DELETE FROM vault_workouts WHERE id = ${old.id}`
    await call(page, 'PUT', '/api/settings', { defaultSets: 3 })

    // Sessions holding cardio and library exercises (plan Task 2.4)
    const s3 = (await call(page, 'POST', '/api/session', { vaultId: legsId })).body
    const rowing = s3?.exercises?.[0]
    ok(s3?.duration === 39 && s3.title === 'Row and legs' && rowing?.exerciseName === 'Rowing, Stationary' && rowing.minutes === 15 && rowing.sets === null && rowing.reps === null
      && s3.exercises.slice(1).every((x) => x.sets === 3 && x.reps === 12 && x.minutes === null), t('sessions: Row and legs starts at 39 min, rowing 15, strength 3 × 12'), s3)
    ok(s3?.focus === 'lower', t('sessions: a routine of legs starts with focus Lower (spec §5.5)'), s3?.focus)
    // The same rows saved from this session count as saved: the Vault already holds them under that name (A1.4.6)
    const routinesNow = await vaultCount()
    r = await call(page, 'POST', '/api/vault', { name: 'Row and legs', duration: 39, exercises: s3?.exercises.map((x) => (x.minutes ? { name: x.exerciseName, minutes: x.minutes } : { name: x.exerciseName, sets: x.sets, reps: x.reps })) })
    ok(r.body?.id === legsId && (await vaultCount()) === routinesNow, t('sessions: Save to Vault of a routine\'s own session adds nothing'), r.body?.id)
    r = await call(page, 'PATCH', `/api/session/${s3?.id}/exercise/${rowing?.id}`, { swapTo: 'Bicycling, Stationary' })
    ok(r.body?.exerciseName === 'Bicycling, Stationary' && r.body.minutes === 15 && r.body.sets === null, t('sessions: rowing swaps to the bike at 15 min'), r.body)
    ok((await call(page, 'PATCH', `/api/session/${s3?.id}/exercise/${rowing?.id}`, { swapTo: 'Pullups' })).status === 400, t('sessions: cardio never swaps to strength'))
    await call(page, 'PUT', '/api/settings', { defaultSets: 1 })
    r = await call(page, 'GET', '/api/session')
    ok(r.body?.duration === 39 && r.body.exercises.slice(1).every((x) => x.sets === 3), t('sessions: Sets per exercise changed mid-session leaves the rows (review focus 4)'), r.body?.exercises)
    await call(page, 'PUT', '/api/settings', { defaultSets: 3 })
    await sql`UPDATE workout_sessions SET started_at = now() - interval '6 minutes' WHERE id = ${s3?.id ?? null}`
    await call(page, 'POST', `/api/session/${s3?.id}/end`)
    r = await call(page, 'GET', `/api/visits/${dayOf(new Date(Date.now() - 6 * 60e3))}`)
    const dayRow = r.body?.sessions?.find((x) => x.title === 'Row and legs')?.exercises?.[0]
    ok(dayRow?.exerciseName === 'Bicycling, Stationary' && dayRow.minutes === 15 && dayRow.sets === null, t('sessions: the day lists the cardio row with its minutes'), dayRow)
    await clearSessions()

    const curls = (await call(page, 'POST', '/api/vault', { custom: true, name: 'Curls', exercises: [{ name: 'Barbell Curl' }] })).body
    const s4 = (await call(page, 'POST', '/api/session', { vaultId: curls?.id })).body
    const curl = s4?.exercises?.[0]
    r = await call(page, 'PATCH', `/api/session/${s4?.id}/exercise/${curl?.id}`, { swapTo: 'Hammer Curls' })
    ok(r.body?.exerciseName === 'Hammer Curls' && r.body.sets === 3 && r.body.reps === 12, t('sessions: Barbell Curl swaps to Hammer Curls, 3 × 12 kept'), r.body)
    ok((await call(page, 'PATCH', `/api/session/${s4?.id}/exercise/${curl?.id}`, { swapTo: 'Barbell Squat' })).status === 400, t('sessions: a curl never swaps to a squat'))
    await clearSessions()
    const kb = (await call(page, 'POST', '/api/session', { minutes: 45, focus: 'kettlebell' })).body
    const hinge = kb?.exercises?.find((x) => getExerciseByName(x.exerciseName)?.pattern === 'hinge')
    const otherHinge = ['Two-Arm Kettlebell Swings', 'One-Arm Kettlebell Swings', 'Kettlebell One-Legged Deadlift'].find((n) => !kb?.exercises?.some((x) => x.exerciseName === n))
    const toRdl = await call(page, 'PATCH', `/api/session/${kb?.id}/exercise/${hinge?.id}`, { swapTo: 'Romanian Deadlift' })
    const toBell = await call(page, 'PATCH', `/api/session/${kb?.id}/exercise/${hinge?.id}`, { swapTo: otherHinge })
    ok(toRdl.status === 400 && toBell.status === 200, t('sessions: in a Kettlebell session a hinge swaps to a kettlebell hinge, never Romanian Deadlift (tenet 34)'), [hinge?.exerciseName, otherHinge, toRdl.status, toBell.status])
    await clearSessions()
    const fb = (await call(page, 'POST', '/api/vault', { custom: true, name: 'Swing day', exercises: [{ name: 'Two-Arm Kettlebell Swings' }, { name: 'Pullups' }] })).body
    const fbStart = (await call(page, 'POST', '/api/session', { vaultId: fb?.id })).body
    const swing = fbStart?.exercises?.[0]
    ok(fbStart?.focus === 'full-body' && (await call(page, 'PATCH', `/api/session/${fbStart?.id}/exercise/${swing?.id}`, { swapTo: 'Romanian Deadlift' })).status === 200,
      t('sessions: in a Full body session a swing swaps to Romanian Deadlift (tenet 34)'), fbStart?.focus)
    await sql`DELETE FROM vault_workouts WHERE id = ${fb?.id ?? null}`
    await clearSessions()
    const long = (await call(page, 'POST', '/api/vault', { custom: true, name: 'Long', exercises: [{ name: 'Rowing, Stationary', minutes: 45 }, { name: 'Running, Treadmill', minutes: 45 }, ...STRENGTH.slice(0, 15).map((name) => ({ name }))] })).body
    ok(long?.minutes === 180, t('routines: a total of exactly 180 min is allowed'), long?.minutes)
    const s5 = (await call(page, 'POST', '/api/session', { vaultId: long?.id })).body
    await sql`UPDATE workout_sessions SET started_at = now() - interval '4 hours' WHERE id = ${s5?.id ?? null}`
    ok((await call(page, 'GET', '/api/session')).body === null, t('sessions: a 180-min routine open 4 h is not running any more'))
    const [closed180] = await sql`SELECT actual_duration, completed_at - started_at = interval '180 minutes' AS at_plan FROM workout_sessions WHERE id = ${s5?.id ?? null}`
    ok(closed180?.actual_duration === 10800 && closed180.at_plan, t('sessions: the 3-hour rule closes it at its 180 min'), closed180)
    await clearSessions()
    // Gate 2 review I1, red on 5a8af31: a routine saved at 1 set (169 min) reads 237 min at 3 sets; its session still
    // runs at most 180 min, so the forgotten-End rule closes it 3 hours in, not 237 minutes after its start
    await call(page, 'PUT', '/api/settings', { defaultSets: 1 })
    const big = (await call(page, 'POST', '/api/vault', { custom: true, name: 'Big', exercises: [...CARDIO.map((name) => ({ name, minutes: 45 })), ...STRENGTH.slice(0, 17).map((name) => ({ name }))] })).body
    await call(page, 'PUT', '/api/settings', { defaultSets: 3 })
    const s6 = (await call(page, 'POST', '/api/session', { vaultId: big?.id })).body
    ok(big?.minutes === 169 && s6?.duration === 180, t('sessions: a routine read past 180 min starts at 180 (Gate 2 review I1)'), { built: big?.minutes, started: s6?.duration })
    await sql`UPDATE workout_sessions SET started_at = now() - interval '4 hours' WHERE id = ${s6?.id ?? null}`
    await call(page, 'GET', '/api/session')
    const [closedBig] = await sql`SELECT actual_duration, completed_at - started_at = interval '180 minutes' AS at_plan FROM workout_sessions WHERE id = ${s6?.id ?? null}`
    ok(closedBig?.actual_duration === 10800 && closedBig.at_plan, t('sessions: left running, it closes at 180 min (Gate 2 review I1)'), closedBig)
    await clearSessions()
    // Gate 2 review m1, red on 5a8af31 (400): Save to Vault from a 2-minute routine's own session counts as saved
    await call(page, 'PUT', '/api/settings', { defaultSets: 1 })
    const tiny = (await call(page, 'POST', '/api/vault', { custom: true, name: 'Tiny', exercises: [{ name: 'Pullups' }] })).body
    const s7 = (await call(page, 'POST', '/api/session', { vaultId: tiny?.id })).body
    r = await call(page, 'POST', '/api/vault', { name: 'Tiny', duration: s7?.duration, exercises: [{ name: 'Pullups', sets: 1, reps: 12 }] })
    ok(s7?.duration === 2 && r.status === 200 && r.body?.id === tiny?.id, t('sessions: Save to Vault of a 2-min routine\'s own session counts as saved (Gate 2 review m1)'), { duration: s7?.duration, status: r.status })
    // Finish review R5: left running 3 hours, a session planned under 5 min still closes as a visit, at 5 min
    await sql`UPDATE workout_sessions SET started_at = now() - interval '4 hours' WHERE id = ${s7?.id ?? null}`
    await call(page, 'GET', '/api/session')
    const [closedTiny] = await sql`SELECT actual_duration, completed_at - started_at = interval '5 minutes' AS at_five FROM workout_sessions WHERE id = ${s7?.id ?? null}`
    ok(closedTiny?.actual_duration === 300 && closedTiny.at_five, t('sessions: a 2-min routine left running closes at 5 min, still a visit (finish review R5)'), closedTiny)
    await call(page, 'PUT', '/api/settings', { defaultSets: 3 })
    await clearSessions()
    await clearVault()
    await resetSettings()

    // Finish review R12: a hand-added visit has no exercises and is not one of the two workouts a new one rotates away from
    for (const [daysAgo, name] of [[3, 'Barbell Squat'], [2, 'Goblet Squat']]) {
      const [w] = await sql`INSERT INTO workout_sessions (account_id, duration, exercise_count, started_at, completed_at, actual_duration)
        VALUES (${A}, 30, 1, now() - make_interval(days => ${daysAgo}), now() - make_interval(days => ${daysAgo}) + interval '30 minutes', 1800) RETURNING id`
      await sql`INSERT INTO workout_exercises (session_id, exercise_name, sets, reps, order_index) VALUES (${w.id}, ${name}, 3, 12, 0)`
    }
    await sql`INSERT INTO workout_sessions (account_id, duration, exercise_count, started_at, completed_at, actual_duration, source)
      VALUES (${A}, 45, 0, now() - interval '1 day', now() - interval '1 day' + interval '45 minutes', 2700, 'manual')`
    r = await call(page, 'POST', '/api/session', { minutes: 30, focus: 'full-body' })
    const squat = r.body?.exercises?.[1]?.exerciseName
    ok(getExerciseByName(squat)?.pattern === 'squat' && !['Barbell Squat', 'Goblet Squat'].includes(squat), t('api: a new workout rotates away from the last two workouts, a hand-added visit between or not (finish review R12)'), squat)
    await clearSessions()

    // Spec update 6 (tenets 31 to 34): every focus at 45 and its shuffle hand out cardio, then compound exercises of the
    // focus's tabs in its order; the session stores its focus and Shuffle keeps it
    for (const focus of FOCUS_IDS) {
      const s = (await call(page, 'POST', '/api/session', { minutes: 45, focus })).body
      const shuffled = (await call(page, 'POST', `/api/session/${s?.id}/shuffle`)).body
      const stored = (await call(page, 'GET', '/api/session')).body
      for (const [when, rows] of [['start', s?.exercises], ['shuffle', shuffled]]) {
        const names = (Array.isArray(rows) ? rows : []).map((x) => x.exerciseName)
        const strength = names.slice(1).map(getExerciseByName)
        ok(names.length === 7 && CARDIO.includes(names[0]) && strength.every((x) => x?.mechanic === 'compound' && FOCUSES[focus].tabs.includes(x.tab))
          && strength.map((x) => x?.pattern).join() === FOCUSES[focus].order.slice(0, 6).join(), t(`api: ${focus} 45 (${when}) → cardio, then 6 compound exercises of its tabs in its order`), names)
      }
      ok(s?.focus === focus && stored?.focus === focus, t(`api: a ${focus} session stores its focus and Shuffle keeps it`), [s?.focus, stored?.focus])
      await call(page, 'POST', `/api/session/${s?.id}/end`)
    }
    const refusedFocus = await call(page, 'POST', '/api/session', { minutes: 45, focus: 'nope' })
    ok(refusedFocus.status === 400 && (await storedRows()).length === 0, t('api: a timed start with an unknown focus → 400, nothing started'), refusedFocus.status)
    // Gate 2 review I1: a Train still on the old build sends no focus; it starts Full body
    const noFocus = await call(page, 'POST', '/api/session', { minutes: 45 })
    ok(noFocus.status === 200 && noFocus.body?.focus === 'full-body', t('api: a timed start without a focus (the old build) starts Full body (review I1)'), noFocus.body?.focus)
    await clearSessions()
    // A gym without kettlebells (review focus 1): a planted gym with Keila Vesiveski's stations but the kettlebells.
    // Finish review R1: planted and removed in try/finally (cleanup() also drops it at the run's start and end)
    const startedBells = (await call(page, 'POST', '/api/session', { minutes: 45, focus: 'kettlebell' })).body // at Vesiveski, before the move
    const [bare] = await sql`INSERT INTO gyms (slug, kind, name, stations, sort) SELECT 'suite-no-kettlebells', 'generic', 'Suite gym', array_remove(stations, 'kettlebells'), 999
      FROM gyms WHERE slug = 'keila-vesiveski' RETURNING id`
    try {
      await sql`UPDATE accounts SET gym_id = ${bare.id} WHERE id = ${A}`
      // Finish review R2 (red on 13f6629: Shuffle replaced the workout with the cardio opener alone)
      const rowsBefore = (await storedRows()).map((x) => x.name)
      const lonely = await call(page, 'POST', `/api/session/${startedBells?.id}/shuffle`)
      const rowsAfter = (await storedRows()).map((x) => x.name)
      ok(lonely.status === 404 && same(rowsAfter, rowsBefore) && rowsBefore.length === 7,
        t('api: Shuffle of a Kettlebell session at a gym without kettlebells is refused; the workout stays (finish review R2)'), { status: lonely.status, rows: rowsAfter.length })
      await clearSessions()
      const noBells = await call(page, 'POST', '/api/session', { minutes: 45, focus: 'kettlebell' })
      ok(noBells.status === 400 && (await storedRows()).length === 0, t('api: Kettlebell at a gym without kettlebells → 400, nothing started'), noBells)
      await page.goto(`${base}/train`)
      const focusNames = await focusPicker(page).locator('label').allInnerTexts()
      ok(focusNames.join() === 'Full body,Upper,Lower', t('train: at a gym without kettlebells the focus row has three values'), focusNames)
    } finally {
      await sql`UPDATE accounts SET gym_id = (SELECT id FROM gyms WHERE slug = 'keila-vesiveski') WHERE id = ${A}`
      await sql`DELETE FROM gyms WHERE id = ${bare.id}`
      await clearSessions()
    }
    // A routine of kettlebell exercises starts as Kettlebell; its shuffle stays in the tab
    const bellsRoutine = (await call(page, 'POST', '/api/vault', { custom: true, name: 'Bells', exercises: [{ name: 'Rowing, Stationary', minutes: 5 }, { name: 'Goblet Squat' }, { name: 'Kettlebell Thruster' }] })).body
    const bells = (await call(page, 'POST', '/api/session', { vaultId: bellsRoutine?.id })).body
    const bellsShuffled = (await call(page, 'POST', `/api/session/${bells?.id}/shuffle`)).body
    ok(bells?.focus === 'kettlebell' && Array.isArray(bellsShuffled) && bellsShuffled.slice(1).every((x) => getExerciseByName(x.exerciseName)?.tab === 'kettlebell'),
      t('api: a routine of kettlebell exercises starts with focus Kettlebell; its shuffle stays in Kettlebell'), { focus: bells?.focus, shuffled: bellsShuffled?.map?.((x) => x.exerciseName) })
    // Finish review R3 (red on 13f6629: the shuffled session kept the routine's 17 min, titled Kettlebell · 17 min)
    const [{ duration: bellsLength }] = await sql`SELECT duration FROM workout_sessions WHERE id = ${bells?.id ?? null}`
    ok([30, 45, 60].includes(bellsLength), t('api: a shuffled routine session takes a length of 30, 45 or 60 (finish review R3)'), bellsLength)
    await sql`DELETE FROM vault_workouts WHERE id = ${bellsRoutine?.id ?? null}`
    await clearSessions()

    // Two starts at once (a double tap, two devices): one session, both get it
    const [a, b] = await Promise.all([call(page, 'POST', '/api/session', { minutes: 30, focus: 'full-body' }), call(page, 'POST', '/api/session', { minutes: 45, focus: 'full-body' })])
    const [{ n: runningNow }] = await sql`SELECT count(*)::int AS n FROM workout_sessions WHERE account_id = ${A} AND completed_at IS NULL`
    ok(a.status === 200 && b.status === 200 && a.body?.id === b.body?.id && runningNow === 1, t('api: two starts at once → one running session'), { a: a.status, b: b.status, runningNow })

    // Visit routes (plan Task 2.1): add by hand, read, 409, remove; review focus 1 (month edge) and 5 (cascade)
    await clearSessions()
    const today = todayIn()
    const day = addDays(today, -3)
    const month = day.slice(0, 7)
    const bad = [
      (await call(page, 'GET', '/api/visits?month=2026-13')).status,
      (await call(page, 'GET', '/api/visits/2026-02-30')).status,
      (await call(page, 'POST', `/api/visits/${addDays(today, 1)}`)).status,
    ]
    ok(bad.every((x) => x === 400), t('visits: a bad month, a bad day and a future day → 400'), bad)
    ok((await call(page, 'POST', `/api/visits/${day}`)).body?.ok === true, t('visits: POST a past day → ok'))
    r = await call(page, 'GET', `/api/visits?month=${month}`)
    ok(r.body?.month === month && r.body.days.includes(day) && r.body.visits === r.body.days.length, t('visits: the month lists it'), r.body)
    const [manual] = await sql`SELECT source, duration, actual_duration, exercise_count, completed_at - started_at = interval '45 minutes' AS len,
      to_char(started_at AT TIME ZONE 'Europe/Tallinn', 'YYYY-MM-DD HH24:MI') AS at FROM workout_sessions WHERE account_id = ${A}`
    ok(manual?.source === 'manual' && manual.actual_duration === 2700 && manual.duration === 45 && manual.exercise_count === 0 && manual.len && manual.at === `${day} 12:00`,
      t('visits: stored as 45 min from 12:00 Tallinn, source manual'), manual)
    ok((await call(page, 'POST', `/api/visits/${day}`)).status === 409, t('visits: POST again → 409'))
    r = await call(page, 'GET', `/api/visits/${day}`)
    ok(r.body?.visit === true && r.body.minutes === 45 && r.body.source === 'manual' && r.body.sessions.length === 1 && r.body.sessions[0].exercises.length === 0,
      t('visits: the day reads 45 min, added by hand'), r.body)
    ok((await call(page, 'DELETE', `/api/visits/${day}`)).body?.ok === true, t('visits: DELETE → ok'))
    r = await call(page, 'GET', `/api/visits?month=${month}`)
    ok(r.body && !r.body.days.includes(day), t('visits: the day is gone from the month'), r.body)
    ok((await call(page, 'GET', `/api/visits/${day}`)).body?.visit === false, t('visits: the day reads no visit'))

    const twice = await Promise.all([call(page, 'POST', `/api/visits/${day}`), call(page, 'POST', `/api/visits/${day}`)])
    const [{ n: added }] = await sql`SELECT count(*)::int AS n FROM workout_sessions WHERE account_id = ${A}`
    const statuses = twice.map((x) => x.status).sort().join()
    ok(added === 1 && statuses === '200,409', t('visits: two adds at once → one visit'), { added, statuses })
    await clearSessions()

    // A day holding a real workout (47 min, 1 of 2 done) and another user's session that day
    const real = await seedWorkoutDay(day)
    const at = `${day} 10:00`
    const [others] = await sql`INSERT INTO workout_sessions (account_id, duration, exercise_count, started_at, completed_at, actual_duration)
      VALUES (${O}, 30, 0, ${at}::timestamp AT TIME ZONE 'Europe/Tallinn', (${at}::timestamp AT TIME ZONE 'Europe/Tallinn') + interval '30 minutes', 1800) RETURNING id`
    r = await call(page, 'GET', `/api/visits/${day}`)
    const ex = r.body?.sessions?.[0]?.exercises
    ok(r.body?.minutes === 47 && r.body.source === 'workout' && r.body.sessions.length === 1 && ex?.length === 2 && ex[0].completed && !ex[1].completed,
      t('visits: a workout day reads 47 min and its exercises done or not (not another user\'s session)'), r.body)
    ok((await call(page, 'POST', `/api/visits/${day}`)).status === 409, t('visits: a day with a workout gets no hand-added visit'))
    await call(page, 'DELETE', `/api/visits/${day}`)
    const [gone] = await sql`SELECT (SELECT count(*)::int FROM workout_sessions WHERE id = ${real.id}) AS s,
      (SELECT count(*)::int FROM workout_exercises WHERE session_id = ${real.id}) AS e, (SELECT count(*)::int FROM workout_sessions WHERE id = ${others.id}) AS other`
    ok(gone.s === 0 && gone.e === 0 && gone.other === 1, t('visits: DELETE removes the session and its exercises (focus 5), not another user\'s'), gone)

    // A session left running 4 h reads at its planned 30 min (the sweep runs first)
    const [stale4] = await sql`INSERT INTO workout_sessions (account_id, duration, exercise_count, started_at) VALUES (${A}, 30, 0, now() - interval '4 hours') RETURNING started_at`
    r = await call(page, 'GET', `/api/visits/${dayOf(stale4.started_at)}`)
    ok(r.body?.minutes === 30, t('visits: a session left running 4 h counts its planned 30 min'), r.body)
    await clearSessions()

    // Month edge (review focus 1): 00:30 on the 1st is this month's, 23:30 the day before is last month's
    const [firstDay, lastOfPrev] = await seedMonthEdge()
    const thisMonth = today.slice(0, 7)
    const [cur, prev] = await Promise.all([call(page, 'GET', `/api/visits?month=${thisMonth}`), call(page, 'GET', `/api/visits?month=${addMonths(thisMonth, -1)}`)])
    ok(cur.body?.days.includes(firstDay) && !cur.body.days.includes(lastOfPrev) && prev.body?.days.includes(lastOfPrev) && !prev.body.days.includes(firstDay),
      t('visits: the month edge falls on Tallinn days'), { firstDay, lastOfPrev, cur: cur.body, prev: prev.body })
    await clearSessions()

    ok(page.errors.length === 0, t('api: no page errors'), page.errors)
    await ctx.close()
    await clearSessions()
  },

  /** Bugs from the 6 Dec review (spec Appendix C 1, 3, 4): red on the old code, green after the rebuild. */
  async regression(browser, width, t) {
    const { ctx, page } = await newPage(browser, width)
    await page.clock.install()
    await signIn(page, base)
    await startSession(page, 30)

    // (a) A sleeping phone: time jumps 2 min while timers hold; the clock must show the real time since Start.
    await page.clock.fastForward('02:00')
    await page.waitForTimeout(1500)
    const elapsed = await shownElapsed(page, 30)
    ok(elapsed + SKEW >= 120 && elapsed < 140, t('(a) clock shows the real time after the screen wakes'), { elapsed, SKEW })

    // (b) A tick is stored on the server.
    await tickButton(page, 0).click()
    await page.waitForTimeout(2000)
    const [{ n }] = await sql`SELECT count(*)::int AS n FROM workout_exercises e JOIN workout_sessions s ON s.id = e.session_id
                              WHERE s.account_id = ${A} AND s.completed_at IS NULL AND e.completed`
    ok(n === 1, t('(b) the tick is stored on the server'), { storedTicks: n })

    // (c) iOS closes the app: a new page in the same browser returns to the running session.
    const reopened = await ctx.newPage()
    await page.close()
    await reopened.goto(`${base}/`)
    await reopened.waitForLoadState('networkidle')
    ok(/\/workout/.test(reopened.url()), t('(c) reopening the app returns to the running session'), reopened.url())
    await snap(reopened, `w${width}-regression-reopened.png`)

    // Finish review R8: iOS resumes the home-screen app the next day; a screen read on the server must read itself again
    await clearSessions()
    await reopened.goto(`${base}/progress`)
    await reopened.waitForLoadState('networkidle')
    let reread = false
    reopened.on('request', (req) => { if (req.url().includes('/progress?_rsc=')) reread = true })
    await reopened.clock.fastForward('24:00:00')
    await reopened.evaluate(() => document.dispatchEvent(new Event('visibilitychange')))
    ok(await until(() => reread, 6000), t('the app resumed the next day reads its screen again (finish review R8)'))
    await ctx.close()
    await clearSessions()
  },

  /** Train (spec 4.2, flows 5, 9; plan Task 1.8; review focus 2: two devices). */
  async train(browser, width, t) {
    const { ctx, page } = await newPage(browser, width)
    await signIn(page, base)
    await clearSessions()
    await page.goto(`${base}/train`)
    const month = formatMonth(todayIn().slice(0, 7))
    ok(await seen(page.getByText(`${month}: 0 visits`)), t(`train: no sessions → "${month}: 0 visits"`))
    ok((await page.getByText('Last session').count()) === 0, t('train: no sessions → no last-session row'))
    await snap(page, `w${width}-train-empty.png`)

    // Finish review R14: one exercise is "1 exercise"
    await sql`INSERT INTO workout_sessions (account_id, duration, exercise_count, started_at, completed_at, actual_duration, title)
              VALUES (${A}, 30, 1, now() - interval '20 minutes', now() - interval '10 minutes', 600, 'One lift')`
    await page.reload()
    ok(await seen(page.getByText(/· 10 min · 1 exercise$/)), t('train: a one-exercise session reads "1 exercise" (finish review R14)'))
    await clearSessions()

    // Two counted sessions (5 min or more) and one too short: the month line counts days, not sessions.
    // Plus the Tallinn month edge (review focus 1): 00:30 on the 1st counts in this month (22:30 UTC the day before),
    // 23:30 on the last day of last month does not.
    const seeded = await sql`INSERT INTO workout_sessions (account_id, duration, exercise_count, started_at, completed_at, actual_duration) VALUES
      (${A}, 30, 5, now() - interval '50 minutes', now() - interval '40 minutes', 600),
      (${A}, 45, 6, now() - interval '30 minutes', now() - interval '10 minutes', 1200),
      (${A}, 30, 5, now() - interval '9 minutes', now() - interval '7 minutes', 100) RETURNING started_at`
    const thisMonth = todayIn().slice(0, 7)
    const counted = [...[seeded[0], seeded[1]].map((r) => dayOf(r.started_at)), ...(await seedMonthEdge())]
    ok(counted[2].endsWith('-01') && counted[2].startsWith(thisMonth) && !counted[3].startsWith(thisMonth), t('train: edge sessions sit either side of the Tallinn month start'), counted)
    const visits = new Set(counted.filter((d) => d.startsWith(thisMonth))).size
    await page.reload()
    ok(await seen(page.getByText(`${month}: ${visits} ${visits === 1 ? 'visit' : 'visits'}`)), t('train: the month line counts visit days'), { visits })
    ok(await seen(page.getByText(`${formatDay(dayOf(seeded[1].started_at))} · 20 min · 6 exercises`)), t('train: last session row (the short one does not count)'))
    await sql`INSERT INTO workout_sessions (account_id, duration, exercise_count, started_at, completed_at, actual_duration, source)
              VALUES (${A}, 45, 0, now() - interval '3 minutes', now() + interval '42 minutes', 2700, 'manual')`
    await page.reload()
    ok(await seen(page.getByText(/· 45 min · added by hand$/)), t('train: a hand-added visit reads "added by hand"'))
    await snap(page, `w${width}-train.png`)

    // The last-session row opens its day's sheet in Progress (spec 4.2)
    await page.getByText('Last session').click()
    await page.waitForURL(/\/progress\?day=/)
    ok(await seen(sheet(page).getByRole('heading', { name: formatDay(todayIn(), true) })) && await seen(sheet(page).getByText('Added by hand')),
      t('train: the last-session row opens its day in Progress'), page.url())
    // Gate 2 review I4: remove that visit, then Back: Train must not show the old month line
    await sheet(page).getByRole('button', { name: 'Remove visit' }).click()
    await sheet(page).getByRole('button', { name: 'Remove', exact: true }).click()
    await sheetClosed(page)
    const left = (await call(page, 'GET', `/api/visits?month=${thisMonth}`)).body?.visits
    await page.goBack()
    ok(await seen(page.getByText(`${month}: ${left} ${left === 1 ? 'visit' : 'visits'}`)), t('Back to Train after REMOVE shows the new month line (review I4)'), { left })
    await page.goto(`${base}/train`)

    const spots = await trainSpots(page)
    await ctx.setOffline(true)
    await page.getByRole('button', { name: 'Start session' }).click()
    ok(await seen(page.getByText('Couldn\'t start. Check your connection.')), t('train: START offline → the connection error'))
    // Output critic, 22 Dec 2026, finding 1: on the phone START is in the lower half; what shows under it never moves it
    if (width < 1024) ok(spots[1] > 812 / 2 && (await trainSpots(page)).join() === spots.join(), t('train: START sits in the lower half and a failed start moves nothing'), [spots, await trainSpots(page)])
    await backOnline(ctx, page)

    if (width === widths[0]) {
      // Finish review R3: a connection that stalls (no answer, no failure) gives up after 10 s and says so
      await page.reload()
      await page.route('**/api/session', (route) => (route.request().method() === 'POST' ? new Promise((r) => setTimeout(r, 20000)).then(() => route.abort().catch(() => {})) : route.continue()))
      await page.getByRole('button', { name: 'Start session' }).click()
      ok(await seen(page.getByText('Couldn\'t start. Check your connection.'), 15000) && await page.getByRole('button', { name: 'Start session' }).isEnabled(),
        t('train: START on a stalled connection gives up and shows the error (finish review R3)'))
      await page.unrouteAll({ behavior: 'ignoreErrors' })
      await page.reload()
    }

    // Finish review R2: an unknown address is a page of the app with a way back, not the framework's stock page
    const unknown = await page.goto(`${base}/no-such-page`)
    ok(unknown.status() === 404 && await seen(page.getByRole('heading', { name: 'Page not found' })) && await seen(page.getByRole('img', { name: 'GymPal 24/7' })), t('an unknown address shows the app\'s own page (finish review R2)'))
    await page.getByRole('link', { name: 'Go to Train' }).click().catch(() => {})
    ok(await until(() => /\/train$/.test(page.url()), 5000), t('the not-found page leads back to Train'), page.url())
    await page.goto(`${base}/train`)

    await startSession(page, 30)
    ok(/^(30:00|29:5\d)$/.test(await clockText(page).innerText()), t('train: START SESSION opens Session at 30:00'))
    await page.goto(`${base}/train`)
    ok(/\/workout/.test(page.url()), t('train: with a session running, Train opens Session'), page.url())
    const { ctx: phone, page: second } = await newPage(browser, 375)
    await signIn(second, base)
    await second.goto(`${base}/`)
    await second.getByRole('checkbox').first().waitFor().catch(() => {})
    ok(/\/workout/.test(second.url()) && (await exerciseNames(second))[0] === (await exerciseNames(page))[0], t('train: a second device opens the same running session'))
    await phone.close()
    await endSession(page)

    // Custom (A1.4.5, flows 14, 15, 16, 19; plan Task 3.1): the default workout of the Vault, or the way to build one
    await clearVault()
    await resetSettings()
    await page.goto(`${base}/train`)
    const picker = lengthPicker(page)
    const custom = segment(picker, 'Custom')
    ok((await picker.locator('label').allInnerTexts()).join() === '30 min,45 min,60 min,Custom' && await fitsOneRow(picker),
      t('train: 30 min | 45 min | 60 min | Custom fit one row'), await picker.locator('label').allInnerTexts())
    await custom.click()
    const build = page.getByRole('link', { name: 'Build a routine' })
    ok(await seen(page.getByText('No routine yet.', { exact: true })) && await seen(build) && (await page.getByRole('button', { name: 'Start session' }).count()) === 0,
      t('train: Custom on an empty Vault → "No routine yet." and BUILD A ROUTINE'))
    await snap(page, `w${width}-train-custom-empty.png`)
    await build.click()
    ok(await until(() => /\/vault\?open=new$/.test(page.url())) && await seen(sheet(page).getByRole('heading', { name: 'New routine' })), t('train: BUILD A ROUTINE opens the Vault with the builder'), page.url())
    await page.keyboard.press('Escape')
    await sheetClosed(page)
    // Finish review (unverified there): Back to that Vault page later must not open the builder again. The same holds
    // for every page a one-time parameter opens a sheet on
    const closedOnBack = async (path) => {
      await go(page, 'Train')
      await page.goBack()
      return await until(() => page.url().endsWith(path)) && !(await seen(sheet(page), 2000))
    }
    ok(await closedOnBack('/vault'), t('train: Back to the Vault after BUILD A ROUTINE leaves the builder closed'), page.url())
    for (const url of [`/progress?day=${todayIn()}`, '/settings?open=membership']) {
      await page.goto(`${base}${url}`)
      await sheet(page).waitFor()
      await page.keyboard.press('Escape')
      await sheetClosed(page)
      ok(await closedOnBack(url.split('?')[0]), t(`Back to ${url} after its sheet was closed leaves it closed`), page.url())
    }

    await call(page, 'POST', '/api/vault', ROW_AND_LEGS)
    await page.goto(`${base}/train`)
    const onLength = await trainSpots(page)
    await custom.click()
    ok(await seen(page.getByText('Row and legs · 39 min', { exact: true })), t('train: Custom names the default and its total'))
    ok((await trainSpots(page)).join() === onLength.join(), t('train: Custom moves neither the picker nor START'), [onLength, await trainSpots(page)])
    await snap(page, `w${width}-train-custom.png`)
    await segment(picker, '30 min').click()
    ok((await page.getByText('Row and legs · 39 min').count()) === 0, t('train: 30 min hides the Custom line'))
    await startSession(page, 'Custom', false)
    const clock = await clockText(page).innerText()
    ok(await seen(page.getByRole('heading', { name: 'Row and legs' })) && ROUTINE_CLOCK.test(clock) && (await exerciseNames(page)).length === 5, t('train: START on Custom opens Row and legs at 39:00'), clock)
    await endSession(page)

    // Flow 16: MAKE DEFAULT on another routine, then Back: the line names that one
    await call(page, 'POST', '/api/vault', { custom: true, name: 'Arms', exercises: [{ name: 'Barbell Curl' }, { name: 'Hammer Curls' }] })
    await page.goto(`${base}/train`)
    await go(page, 'Vault')
    await page.getByRole('button', { name: /^Arms/ }).click()
    await page.getByRole('button', { name: 'Make default' }).filter({ visible: true }).click()
    await until(async () => (await vaultMeta(page, 'Arms')).startsWith('Default · '))
    await page.goBack()
    await page.waitForURL(/\/train$/)
    await custom.click()
    ok(await seen(page.getByText('Arms · 12 min', { exact: true })), t('train: after MAKE DEFAULT and Back, Custom names the new default'), await pageText(page))

    // Flow 19 and A1.8: the default deleted on another device → the error line, the page read again: "No routine yet."
    await clearVault()
    await page.getByRole('button', { name: 'Start session' }).click()
    ok(await seen(page.getByText('Couldn\'t start. Check your connection.')) && await seen(page.getByText('No routine yet.', { exact: true })) && await seen(build),
      t('train: START on a default deleted elsewhere → the error, then "No routine yet."'), await pageText(page))

    // Spec update 6 (§3, §4.1, flows 1 and 2): a Kettlebell visit, and Train opening on the last start
    await clearSessions()
    await clearVault()
    await resetSettings()
    await startSession(page, 45, true, 'Kettlebell')
    const kbNames = await exerciseNames(page)
    const tabOf = (n) => getExerciseByName(n)?.tab
    ok(await seen(page.getByRole('heading', { name: 'Kettlebell · 45 min' })) && CARDIO.includes(kbNames[0]) && /^5 min · /.test(await cardLine(page, 0))
      && kbNames.length === 7 && kbNames.slice(1).every((n) => tabOf(n) === 'kettlebell') && /^3 × 12 · /.test(await cardLine(page, 1)),
      t('train: Kettlebell 45 START → Kettlebell · 45 min, cardio at 5 min, then 6 kettlebell exercises at 3 × 12'), kbNames)
    await snap(page, `w${width}-session-kettlebell.png`)
    const hingeAt = kbNames.findIndex((n) => getExerciseByName(n)?.pattern === 'hinge')
    await page.getByRole('button', { name: `Swap ${kbNames[hingeAt]}`, exact: true }).click()
    const swapped = (await exerciseNames(page))[hingeAt]
    ok(swapped !== kbNames[hingeAt] && tabOf(swapped) === 'kettlebell' && getExerciseByName(swapped)?.pattern === 'hinge', t('train: the dice on a kettlebell hinge gives another kettlebell hinge'), [kbNames[hingeAt], swapped])
    await page.getByRole('button', { name: 'Shuffle', exact: true }).click()
    ok(await until(async () => (await exerciseNames(page)).join() !== [...kbNames.slice(0, hingeAt), swapped, ...kbNames.slice(hingeAt + 1)].join())
      && (await exerciseNames(page)).slice(1).every((n) => tabOf(n) === 'kettlebell') && await seen(page.getByRole('heading', { name: 'Kettlebell · 45 min' })),
      t('train: SHUFFLE draws a new Kettlebell workout'), await exerciseNames(page))
    await sql`UPDATE workout_sessions SET started_at = now() - interval '6 minutes' WHERE account_id = ${A} AND completed_at IS NULL`
    await endSession(page)
    ok(await lengthPicker(page).getByRole('radio', { name: '45 min' }).isChecked() && await focusPicker(page).getByRole('radio', { name: 'Kettlebell' }).isChecked(),
      t('train: after a Kettlebell 45 visit Train opens on 45 min and Kettlebell (D5)'))
    ok(await fitsOneRow(focusPicker(page)) && await noSideways(page), t('train: the focus row\'s four equal cells hold their labels in one row (finish review R6)'))
    await snap(page, `w${width}-train-last-start.png`)
    await page.goto(`${base}/progress?day=${todayIn()}`)
    ok(await seen(sheet(page).getByRole('heading', { name: 'Kettlebell · 45 min' })), t('progress: the day sheet names the visit Kettlebell · 45 min'))
    // A Custom start → Train opens on Custom, with no focus row
    const bells = (await call(page, 'POST', '/api/vault', { custom: true, name: 'Bells', exercises: [{ name: 'Goblet Squat' }, { name: 'Kettlebell Thruster' }] })).body
    await call(page, 'PUT', '/api/settings', { defaultVaultId: bells?.id })
    await startSession(page, 'Custom')
    await sql`UPDATE workout_sessions SET started_at = now() - interval '6 minutes' WHERE account_id = ${A} AND completed_at IS NULL`
    await endSession(page)
    ok(await lengthPicker(page).getByRole('radio', { name: 'Custom' }).isChecked() && (await focusPicker(page).count()) === 0 && await seen(page.getByText(/^Bells · \d+ min$/)),
      t('train: after a Custom visit Train opens on Custom, the focus row gone'))
    await snap(page, `w${width}-train-custom.png`)
    // Review focus 5: the default deleted while the last start was Custom
    await clearVault()
    await page.reload()
    ok(await lengthPicker(page).getByRole('radio', { name: 'Custom' }).isChecked() && await seen(page.getByText('No routine yet.', { exact: true })) && await seen(build),
      t('train: last start Custom, default deleted → Custom with "No routine yet." and BUILD A ROUTINE'))
    // Gate 2 review C1 (spec §4.1): back to a length, the focus row opens on the last generated session's focus, Kettlebell
    await segment(lengthPicker(page), '30 min').click()
    ok(await focusPicker(page).getByRole('radio', { name: 'Kettlebell' }).isChecked(), t('train: after a Custom visit the focus row still opens on the last generated focus (review C1)'))
    ok(page.errors.length === 0, t('train: no page errors'), page.errors)
    await ctx.close()
    await clearSessions()
  },

  /** The Session screen (spec 4.3, 4.4, flows 1-5 and 12; plan Task 1.7). */
  async session(browser, width, t) {
    const { ctx, page } = await newPage(browser, width)
    await signIn(page, base)

    // Gate 3 review I1: a page kept for Back must show the visit a session just made. Red on the build before the fix
    await page.goto(`${base}/progress`)
    await tapTrain(page)
    await startSession(page, 30, false)
    await sql`UPDATE workout_sessions SET started_at = now() - interval '6 minutes' WHERE account_id = ${A} AND completed_at IS NULL`
    await endSession(page)
    await page.goBack()
    ok(await seen(page.getByRole('button', { name: `${formatDay(todayIn(), true)}, visit`, exact: true })), t('Back to Progress after END SESSION shows today crossed out (review I1)'))
    await clearSessions()

    // Finish review R6: while a session runs the app shows only Session (spec §4); Back to a kept screen returns to it
    await page.goto(`${base}/progress`)
    await tapTrain(page)
    await startSession(page, 30, false)
    await page.goBack()
    ok(await until(() => /\/workout/.test(page.url())), t('Back during a session returns to the Session screen (finish review R6)'), page.url())
    if (!/\/workout/.test(page.url())) await page.goto(`${base}/workout`)
    await tickButton(page, 0).waitFor()
    await endSession(page)

    await startSession(page, 30)
    ok(await seen(page.getByRole('heading', { name: 'Full body · 30 min' })), t('session: header names the workout'))
    // UI repair Finish (red on e18ed17 at 375: Shuffle's bleed put the page at 379 px, so iOS could pan it sideways)
    const scrollWidth = await page.evaluate(() => document.documentElement.scrollWidth)
    ok(scrollWidth <= width, t('session: the page is never wider than the screen (nothing to pan sideways)'), { scrollWidth, width }) // desktop keeps a scrollbar gutter: narrower is fine
    const shown = await clockText(page).innerText()
    ok(/^(30:00|29:5\d)$/.test(shown) && await seen(page.getByText('left', { exact: true })), t('session: clock counts down from 30:00'), shown)
    const names = await exerciseNames(page)
    ok(names.length === 5, t('session: 30 min gives 5 exercises'), names)
    await snap(page, `w${width}-session.png`)

    // A name opens the exercise detail (spec 4.3, 4.8) with this session's sets × reps; Back returns to the session
    await page.getByRole('button', { name: names[1], exact: true }).click() // names[0] is the cardio
    const detail = sheet(page)
    await openInfo(detail, width)
    ok(await seen(detail.getByRole('heading', { name: names[1] })) && await seen(detail.getByText('3 × 12', { exact: true })), t('session: a name opens the exercise detail with this session\'s 3 × 12'))
    await detail.getByRole('button', { name: 'Back', exact: true }).click()
    ok(await until(async () => !(await detail.isVisible())) && await seen(clockText(page)), t('detail: Back returns to the running session'))

    await tickButton(page, 0).click()
    ok(await seen(page.getByText('1 of 5 done')), t('tick: 1 of 5 done'))
    await page.getByRole('button', { name: `Swap ${names[1]}` }).click()
    const swapped = (await exerciseNames(page))[1]
    ok(swapped !== names[1], t('swap: the second exercise changes at once'))
    ok(await until(async () => (await storedRows())[1]?.name === swapped), t('swap: stored on the server'))
    await page.getByRole('button', { name: 'Shuffle' }).click()
    ok(await until(async () => (await exerciseNames(page)).join() !== [names[0], swapped, ...names.slice(2)].join()), t('shuffle: new exercises'))
    ok(await seen(page.getByText('0 of 5 done')), t('shuffle: ticks reset'))

    // Connection drops (flow 12): the tick shows at once and reaches the server when the connection returns
    await ctx.setOffline(true)
    await tickButton(page, 2).click()
    ok((await tickButton(page, 2).getAttribute('aria-checked')) === 'true', t('offline: the tick shows at once'))
    ok(!(await storedRows())[2]?.completed, t('offline: not on the server yet'))
    // A swap made offline shows at once too (spec 4.3) and reaches the server with the tick (finish review R15)
    const before3 = (await exerciseNames(page))[3]
    await page.getByRole('button', { name: `Swap ${before3}` }).click()
    const offlineSwap = (await exerciseNames(page))[3]
    ok(offlineSwap !== before3 && (await storedRows())[3]?.name === before3, t('offline: a swap shows at once, not on the server yet'))
    await page.getByRole('button', { name: 'End session' }).click()
    await sheet(page).getByRole('button', { name: 'End and discard' }).click()
    ok(await seen(page.getByText('Couldn\'t end the session. Check your connection.')), t('offline: End shows the connection error'))
    ok(await sheet(page).isVisible(), t('offline: the End sheet stays open'))
    await backOnline(ctx, page)
    ok(await until(async () => (await storedRows())[2]?.completed === true), t('offline: the tick reaches the server once online'))
    ok(await until(async () => (await storedRows())[3]?.name === offlineSwap), t('offline: the swap reaches the server once online'))
    await sheet(page).getByRole('button', { name: 'Keep going' }).click()
    ok(await sheetClosed(page), t('End sheet: Keep going closes it, nothing changes'))
    ok((await storedRows()).length === 5, t('End sheet: the session still runs'))

    // Six minutes in: every tick → "Workout complete" opens by itself; END SESSION saves the real time
    await sql`UPDATE workout_sessions SET started_at = started_at - interval '6 minutes' WHERE account_id = ${A} AND completed_at IS NULL`
    await page.reload()
    await tickButton(page, 0).waitFor()
    for (let i = 0; i < 5; i++) if ((await tickButton(page, i).getAttribute('aria-checked')) !== 'true') await tickButton(page, i).click()
    ok(await seen(sheet(page).getByRole('heading', { name: 'Workout complete' })), t('End sheet: all ticked → "Workout complete" opens'))
    ok(await seen(sheet(page).getByText(/^6 min$/)) && await seen(sheet(page).getByText('5 of 5 done')), t('End sheet: 6 min, 5 of 5 done'))
    await snap(page, `w${width}-end-sheet.png`)
    await sheet(page).getByRole('button', { name: 'End session' }).click()
    await page.waitForURL(/\/train/)
    const [kept] = await sql`SELECT actual_duration, completed_count FROM workout_sessions WHERE account_id = ${A} ORDER BY started_at DESC LIMIT 1`
    ok(kept?.actual_duration >= 360 && kept.actual_duration < 420 && kept.completed_count === 5, t('END SESSION: saved with its minutes and 5 ticks'), kept)

    // Accidental start (flow 2): under 5 minutes → END AND DISCARD leaves nothing
    await startSession(page, 30)
    await page.getByRole('button', { name: 'End session' }).click()
    ok(await seen(sheet(page).getByText('Under 5 minutes, so it won\'t be saved.')), t('End sheet: under 5 min says it won\'t be saved'))
    await sheet(page).getByRole('button', { name: 'End and discard' }).click()
    await page.waitForURL(/\/train/)
    const [{ n }] = await sql`SELECT count(*)::int AS n FROM workout_sessions WHERE account_id = ${A}`
    ok(n === 1, t('END AND DISCARD: the session is gone'), { sessions: n })

    // Time over (flow 4): 31 minutes into a 30-minute pick the clock reads +01:0x in red, "over"
    await startSession(page, 30)
    await sql`UPDATE workout_sessions SET started_at = now() - interval '31 minutes' WHERE account_id = ${A} AND completed_at IS NULL`
    await page.reload()
    await tickButton(page, 0).waitFor()
    const overText = await clockText(page).innerText()
    // +00:59 is fine: the PC's clock can trail the database's by a fraction of a second
    const overSecs = /^\+\d\d:\d\d$/.test(overText) ? toSeconds(overText.slice(1)) : -1
    ok(overSecs + SKEW >= 59 && overSecs <= 69 && await seen(page.getByText('over', { exact: true })), t('time over: about +01:00, "over"'), { overText, SKEW })
    await snap(page, `w${width}-time-over.png`)

    // Back into a session that ended meanwhile (review focus 3): Train, not the old running state
    await page.goto(`${base}/exercises`)
    const [running] = await sql`SELECT id FROM workout_sessions WHERE account_id = ${A} AND completed_at IS NULL`
    await call(page, 'POST', `/api/session/${running.id}/end`)
    await page.goBack()
    ok(await until(() => /\/train/.test(page.url())), t('back to an ended session lands on Train'), page.url())

    // iOS back/forward cache (review focus 3): Playwright's Chromium runs without it, so restore it by hand: the
    // page is shown again without loading, with `pageshow` persisted, and must notice the session ended elsewhere
    await startSession(page, 30)
    const [again] = await sql`SELECT id FROM workout_sessions WHERE account_id = ${A} AND completed_at IS NULL`
    await call(page, 'POST', `/api/session/${again.id}/end`)
    await page.evaluate(() => window.dispatchEvent(new PageTransitionEvent('pageshow', { persisted: true })))
    ok(await until(() => /\/train/.test(page.url())), t('a page restored from the back/forward cache leaves an ended session for Train'), page.url())

    // Forgotten End (flow 6, finish review R15), seen in the app: the Session screen wakes after 4 hours, the session
    // has closed at its planned 30 min, Train names it and its day is a visit
    await clearSessions()
    await startSession(page, 30)
    const [left4h] = await sql`UPDATE workout_sessions SET started_at = now() - interval '4 hours' WHERE account_id = ${A} AND completed_at IS NULL RETURNING started_at`
    await page.evaluate(() => document.dispatchEvent(new Event('visibilitychange')))
    ok(await until(() => /\/train/.test(page.url())), t('forgotten End: the Session screen waking after 4 h goes to Train'), page.url())
    const forgotten = dayOf(left4h.started_at)
    ok(await seen(page.getByText(`${formatDay(forgotten)} · 30 min · 5 exercises`)), t('forgotten End: Train names the session at its planned 30 min'))
    await page.getByText('Last session').click()
    await page.waitForURL(/\/progress\?day=/)
    ok(await seen(sheet(page).getByText(/^30 min$/)) && await seen(page.getByRole('button', { name: `${formatDay(forgotten, true)}, visit`, exact: true })), t('forgotten End: its day is a visit of 30 min'))

    // A routine session (A1.4.6, plan Task 2.5): started from the Vault, the routine's total on the clock, cardio by minutes
    await clearSessions()
    await clearVault()
    await call(page, 'POST', '/api/vault', ROW_AND_LEGS)
    await page.goto(`${base}/vault`)
    if (width < 1024) await page.getByRole('button', { name: /^Row and legs/ }).click()
    await page.getByRole('button', { name: 'Start session' }).click()
    await page.waitForURL(/\/workout/)
    await tickButton(page, 0).waitFor()
    ok(ROUTINE_CLOCK.test(await clockText(page).innerText()) && await seen(page.getByRole('heading', { name: 'Row and legs' })), t('routine session: titled Row and legs, the clock at 39:00'))
    ok(await cardLine(page, 0) === '15 min · Machine' && await cardLine(page, 1) === '3 × 12 · Barbell', t('routine session: rowing reads 15 min · machine, the squat 3 × 12 · barbell'), [await cardLine(page, 0), await cardLine(page, 1)])
    await snap(page, `w${width}-routine-session.png`)
    await page.getByRole('button', { name: 'Swap Rowing, Stationary' }).click()
    const cardio = (await exerciseNames(page))[0]
    ok(CARDIO.includes(cardio) && cardio !== 'Rowing, Stationary' && await cardLine(page, 0) === '15 min · Machine', t('routine session: the dice on rowing gives another cardio machine at 15 min'), [cardio, await cardLine(page, 0)])
    await page.getByRole('button', { name: cardio, exact: true }).click()
    const cardioDetail = sheet(page)
    await openInfo(cardioDetail, width)
    ok(await seen(cardioDetail.getByText('Primary muscles', { exact: true })) && (await cardioDetail.getByText('Sets × reps').count()) === 0 && (await cardioDetail.getByText('Effort guidance').count()) === 0,
      t('routine session: a cardio detail has no sets × reps and no effort guidance'))
    await page.keyboard.press('Escape')
    await sheetClosed(page)
    await sql`UPDATE workout_sessions SET started_at = started_at - interval '6 minutes' WHERE account_id = ${A} AND completed_at IS NULL`
    await page.reload()
    await tickButton(page, 0).waitFor()
    for (let i = 0; i < 5; i++) await tickButton(page, i).click()
    ok(await seen(sheet(page).getByRole('heading', { name: 'Workout complete' })), t('routine session: all ticked → "Workout complete"'))
    await sheet(page).getByRole('button', { name: 'End session' }).click()
    await page.waitForURL(/\/train/)
    await page.getByText('Last session').click()
    await page.waitForURL(/\/progress\?day=/)
    const cardioDay = sheet(page).getByRole('listitem').filter({ hasText: cardio })
    ok(await seen(cardioDay) && /15 min$/.test((await cardioDay.innerText()).trim()), t('routine session: the Day sheet lists the cardio row with 15 min'), await cardioDay.innerText().catch(() => ''))
    if (width < 1024) {
      // Finish review R2 (red on e18ed17 at 375: on a two-exercise routine the END SESSION bar sat 320 px above the screen's bottom edge)
      await call(page, 'POST', '/api/vault', { custom: true, origin: 'manual', name: 'Two moves', exercises: [{ name: 'Barbell Squat' }, { name: 'Leg Press' }] }) // clearVault() below removes it
      await page.goto(`${base}/vault`)
      await page.getByRole('button', { name: /^Two moves/ }).click()
      await page.getByRole('button', { name: 'Start session' }).click()
      await page.waitForURL(/\/workout/)
      await tickButton(page, 0).waitFor()
      const bar = await page.getByRole('button', { name: 'End session' }).evaluate((el) => ({ bottom: Math.round(el.closest('.sticky').getBoundingClientRect().bottom), screen: innerHeight }))
      const cards = (await exerciseNames(page)).length
      ok(cards === 2 && bar.bottom === bar.screen, t('session: END SESSION sits at the screen\'s bottom edge on a short routine (UI repair finish review R2)'), { ...bar, cards })
      await endSession(page)
    }
    await clearVault()

    ok(page.errors.length === 0, t('session: no page errors'), page.errors)
    await ctx.close()
    await clearSessions()
  },

  /** The running session's state against a flaky phone (Gate 1 review C1 and minors): red before the fixes. */
  async resilience(browser, width, t) {
    const { ctx, page } = await newPage(browser, width)
    await signIn(page, base)
    await startSession(page, 30)

    // The phone slept past Clerk's one-minute session token: a tick queued offline waits for a fresh token, never vanishes
    await ctx.setOffline(true)
    await tickButton(page, 0).click()
    await ctx.clearCookies({ name: /^__session/ })
    await ctx.setOffline(false)
    ok(await until(async () => (await storedRows())[0]?.completed === true, 15000), t('auth lapse: the offline tick reaches the server after the token lapsed'))

    // A slow server read that started before a tick must not draw the tick away when it lands
    const holdReads = (ms, seen) => page.route('**/api/session', async (route) => {
      if (route.request().method() !== 'GET') return route.continue()
      const res = await route.fetch()
      seen.fetched = true
      await new Promise((r) => setTimeout(r, ms))
      await route.fulfill({ response: res }).catch(() => {})
    })
    const read = { fetched: false }
    await holdReads(2500, read)
    await page.evaluate(() => document.dispatchEvent(new Event('visibilitychange')))
    await until(() => read.fetched, 5000)
    await tickButton(page, 1).click()
    await page.waitForTimeout(4000)
    ok((await tickButton(page, 1).getAttribute('aria-checked')) === 'true', t('a stale server read never undoes a newer tick'))
    await page.unroute('**/api/session')

    // Saved to Vault, then the app reopens slowly and a tick lands first: "Saved" stays
    await page.getByRole('button', { name: 'Save to Vault' }).click()
    await seen(page.getByRole('button', { name: 'Saved' }))
    await holdReads(2500, { fetched: false })
    await page.reload()
    await tickButton(page, 2).click()
    await page.waitForTimeout(4000)
    ok(await seen(page.getByRole('button', { name: 'Saved' }), 1000), t('"Saved" survives a tick made while the app reopens'))
    await page.unroute('**/api/session')

    if (width === widths[0]) {
      // Finish review R4: a tick is still on its way when Shuffle replaces the list; the next tick must not be dropped
      // with it. The first tick's request is held 3 s, the shuffle's answer 1 s
      await page.reload()
      await tickButton(page, 0).waitFor()
      const unticked = async () => { for (let i = 0; i < 5; i++) if ((await tickButton(page, i).getAttribute('aria-checked')) !== 'true') return i }
      await page.route('**/api/session/*/exercise/*', async (route) => {
        await new Promise((r) => setTimeout(r, 3000))
        await route.continue().catch(() => {})
      })
      await page.route('**/api/session/*/shuffle', async (route) => {
        const res = await route.fetch()
        await new Promise((r) => setTimeout(r, 1000))
        await route.fulfill({ response: res }).catch(() => {})
      })
      const first = await unticked()
      await page.getByRole('button', { name: 'Shuffle' }).click()
      await tickButton(page, first).click()
      await until(async () => (await exerciseNames(page)).length === 5 && (await page.getByText('0 of 5 done').count()) === 1, 6000)
      await tickButton(page, 1).click()
      ok(await until(async () => (await storedRows())[1]?.completed === true, 12000), t('a tick made right after a shuffle reaches the server (finish review R4)'))
      await page.unrouteAll({ behavior: 'ignoreErrors' })

      // Finish review R9: a phone that refuses to store the session copy (private mode, storage full) still sends ticks
      const { ctx: bare, page: second } = await newPage(browser, width)
      await second.addInitScript(() => {
        const setItem = Storage.prototype.setItem
        Storage.prototype.setItem = function (key, value) {
          if (key === 'gympal.session') throw new DOMException('refused', 'QuotaExceededError')
          return setItem.call(this, key, value)
        }
      })
      await signIn(second, base)
      await second.goto(`${base}/workout`)
      await tickButton(second, 3).waitFor()
      const was = (await storedRows())[3]?.completed
      await tickButton(second, 3).click()
      ok(await until(async () => (await storedRows())[3]?.completed === !was, 10000), t('a tick is sent when the phone cannot store the session copy (finish review R9)'))
      await bare.close()
    }

    // Review focus 1 (Addendum 1): a phone still holding a copy from before cardio (rows without minutes) and an unsent
    // tick opens Session without an error, and the tick reaches the server
    const running = (await call(page, 'GET', '/api/session')).body
    const last = running?.exercises?.at(-1)
    await page.evaluate(([s, id, done]) => localStorage.setItem('gympal.session', JSON.stringify({
      session: { ...s, exercises: s.exercises.map((x) => Object.fromEntries(Object.entries(x).filter(([k]) => k !== 'minutes'))) }, pending: [{ exerciseId: id, completed: done }], saved: false,
    })), [running, last?.id, !last?.completed])
    await page.reload()
    await tickButton(page, 0).waitFor()
    ok(await until(async () => (await storedRows()).at(-1)?.completed === !last?.completed) && /^3 × 12 · /.test(await cardLine(page, 1)),
      t('a session copy from before cardio opens and sends its tick (review focus 1)'))

    // Spec update 6 review focus 2 and 3: a session started before the update (no focus) shuffles and swaps as Full
    // body; a phone copy from the old build (rows with pattern and tier, no focus) opens and swaps
    await sql`UPDATE workout_sessions SET focus = NULL WHERE account_id = ${A} AND completed_at IS NULL`
    const before6 = (await call(page, 'GET', '/api/session')).body
    await page.evaluate((s) => localStorage.setItem('gympal.session', JSON.stringify({
      session: { ...Object.fromEntries(Object.entries(s).filter(([k]) => k !== 'focus')), exercises: s.exercises.map((x) => ({ ...x, movementPattern: 'squat', tier: 'A' })) }, pending: [], saved: false,
    })), before6)
    await page.reload()
    await tickButton(page, 1).waitFor()
    const oldName = (await exerciseNames(page))[1]
    await page.getByRole('button', { name: `Swap ${oldName}`, exact: true }).click()
    const newName = (await exerciseNames(page))[1]
    ok(await until(async () => (await storedRows())[1]?.name === newName) && newName !== oldName && getExerciseByName(newName)?.pattern === getExerciseByName(oldName)?.pattern,
      t('a copy from the old build (pattern fields, no focus) opens and swaps within the pattern (Spec update 6)'), [oldName, newName])
    ok(await seen(page.getByRole('heading', { name: 'Full body · 30 min' })), t('a session without a focus is titled Full body'))
    const reshuffled = await call(page, 'POST', `/api/session/${before6?.id}/shuffle`)
    const [{ focus: afterFocus }] = await sql`SELECT focus FROM workout_sessions WHERE id = ${before6?.id ?? null}`
    ok(reshuffled.status === 200 && afterFocus === 'full-body', t('a session without a focus shuffles as Full body and keeps it'), [reshuffled.status, afterFocus])

    ok(page.errors.length === 0, t('resilience: no page errors'), page.errors)
    await ctx.close()
    await clearSessions()
  },

  /** Progress, Month and the Day sheet (spec 4.5, 4.6, flows 7, 8; plan Task 2.2). */
  async progress(browser, width, t) {
    await clearSessions()
    await resetSettings()
    const { ctx, page } = await newPage(browser, width)
    await signIn(page, base)
    const today = todayIn()
    const thisMonth = today.slice(0, 7)
    const lastMonth = addMonths(thisMonth, -1)
    const day = today.endsWith('-01') ? today : addDays(today, -1) // a past day of this month (today on the 1st)
    const dayButton = (d, visit = false) => dayCell(page, d, visit)
    const visitsLine = (n) => page.getByText(`Visits: ${n}`, { exact: true })
    const heading = (m) => page.getByRole('heading', { name: formatMonth(m, true) })
    const prev = page.getByRole('button', { name: 'Previous month' })
    const next = page.getByRole('button', { name: 'Next month' })

    await page.goto(`${base}/progress`)
    ok(await seen(heading(thisMonth)) && await seen(visitsLine(0)), t('progress: opens on this month with Visits: 0'))
    ok(!(await prev.isVisible()) && !(await next.isVisible()), t('progress: no visits and no membership → no arrows'))
    ok((await dayButton(today).getAttribute('aria-current')) === 'date', t('progress: today is marked'))
    const tomorrow = addDays(today, 1)
    if (tomorrow.startsWith(thisMonth)) ok((await page.getByRole('button', { name: formatDay(tomorrow, true) }).count()) === 0, t('progress: future days are not tappable'))
    ok(width >= 1024
      ? await seen(page.getByRole('region', { name: 'Summary' }).getByRole('heading', { name: 'Overall' }))
      : !(await page.getByRole('heading', { name: 'Overall' }).isVisible()), t(width >= 1024 ? 'desktop: Month and Summary side by side' : 'phone: the Summary waits behind its tab'))

    // Forgot the app (flow 7): ADD VISIT, then a wrong visit (flow 8): REMOVE VISIT with the confirm step
    await dayButton(day).click()
    ok(await seen(sheet(page).getByText('No visit.')) && await seen(sheet(page).getByText('Counts as 45 min.')), t('day sheet: a day without a visit offers ADD VISIT'))
    await ctx.setOffline(true)
    await sheet(page).getByRole('button', { name: 'Add visit' }).click()
    ok(await seen(sheet(page).getByText('Couldn\'t save. Check your connection.')) && await sheet(page).isVisible(), t('offline: ADD VISIT says it could not save and keeps the sheet'))
    await backOnline(ctx, page)
    await sheet(page).getByRole('button', { name: 'Add visit' }).click()
    ok(await sheetClosed(page), t('ADD VISIT: the sheet closes'))
    ok(await seen(dayButton(day, true)) && await seen(visitsLine(1)), t('ADD VISIT: the day is crossed out and Visits: 1'))
    const [added] = await sql`SELECT source, actual_duration FROM workout_sessions WHERE account_id = ${A}`
    ok(added?.source === 'manual' && added.actual_duration === 2700, t('ADD VISIT: stored as a 45 min visit added by hand'), added)
    await page.reload()
    ok(await seen(dayButton(day, true)), t('ADD VISIT: the X survives a reload'))
    await snap(page, `w${width}-progress-month.png`)
    await dayButton(day, true).click()
    ok(await seen(sheet(page).getByText(/^45 min$/)) && await seen(sheet(page).getByText('Added by hand')), t('day sheet: a hand-added visit reads 45 min, added by hand'))
    await sheet(page).getByRole('button', { name: 'Remove visit' }).click()
    ok(await seen(sheet(page).getByText('Remove this visit? Its 45 min are deleted.')), t('REMOVE VISIT: the sheet asks to confirm'))
    await sheet(page).getByRole('button', { name: 'Remove', exact: true }).click()
    ok(await sheetClosed(page) && await seen(visitsLine(0)) && await seen(dayButton(day)), t('REMOVE: the sheet closes, the X goes, Visits: 0'))
    const [{ n: left }] = await sql`SELECT count(*)::int AS n FROM workout_sessions WHERE account_id = ${A}`
    ok(left === 0, t('REMOVE: the session is deleted'), { left })

    // A real workout that day (47 min, 1 of 2 done) and a visit last month, so there is a month to go back to
    await seedWorkoutDay(day)
    const mid = `${lastMonth}-15 12:00`
    await sql`INSERT INTO workout_sessions (account_id, duration, exercise_count, started_at, completed_at, actual_duration, source)
      VALUES (${A}, 45, 0, ${mid}::timestamp AT TIME ZONE 'Europe/Tallinn', (${mid}::timestamp AT TIME ZONE 'Europe/Tallinn') + interval '45 minutes', 2700, 'manual')`
    await page.reload()
    await dayButton(day, true).click()
    const s = sheet(page)
    ok(await seen(s.getByText(/^47 min$/)) && await seen(s.getByText('Full body · 45 min')) && await seen(s.getByText('1 of 2 done'))
      && await seen(s.getByText('Barbell Squat, done')) && await seen(s.getByText('Plank, not done')), t('day sheet: a workout day shows 47 min and its exercises done or not'))
    await snap(page, `w${width}-day-sheet.png`)
    await s.getByRole('button', { name: 'Remove visit' }).click()
    ok(await seen(s.getByText('Remove this visit? Its session and 47 min are deleted.')), t('REMOVE VISIT: names the session and its minutes'))
    await s.getByRole('button', { name: 'Cancel' }).click()
    ok(await seen(s.getByRole('button', { name: 'Remove visit' })), t('Cancel: back to the day, nothing removed'))
    await page.keyboard.press('Escape')
    ok(await until(async () => !(await s.isVisible())), t('day sheet: Escape closes it'))

    await ctx.setOffline(true)
    await dayButton(day, true).click()
    ok(await seen(s.getByText('Couldn\'t load. Check your connection.')), t('offline: a visit day that cannot load says so'))
    await page.keyboard.press('Escape')
    await until(async () => !(await s.isVisible()))
    await backOnline(ctx, page)

    // Two sessions on one day add up (spec tenet 3): each with its own minutes, the confirm names both
    const at2 = `${day} 15:00`
    const [second] = await sql`INSERT INTO workout_sessions (account_id, duration, exercise_count, completed_count, started_at, completed_at, actual_duration, title)
      VALUES (${A}, 30, 1, 1, ${at2}::timestamp AT TIME ZONE 'Europe/Tallinn', (${at2}::timestamp AT TIME ZONE 'Europe/Tallinn') + interval '30 minutes', 1800, 'Leg day') RETURNING id`
    await sql`INSERT INTO workout_exercises (session_id, exercise_name, sets, reps, order_index, completed)
      VALUES (${second.id}, 'Goblet Squat', 3, 12, 0, true)`
    await page.reload()
    await dayButton(day, true).click()
    ok(await seen(s.getByText(/^77 min$/)) && await seen(s.getByText('47 min · 1 of 2 done')) && await seen(s.getByText('Leg day'))
      && await seen(s.getByText('30 min · 1 of 1 done')), t('day sheet: two sessions add up to 77 min, each with its own minutes'))
    await s.getByRole('button', { name: 'Remove visit' }).click()
    ok(await seen(s.getByText('Remove this visit? Its 2 sessions and 77 min are deleted.')), t('REMOVE VISIT: names both sessions and their minutes'))
    await s.getByRole('button', { name: 'Cancel' }).click()
    await page.keyboard.press('Escape')
    await until(async () => !(await s.isVisible()))

    // Months: arrows within the range (hidden at the ends), and a sideways swipe; a vertical move stays a scroll
    ok(await prev.isVisible() && !(await next.isVisible()), t('arrows: back to last month, none past this month'))
    await ctx.setOffline(true)
    await prev.click()
    ok(await seen(page.getByText('Couldn\'t load. Check your connection.')) && await seen(heading(thisMonth)), t('offline: a month change says it could not load and keeps this month'))
    await backOnline(ctx, page)
    await prev.click()
    ok(await seen(heading(lastMonth)) && await seen(visitsLine(1)) && !(await page.getByText('Couldn\'t load. Check your connection.').isVisible()), t('arrow: last month with its visit, the error gone'))
    ok(!(await prev.isVisible()) && await next.isVisible(), t('arrows: none before the first month'))
    async function swipe(dx, dy = 8) {
      const box = await page.locator('ol').boundingBox()
      const x = box.x + box.width / 2 - dx / 2
      const y = box.y + box.height / 2 - dy / 2
      if (width < 768) {
        const cdp = await ctx.newCDPSession(page)
        const touch = (type, px, py) => cdp.send('Input.dispatchTouchEvent', { type, touchPoints: type === 'touchEnd' ? [] : [{ x: px, y: py }] })
        await touch('touchStart', x, y)
        for (let i = 1; i <= 6; i++) await touch('touchMove', x + (dx * i) / 6, y + (dy * i) / 6)
        await touch('touchEnd')
        await cdp.detach()
        return
      }
      await page.mouse.move(x, y)
      await page.mouse.down()
      await page.mouse.move(x + dx, y + dy, { steps: 6 })
      await page.mouse.up()
    }
    await swipe(-160)
    ok(await seen(heading(thisMonth)), t('swipe left: the next month'))
    await swipe(160)
    ok(await seen(heading(lastMonth)), t('swipe right: the month before'))
    await swipe(160)
    await swipe(70, 220)
    ok(await seen(heading(lastMonth)) && !(await sheet(page).isVisible()), t('swipe: not past the first month; a vertical move and a swipe open no day'))
    await next.click()
    ok(await seen(heading(thisMonth)), t('arrow: back to this month'))
    ok((await page.goto(`${base}/calendar`)).status() === 404, t('the old calendar is gone (404)'))
    ok(page.errors.length === 0, t('progress: no page errors'), page.errors)
    await ctx.close()
    await clearSessions()
  },

  /** Progress, Summary (spec 4.7, flows 9, 10; plan Task 2.4): every number against values worked out here. */
  async summary(browser, width, t) {
    await clearSessions()
    await resetSettings()
    const { ctx, page } = await newPage(browser, width)
    await signIn(page, base)
    const today = todayIn()
    const region = page.getByRole('region', { name: 'Summary' })
    const tab = (name) => (width < 1024 ? page.getByRole('radiogroup', { name: 'Progress' }).getByText(name, { exact: true }).click() : null)
    const open = async () => {
      await page.goto(`${base}/progress`)
      await tab('Summary')
      await region.waitFor()
    }
    const tile = (label) => tileText(region, label)
    const tiles = async (labels) => Object.fromEntries(await Promise.all(labels.map(async (l) => [l, await tile(l)])))

    await open()
    ok(await seen(region.getByText('Add your membership to see how much of it you use.')), t('summary: no membership → the add tile'))
    let got = await tiles(['Visits', 'Gym time', 'Average'])
    ok(JSON.stringify(got) === JSON.stringify({ Visits: 'Visits 0 in total', 'Gym time': 'Gym time 0 min in total', Average: 'Average 0 min per visit' }),
      t('summary: a new account reads zeros (flow 9)'), got)
    ok((await region.getByText('Cost per visit').count()) === 0 && (await region.getByText('By month').count()) === 0, t('summary: no membership → no cost per visit, no months'))

    // A membership that started 8 days ago (Day 9), €120; two sessions 2 days ago (47 + 20 min, one visit), and one the day before it started
    const start = addDays(today, -8)
    const [{ last, total }] = await sql`SELECT to_char((${start}::date + interval '6 months')::date - 1, 'YYYY-MM-DD') AS last,
      (${start}::date + interval '6 months')::date - ${start}::date AS total`
    await sql`UPDATE accounts SET membership_start = ${start}, membership_months = 6, membership_price_cents = 12000 WHERE id = ${A}`
    const a = addDays(today, -2)
    const before = addDays(start, -1)
    await sql`INSERT INTO workout_sessions (account_id, duration, exercise_count, started_at, completed_at, actual_duration) VALUES
      (${A}, 45, 0, ${`${a} 10:00`}::timestamp AT TIME ZONE 'Europe/Tallinn', (${`${a} 10:00`}::timestamp AT TIME ZONE 'Europe/Tallinn') + interval '47 minutes', 2820),
      (${A}, 30, 0, ${`${a} 18:00`}::timestamp AT TIME ZONE 'Europe/Tallinn', (${`${a} 18:00`}::timestamp AT TIME ZONE 'Europe/Tallinn') + interval '20 minutes', 1200),
      (${A}, 60, 0, ${`${before} 10:00`}::timestamp AT TIME ZONE 'Europe/Tallinn', (${`${before} 10:00`}::timestamp AT TIME ZONE 'Europe/Tallinn') + interval '60 minutes', 3600)`
    await open()
    ok(await seen(region.getByText(`Day 9 of ${total}`)) && await seen(region.getByText(`${total - 9} days left`))
      && await seen(region.getByText(`${formatDate(start)} to ${formatDate(last)}`)), t('summary: hero Day 9 of the total, days left, the dates'), { total, last })
    got = await tiles(['Visits', 'Gym time', 'Average', 'Cost per visit', 'Last visit'])
    let want = { Visits: 'Visits 1 in this membership', 'Gym time': 'Gym time 1 h 7 min in total', Average: 'Average 1 h 7 min per visit',
      'Cost per visit': 'Cost per visit €120.00', 'Last visit': 'Last visit 2 days ago' }
    ok(JSON.stringify(got) === JSON.stringify(want), t('summary: one visit in the membership (the one before it started is not)'), got)

    // Adding a visit in Month drops cost per visit (plan Task 2.4)
    await tab('Month')
    await page.getByRole('button', { name: formatDay(today, true), exact: true }).click()
    await sheet(page).getByRole('button', { name: 'Add visit' }).click()
    ok(await sheetClosed(page), t('summary: ADD VISIT closes the sheet'), await sheet(page).innerText().catch(() => ''))
    await tab('Summary')
    ok(await until(async () => (await tile('Cost per visit')) === 'Cost per visit €60.00'), t('summary: a visit added drops cost per visit €120.00 → €60.00'))
    got = await tiles(['Visits', 'Gym time', 'Average', 'Last visit'])
    want = { Visits: 'Visits 2 in this membership', 'Gym time': 'Gym time 1 h 52 min in total', Average: 'Average 56 min per visit', 'Last visit': 'Last visit Today' }
    ok(JSON.stringify(got) === JSON.stringify(want), t('summary: two visits, 1 h 52 min, 56 min average, last visit today'), got)
    const months = []
    for (let m = start.slice(0, 7); m <= last.slice(0, 7); m = addMonths(m, 1)) months.push(m)
    ok((await region.getByText(/^[A-Z][a-z]{2} \d{4}$/).count()) === months.length, t('summary: one row per month the membership touches'), months)
    const thisMonth = today.slice(0, 7)
    const mine = [[a, 4020], [today, 2700]].filter(([d]) => d.startsWith(thisMonth))
    const row = `${formatMonth(thisMonth, true, true)} ${mine.length} ${mine.length === 1 ? 'visit' : 'visits'} · ${formatDuration(mine.reduce((x, [, s]) => x + s, 0))}`
    const shownRow = (await region.getByText(formatMonth(thisMonth, true, true), { exact: true }).locator('xpath=..').innerText()).replace(/\s+/g, ' ').trim()
    ok(shownRow === row, t('summary: this month\'s row counts its visits and time'), { shownRow, row })
    await snap(page, `w${width}-summary.png`, { fullPage: true })

    await sql`UPDATE accounts SET membership_price_cents = NULL WHERE id = ${A}`
    await open()
    ok((await region.getByText('Cost per visit').count()) === 0, t('summary: no price → no cost per visit'))

    const later = addDays(today, 10)
    await sql`UPDATE accounts SET membership_start = ${later}, membership_price_cents = 12000 WHERE id = ${A}`
    await open()
    got = await tiles(['Visits', 'Cost per visit', 'Last visit'])
    ok(await seen(region.getByText(`Starts ${formatDate(later)}`)) && JSON.stringify(got) === JSON.stringify({
      Visits: 'Visits 0 in this membership', 'Cost per visit': 'Cost per visit No visits yet', 'Last visit': 'Last visit No visits yet' }),
    t('summary: not started → "Starts …", nothing counted yet'), got)

    const old = addDays(today, -200)
    const [{ ended }] = await sql`SELECT to_char((${old}::date + interval '6 months')::date - 1, 'YYYY-MM-DD') AS ended`
    await sql`UPDATE accounts SET membership_start = ${old} WHERE id = ${A}`
    await open()
    ok(await seen(region.getByText(`Ended ${formatDate(ended)}`)) && await seen(region.getByRole('button', { name: 'Add membership' })), t('summary: ended → "Ended …" and ADD MEMBERSHIP'))
    await region.getByRole('button', { name: 'Add membership' }).click()
    await page.waitForURL(/\/settings\?open=membership/)
    // Red on production 6 Dec with a bare ?membership: Vercel never passed it to searchParams on a client navigation
    ok(await seen(sheet(page).getByRole('heading', { name: 'Membership' })), t('ADD MEMBERSHIP opens the membership sheet in Settings'))
    // Gate 2 review I4 (flow 10): SAVE, then Back: the Summary must show the new membership, not the cached old one
    await sheet(page).getByLabel('Start date').fill(start)
    await sheet(page).getByRole('button', { name: 'Save' }).click()
    await sheetClosed(page)
    await page.goBack()
    await tab('Summary')
    ok(await seen(region.getByText(`Day 9 of ${total}`)), t('Back to Progress after a membership SAVE shows it (review I4)'))
    ok(page.errors.length === 0, t('summary: no page errors'), page.errors)
    await ctx.close()
    await clearSessions()
    await resetSettings()
  },

  /** Exercises and the exercise detail (spec 4.8; plan Task 3.1). */
  async exercises(browser, width, t) {
    const { ctx, page } = await newPage(browser, width)
    await signIn(page, base)
    await page.goto(`${base}/exercises`)
    ok(width >= 1024 ? await seen(page.getByText('78 exercises in the library')) : !(await page.getByText('78 exercises in the library').isVisible()), t('exercises: the count line shows from lg only (UI repair Q3)'))
    if (width < 1024) {
      // UI repair F4: the tabs sit in the top bar and stay while the rows scroll
      const tabsBefore = await page.getByRole('radiogroup', { name: 'Body group' }).boundingBox()
      await page.evaluate(() => window.scrollTo(0, 900))
      await page.waitForTimeout(200)
      const tabsAfter = await page.getByRole('radiogroup', { name: 'Body group' }).boundingBox()
      ok(tabsBefore && tabsAfter && Math.round(tabsBefore.y) === Math.round(tabsAfter.y) && tabsAfter.y < 120 && (await page.evaluate(() => scrollY)) > 0, t('exercises: the tabs stay in the bar while the list scrolls (UI repair F4)'), { tabsBefore, tabsAfter })
      await page.evaluate(() => window.scrollTo(0, 0))
    }
    // Red on production 6 Dec: every screen was painted in the system font (the Lato variable sat on <body>)
    const font = await paintedFont(page, 'h1')
    ok(font === 'Lato', t('the app is painted in Lato'), font)

    const tabs = page.getByRole('radiogroup', { name: 'Body group' })
    // Five tabs fit one row at every width, nothing sideways (Spec update 6, D8)
    ok(await fitsOneRow(tabs) && await noSideways(page), t('exercises: the five tabs fit one row, no sideways scroll'))
    const KETTLEBELL = ['Two-Arm Kettlebell Swings', 'One-Arm Kettlebell Swings', 'Kettlebell One-Legged Deadlift', 'Goblet Squat', 'Front Squats With Two Kettlebells',
      'Two-Arm Kettlebell Military Press', 'One-Arm Kettlebell Push Press', 'One-Arm Kettlebell Row', 'Alternating Renegade Row', 'Kettlebell Turkish Get-Up (Lunge style)',
      'One-Arm Kettlebell Clean', 'One-Arm Kettlebell Snatch', 'Kettlebell Thruster', 'Two-Arm Kettlebell Clean and Press']
    const rows = exerciseRows(page)
    for (const [tab, count, first, last] of [
      ['Upper', 34, ['Barbell Bench Press - Medium Grip', 'Barbell Shoulder Press', 'Bent Over Barbell Row'], 'Cable Rope Rear-Delt Rows'],
      ['Lower', 19, ['Barbell Squat', 'Barbell Deadlift', 'Romanian Deadlift'], 'Pull Through'],
      ['Core', 8, ['Plank', 'Russian Twist', 'Mountain Climbers'], 'Standing Cable Wood Chop'],
      ['Kettlebell', 14, KETTLEBELL.slice(0, 3), KETTLEBELL.at(-1)],
      ['Cardio', 3, CARDIO, 'Bicycling, Stationary'],
    ]) {
      await segment(tabs, tab).click()
      // The phone's tabs carry no counts (D8); from lg each shows its count
      const phoneTab = width < 1024
      ok(await tabs.getByRole('radio', { name: new RegExp(phoneTab ? `^${tab}$` : `^${tab}\\s*${count}$`) }).isChecked(), t(`exercises: the ${tab} tab ${phoneTab ? 'has no count on the phone' : `shows its count, ${count}`}`))
      const names = await rows.evaluateAll((els) => els.map((e) => e.innerText.split('\n')[0]))
      ok(names.length === count && names.slice(0, 3).join() === first.join() && names.at(-1) === last, t(`exercises: ${tab} lists ${count} in the library's order`), [...names.slice(0, 3), names.at(-1)])
      if (tab === 'Kettlebell') ok(names.join() === KETTLEBELL.join(), t('exercises: Kettlebell lists the 14 in spec §5.3 order'), names)
      if (tab === 'Upper') ok(!names.includes('Kettlebell Thruster') && !names.includes('Alternating Renegade Row'), t('exercises: Upper no longer holds the thruster or the renegade row'))
      // Both photo files of every row are served (the row's image carries the first; the second sits beside it)
      if (width === widths[0]) {
        const srcs = await rows.locator('img').evaluateAll((els) => els.map((e) => new URL(e.src).searchParams.get('url') ?? new URL(e.src).pathname))
        const photoFailures = (await Promise.all(srcs.flatMap((s) => [s, s.replace(/0\.jpg$/, '1.jpg')]).map(async (src) => {
          const res = await page.request.get(`${base}${src}`)
          return res.status() === 200 && res.headers()['content-type'] === 'image/jpeg' ? null : [src, res.status(), res.headers()['content-type']]
        }))).filter(Boolean)
        ok(srcs.length === count && photoFailures.length === 0, t(`exercises: ${tab}: both photos of every row answer 200 image/jpeg`), photoFailures)
      }
    }
    const cardioRow = (await rows.first().innerText()).replace(/\s+/g, ' ').trim()
    ok(cardioRow === 'Rowing, Stationary Machine', t('exercises: a cardio row reads its name and Machine'), cardioRow)
    await snap(page, `w${width}-exercises-cardio.png`)

    // A new strength exercise and a cardio one open like the old ones; cardio has no effort guidance (A1.4.2). Two of the 10 of U3.5 too
    const detail = sheet(page)
    const drawn = (name, which) => detail.getByRole('img', { name: `${name}, ${which} position` }).evaluate((i) => i.complete && i.naturalWidth > 0).catch(() => false)
    for (const [tab, name, effort, steps] of [['Upper', 'Barbell Curl', true], ['Lower', 'Hack Squat', true], ['Core', 'Pallof Press', true], ['Cardio', 'Rowing, Stationary', false],
      // Spec update 6 (Task 1.2): the two own entries; their steps say both hands
      ['Kettlebell', 'Two-Arm Kettlebell Swings', true, /grab the handle with both hands/], ['Kettlebell', 'Two-Arm Kettlebell Clean and Press', true, /Place two kettlebells[\s\S]*press both straight overhead/]]) {
      await segment(tabs, tab).click()
      await rows.filter({ hasText: name }).first().click()
      ok(await seen(detail.getByRole('heading', { name })), t(`detail: ${name} opens with its name`))
      ok(await until(async () => (await drawn(name, 'start')) && (await drawn(name, 'end'))), t(`detail: ${name} draws both photos`))
      ok((await detail.locator('ol > li').count()) >= 2, t(`detail: ${name} has numbered steps`))
      if (steps) ok(steps.test(await detail.locator('ol').innerText()), t(`detail: ${name}'s steps say both hands`))
      await openInfo(detail, width)
      ok(await seen(detail.getByText('Primary muscles', { exact: true })) && (await detail.getByText('Effort guidance', { exact: true }).count()) === (effort ? 1 : 0),
        t(`detail: ${name} ${effort ? 'shows' : 'has no'} effort guidance`))
      await snap(page, `w${width}-exercise-detail-${name.replace(/\W+/g, '-').toLowerCase()}.png`)
      await page.keyboard.press('Escape')
      await sheetClosed(page)
    }

    await segment(tabs, 'Core').click()
    const rowText = (await rows.first().innerText()).replace(/\s+/g, ' ').trim()
    ok(rowText === 'Plank Body Only', t('exercises: a row reads its name and equipment'), rowText)
    await snap(page, `w${width}-exercises.png`)

    await rows.first().click()
    ok(await seen(detail.getByRole('heading', { name: 'Plank' })), t('detail: opens with the name'))
    ok(await seen(detail.getByRole('img', { name: 'Plank, start position' })) && await seen(detail.getByRole('img', { name: 'Plank, end position' })), t('detail: both photos'))
    ok((await detail.locator('ol > li').count()) >= 2 && await seen(detail.locator('ol > li').first()), t('detail: numbered instructions'))
    await openInfo(detail, width)
    const facts = ['Primary muscles', 'Secondary muscles', 'Equipment', 'Level', 'Effort guidance']
    const shown = await Promise.all(facts.map((x) => seen(detail.getByText(x, { exact: true }))))
    ok(shown.every(Boolean), t('detail: muscles, equipment, level and effort guidance'), facts.filter((_, i) => !shown[i]))
    ok((await detail.getByText('Sets × reps').count()) === 0, t('detail: no sets × reps from the library'))
    await detail.getByText('Effort guidance', { exact: true }).click()
    ok(await seen(detail.getByText(/^Aim for ~80% effort on each set\./)), t('detail: the effort guidance text opens'))
    await snap(page, `w${width}-exercise-detail.png`)
    if (width < 1024) {
      // UI repair F4: How to | Info stays in the detail's bar while its body scrolls
      const showBefore = await detail.getByRole('radiogroup', { name: 'Show' }).boundingBox()
      await detail.getByRole('region', { name: 'Exercise' }).evaluate((el) => el.scrollTo(0, 600))
      await page.waitForTimeout(200)
      const showAfter = await detail.getByRole('radiogroup', { name: 'Show' }).boundingBox()
      ok(showBefore && showAfter && Math.round(showBefore.y) === Math.round(showAfter.y), t('detail: How to | Info stays in the bar while the detail scrolls (UI repair F4)'), { showBefore, showAfter })
    }
    await detail.getByRole('button', { name: 'Back', exact: true }).click()
    ok(await until(async () => !(await detail.isVisible())) && await seen(page.getByRole('heading', { name: 'Exercises', level: 1 })), t('detail: Back returns to Exercises'))
    // Gate 3 review minor 1: red on the build before the fix (Back unmounted the open dialog, so focus fell to the page)
    const focused = await page.evaluate(() => document.activeElement?.textContent ?? '')
    ok(focused.startsWith('Plank'), t('detail: Back returns focus to the row that opened it'), focused.slice(0, 40))
    await rows.first().click()
    await page.keyboard.press('Escape')
    ok(await until(async () => !(await detail.isVisible())), t('detail: Escape closes it'))
    ok(page.errors.length === 0, t('exercises: no page errors'), page.errors)
    await ctx.close()
  },

  /** Vault (spec 4.9; plan Task 3.2): save from a session, list, open, use, delete. */
  async vault(browser, width, t) {
    await clearVault() // rows saved by earlier flows
    const { ctx, page } = await newPage(browser, width)
    await signIn(page, base)
    const empty = page.getByText('No routines yet. Build one, or save a session with Save to Vault.', { exact: true })
    await page.goto(`${base}/vault`)
    ok(await seen(empty), t('vault: nothing saved → the empty line'))

    await tapTrain(page)
    await startSession(page, 30, false)
    const names = await exerciseNames(page)
    await page.getByRole('button', { name: 'Save to Vault' }).click()
    ok(await seen(page.getByRole('button', { name: 'Saved' })), t('vault: Save to Vault turns into Saved'))
    const [stored] = await sql`SELECT name, duration, exercises FROM vault_workouts WHERE account_id = ${A}`
    ok(stored?.name === 'Full body · 30 min' && stored.duration === 30 && JSON.stringify(stored.exercises) === JSON.stringify(names.map((name, i) => (i === 0 ? { name, minutes: 5 } : { name, sets: 3, reps: 12 }))),
      t('vault: stored with its name, length and exercises'), stored)
    await endSession(page)
    // Gate 3 review I1: the Vault page kept for Back must show the workout just saved. Red on the build before the fix
    await page.goBack()
    ok(/\/vault$/.test(page.url()) && await seen(page.getByRole('button', { name: /^Full body · 30 min/ })), t('Back to Vault after Save to Vault shows the workout (review I1)'), page.url())
    ok(await vaultList(page, 'Full body · 30 min') === 'Automatic', t('two lists: a workout saved from a session sits under Automatic (flow 31)'), await vaultList(page, 'Full body · 30 min'))

    await page.goto(`${base}/vault`)
    const row = page.getByRole('button', { name: /^Full body · 30 min/ })
    const firstMeta = await vaultMeta(page, 'Full body · 30 min')
    ok(firstMeta === 'Default · 30 min · 5 exercises', t('vault: a row reads name, length and exercise count; the only one is the default'), firstMeta)
    // UI repair F8 (red on 8baf37f: "Default · " was a word in the meta line): the default carries the red DEFAULT tag, on exactly one row
    ok(JSON.stringify(await taggedRows(page)) === JSON.stringify(['Full body · 30 min']), t('vault: the red DEFAULT tag sits on the default row and on no other (UI repair F8)'), await taggedRows(page))
    // The opened workout: under its row on the phone, in the panel on the right from 1024 px (where the first is shown)
    const desktop = width >= 1024
    const opened = desktop ? page.getByRole('region', { name: 'Workout' }) : page.getByRole('listitem').filter({ has: row })
    if (!desktop) {
      ok((await row.getAttribute('aria-expanded')) === 'false' && (await page.getByRole('button', { name: 'Start session' }).count()) === 0, t('vault: a row starts closed'))
      await row.click()
    }
    const lines = await opened.locator('ol > li').evaluateAll((els) => els.map((e) => e.innerText.replace(/\s+/g, ' ').trim()))
    ok(JSON.stringify(lines) === JSON.stringify(names.map((n, i) => (i === 0 ? `${n} 5 min` : `${n} 3 × 12`))), t('vault: the opened workout lists its exercises with sets × reps'), lines)
    // UI repair F5, F10 (red on 8baf37f: a pill, a pill and a red text of three widths): START SESSION full width at 44 px,
    // then EDIT · MAKE DEFAULT · DELETE in equal cells of one height
    const actionBoxes = async () => Promise.all(['Edit', 'Make default', 'Delete'].map((n) => opened.getByRole('button', { name: n, exact: true }).boundingBox()))
    const startBox = await opened.getByRole('button', { name: 'Start session' }).boundingBox()
    const cells = await actionBoxes()
    ok(startBox && Math.round(startBox.height) === 44 && cells.every((c) => c && Math.abs(c.width - cells[0].width) <= 1 && Math.round(c.height) === 44 && Math.round(c.y) === Math.round(cells[0].y)) && Math.round(startBox.width) > cells[0].width * 2.5,
      t('vault: START SESSION is full width, the three actions are equal cells on one row (UI repair F10)'), { startBox, cells })
    await snap(page, `w${width}-vault.png`)

    await ctx.setOffline(true)
    await opened.getByRole('button', { name: 'Start session' }).click()
    ok(await seen(opened.getByText('Couldn\'t start. Check your connection.')), t('offline: START SESSION says it could not start'))
    await opened.getByRole('button', { name: 'Delete' }).click()
    ok(await seen(opened.getByText('Couldn\'t save. Check your connection.')) && await row.isVisible(), t('offline: Delete says it could not save and keeps the workout'))
    await backOnline(ctx, page)
    await opened.getByRole('button', { name: 'Start session' }).click()
    await page.waitForURL(/\/workout/)
    await page.getByRole('checkbox').first().waitFor()
    ok(JSON.stringify(await exerciseNames(page)) === JSON.stringify(names) && await seen(page.getByRole('heading', { name: 'Full body · 30 min' })),
      t('vault: START SESSION starts a session with the saved exercises under its name'))
    await endSession(page)

    await page.goto(`${base}/vault`)
    if (!desktop) await row.click()
    await opened.getByRole('button', { name: 'Delete' }).click()
    ok(await seen(empty), t('vault: Delete removes it and the empty line is back'))
    const [{ n }] = await sql`SELECT count(*)::int AS n FROM vault_workouts WHERE account_id = ${A}`
    ok(n === 0, t('vault: Delete removes the row'), { rows: n })
    await page.reload()
    ok(await seen(empty), t('vault: still empty after a reload'), { url: page.url(), text: await pageText(page) })

    // Routines and the default (A1.4.3, plan Task 2.7)
    /** Opens a workout: under its row on the phone, on the right from 1024 px. Returns where its actions are. */
    const open = async (name) => {
      const r = page.getByRole('button', { name: new RegExp(`^${name}`) })
      if (desktop || (await r.getAttribute('aria-expanded')) === 'false') await r.click()
      return desktop ? page.getByRole('region', { name: 'Workout' }) : page.getByRole('listitem').filter({ has: r })
    }
    await call(page, 'POST', '/api/vault', ROW_AND_LEGS)
    await page.reload()
    ok(await vaultMeta(page, 'Row and legs') === 'Default · 39 min · 5 exercises', t('vault: a built routine reads Default · 39 min · 5 exercises'), await vaultMeta(page, 'Row and legs'))
    let shown = await open('Row and legs')
    const routineLines = await shown.locator('ol > li').evaluateAll((els) => els.map((e) => e.innerText.replace(/\s+/g, ' ').trim()))
    ok(routineLines[0] === 'Rowing, Stationary 15 min' && routineLines[1] === 'Barbell Squat 3 × 12', t('vault: an open routine reads 15 min on cardio, 3 × 12 on strength'), routineLines)
    ok(await shown.getByRole('button', { name: 'Make default' }).isDisabled() && await seen(shown.getByRole('button', { name: 'Edit' })), t('vault: the default has EDIT and a dimmed MAKE DEFAULT (the row keeps its shape)'))
    const upperSaved = await call(page, 'POST', '/api/vault', { custom: true, name: 'Upper day', exercises: [{ name: 'Pullups' }, { name: 'Incline Dumbbell Press' }] })
    ok(upperSaved.status === 200, t('vault: a second routine is saved'), upperSaved)
    await page.reload()
    await page.getByRole('button', { name: /^Upper day/ }).waitFor({ timeout: 10000 }).catch(async () => ok(false, t('vault: the second routine shows after a reload'), { url: page.url(), text: await page.locator('main').innerText().catch(() => '') }))
    ok(await vaultMeta(page, 'Upper day') === '12 min · 2 exercises', t('vault: a second routine is not the default'), await vaultMeta(page, 'Upper day'))
    shown = await open('Upper day')
    await snap(page, `w${width}-vault-routines.png`)
    await shown.getByRole('button', { name: 'Make default' }).click()
    ok(await until(async () => (await vaultMeta(page, 'Upper day')) === 'Default · 12 min · 2 exercises' && (await vaultMeta(page, 'Row and legs')) === '39 min · 5 exercises'), t('vault: MAKE DEFAULT moves the mark'))
    await page.reload()
    ok(await vaultMeta(page, 'Upper day') === 'Default · 12 min · 2 exercises', t('vault: the default survives a reload'))
    shown = await open('Row and legs')
    await ctx.setOffline(true)
    await shown.getByRole('button', { name: 'Make default' }).click()
    ok(await seen(shown.getByText('Couldn\'t save. Check your connection.')) && (await vaultMeta(page, 'Upper day')).startsWith('Default · '), t('offline: MAKE DEFAULT says it could not save and the mark stays'))
    await backOnline(ctx, page)
    // Gate 2 review m4, red on 5a8af31: after MAKE DEFAULT here, a default chosen on another device shows once the page
    // is read again (here by a Delete), instead of this screen's own choice
    await call(page, 'POST', '/api/vault', { custom: true, name: 'Third', exercises: [{ name: 'Plank' }] })
    await page.reload()
    shown = await open('Row and legs')
    await shown.getByRole('button', { name: 'Make default' }).click()
    await until(async () => (await vaultMeta(page, 'Row and legs')).startsWith('Default · '))
    await call(page, 'PUT', '/api/settings', { defaultVaultId: upperSaved.body?.id })
    shown = await open('Third')
    await shown.getByRole('button', { name: 'Delete' }).click()
    ok(await until(async () => (await vaultMeta(page, 'Upper day')) === 'Default · 12 min · 2 exercises' && !(await vaultMeta(page, 'Row and legs')).startsWith('Default')),
      t('vault: a default made on another device shows after the page is read again (Gate 2 review m4)'), [await vaultMeta(page, 'Upper day'), await vaultMeta(page, 'Row and legs')])
    shown = await open('Upper day')
    await shown.getByRole('button', { name: 'Delete' }).click()
    ok(await until(async () => (await vaultMeta(page, 'Row and legs')) === 'Default · 39 min · 5 exercises'), t('vault: deleting the default hands the mark to the oldest'))

    // Spec update 3 (U3.4, flows 29 and 32; plan Task 2.4): two lists, Automatic above Manual, one default across both
    const listHeadings = () => page.locator('main section:not([aria-label]) > h2').allInnerTexts()
    ok((await listHeadings()).join() === 'Manual' && await vaultList(page, 'Row and legs') === 'Manual', t('two lists: only manual routines → no Automatic heading'), await listHeadings())
    await call(page, 'POST', '/api/vault', { custom: true, origin: 'automatic', name: 'Full body · 45 min', exercises: [{ name: 'Running, Treadmill', minutes: 5 }, { name: 'Hack Squat' }, { name: 'Pull Through' }] })
    await page.reload()
    ok((await listHeadings()).join() === 'Automatic,Manual' && await vaultList(page, 'Full body · 45 min') === 'Automatic' && await vaultList(page, 'Row and legs') === 'Manual',
      t('two lists: Automatic above Manual, each row under its own'), await listHeadings())
    await snap(page, `w${width}-vault-two-lists.png`)
    shown = await open('Full body · 45 min')
    await shown.getByRole('button', { name: 'Edit' }).click()
    const eb = sheet(page)
    ok(await seen(eb.getByRole('heading', { name: 'Edit routine' })) && (await eb.getByRole('radiogroup', { name: 'Mode' }).count()) === 0 && (await eb.getByRole('heading', { name: 'Length' }).count()) === 0 && (await eb.getByRole('button', { name: 'Roll again' }).count()) === 0,
      t('two lists: EDIT on an automatic routine has no mode row, no Length and no ROLL AGAIN (flow 29)'))
    const editRoutine = eb.getByRole('region', { name: 'Routine' })
    await eb.getByRole('button', { name: 'Remove Pull Through', exact: true }).click()
    await eb.getByLabel('Minutes of Running, Treadmill').selectOption('10')
    if (!desktop) await eb.getByRole('button', { name: 'Add exercises' }).click()
    // Spec update 6 (Task 1.3): ADD EXERCISES has the library's five tabs in one row, nothing sideways
    const addTabs = eb.getByRole('radiogroup', { name: 'Body group' }).filter({ visible: true })
    const addTabNames = await addTabs.locator('label').evaluateAll((els) => els.map((e) => e.innerText.trim().split(/\s+/)[0]))
    ok(addTabNames.join() === 'Upper,Lower,Core,Cardio,Kettlebell' && await fitsOneRow(addTabs) && await noSideways(page),
      t('vault: ADD EXERCISES shows the five tabs in one row, no sideways scroll'), addTabNames)
    await tapLibrary(eb, 'Upper', 'Hammer Curls')
    if (!desktop) await eb.getByRole('button', { name: 'Done' }).click()
    await drag(page, editRoutine.getByRole('button', { name: 'Move Hack Squat', exact: true }), editRoutine.locator('li').filter({ hasText: 'Running, Treadmill' }), { touch: width < 768 })
    // the drop settles first (dnd-kit's placeholder row stays for its animation)
    const edited = () => editRoutine.locator('li').evaluateAll((els) => els.map((e) => e.innerText.split('\n')[0]).join('|'))
    ok(await until(async () => (await edited()) === 'Hack Squat|Running, Treadmill|Hammer Curls'), t('two lists: drag, ✕, add and minutes work in EDIT of an automatic routine (flow 29)'), await edited())
    await eb.getByLabel('Name').fill('Full body, mine')
    await eb.getByRole('button', { name: 'Save' }).click()
    await sheetClosed(page)
    ok(await until(async () => (await vaultList(page, 'Full body, mine')) === 'Automatic'), t('two lists: an edited automatic routine stays under Automatic (flow 29)'), await vaultList(page, 'Full body, mine'))
    shown = await open('Full body, mine')
    await shown.getByRole('button', { name: 'Make default' }).click()
    ok(await until(async () => (await vaultMeta(page, 'Full body, mine')).startsWith('Default · ') && !(await vaultMeta(page, 'Row and legs')).startsWith('Default')),
      t('two lists: MAKE DEFAULT on the automatic one takes the mark from the manual one (flow 32)'), [await vaultMeta(page, 'Full body, mine'), await vaultMeta(page, 'Row and legs')])
    await tapTrain(page)
    await segment(lengthPicker(page), 'Custom').click()
    ok(await seen(page.getByText(/^Full body, mine · \d+ min$/)), t('two lists: Train\'s Custom names the automatic default (flow 32)'), await pageText(page))
    await startSession(page, 'Custom', false)
    ok(await seen(page.getByRole('heading', { name: 'Full body, mine' })) && (await exerciseNames(page)).join('|') === 'Hack Squat|Running, Treadmill|Hammer Curls', t('two lists: Custom starts it (flow 32)'), await exerciseNames(page))
    await endSession(page)

    await page.goto(`${base}/vault?open=new`)
    ok(await seen(sheet(page).getByRole('heading', { name: 'New routine' })) && await sheet(page).getByRole('radio', { name: 'Automatic' }).isChecked() && await seen(sheet(page).getByRole('heading', { name: 'Length' })), t('vault: /vault?open=new opens the builder in Automatic with the Length tile'))
    await clearVault()

    ok(page.errors.length === 0, t('vault: no page errors'), page.errors)
    await ctx.close()
  },

  /** The routine builder (A1.4.4, flows 13, 17, 20, 23; plan Task 2.8): build Row and legs, edit it, the limits. */
  async routines(browser, width, t) {
    await clearVault()
    await resetSettings()
    const { ctx, page } = await newPage(browser, width)
    await signIn(page, base)
    const phone = width < 1024
    const b = page.getByRole('dialog', { name: /^(New routine|Edit routine|Add exercises)$/ }) // not the question sheet
    const library = b.getByRole('region', { name: 'Library' })
    const routine = b.getByRole('region', { name: 'Routine' })
    const tabs = b.getByRole('radiogroup', { name: 'Body group' })
    const modes = b.getByRole('radiogroup', { name: 'Mode' })
    /** Manual: the list with ADD EXERCISES (a new routine opens in Automatic) */
    const manual = async () => { if ((await modes.count()) && !(await modes.getByRole('radio', { name: 'Manual' }).isChecked())) await segment(modes, 'Manual').click() }
    const total = async () => (await b.getByText(/^\d+ min · \d+ exercises?$/).innerText()).replace(/\s+/g, ' ').trim() // the bar draws it on two lines
    const tap = (tab, name) => tapLibrary(b, tab, name)
    const toLibrary = async () => { await manual(); if (phone) await b.getByRole('button', { name: 'Add exercises' }).click() }
    const toRoutine = async () => { if (phone) await b.getByRole('button', { name: 'Done' }).click() }
    const listed = () => routine.locator('li').evaluateAll((els) => els.map((e) => e.innerText.split('\n')[0]))
    /** The open Vault workout's lines: the open row on the phone, the panel from lg (the hidden copy is skipped). */
    const shownLines = () => page.locator('main ol > li').evaluateAll((els) => els.filter((e) => e.offsetParent).map((e) => e.innerText.replace(/\s+/g, ' ').trim()))
    const save = b.getByRole('button', { name: 'Save' })

    // Flow 13: build the first routine
    await page.goto(`${base}/vault`)
    await page.getByRole('button', { name: 'New routine' }).click()
    ok(await seen(b.getByRole('heading', { name: 'New routine' })) && await seen(b.getByText('No exercises yet.')) && await total() === '0 min · 0 exercises' && await save.isDisabled(),
      t('builder: opens empty, 0 min · 0 exercises, SAVE disabled'))
    // UI repair F3 (red on 8baf37f: nothing locked the page under the builder, iOS handed the gesture through)
    ok((await page.evaluate(() => getComputedStyle(document.body).overflow)) === 'hidden', t('builder: the page under the builder is locked (UI repair F3)'))
    // UI repair F6 (red on 8baf37f: a 56 px SAVE beside plain text): one 44 px button beside the total in the bar
    const saveBox = await save.boundingBox()
    ok(saveBox && Math.round(saveBox.height) === 44, t('builder: SAVE in the bar is 44 px (UI repair F6)'), saveBox)
    // UI repair F11 (red on 8baf37f: no mode row): the builder opens in Automatic; Manual has no Length tile
    ok(await modes.getByRole('radio', { name: 'Automatic' }).isChecked() && await seen(b.getByRole('heading', { name: 'Length' })), t('builder: a new routine opens in Automatic with the Length tile (UI repair F11)'))
    await segment(modes, 'Manual').click()
    ok((await b.getByRole('heading', { name: 'Length' }).count()) === 0 && (await b.getByRole('button', { name: 'Roll again' }).count()) === 0 && (phone ? await seen(b.getByRole('button', { name: 'Add exercises' })) : true),
      t('builder: Manual shows no length control, only the list with ADD EXERCISES (UI repair F11)'))
    await toLibrary()
    await tap('Cardio', 'Rowing, Stationary')
    ok(await total() === '10 min · 1 exercise' && (await library.getByRole('button').filter({ hasText: 'Rowing, Stationary' }).getAttribute('aria-pressed')) === 'true', t('builder: rowing → 10 min · 1 exercise, marked as added'), await total())
    await tap('Lower', 'Barbell Squat')
    ok(await total() === '16 min · 2 exercises', t('builder: Barbell Squat → 16 min · 2 exercises'), await total())
    // Finish review R1 (red on e18ed17 at 375: the hidden desktop copy of the tabs took the check, the bar showed none chosen)
    ok(await tabs.getByRole('radio', { name: /^Lower/ }).isChecked(), t('builder: the tapped tab shows as chosen (UI repair finish review R1)'))
    for (const name of LEGS.slice(1)) await tap('Lower', name)
    ok(await total() === '34 min · 5 exercises', t('builder: the fifth → 34 min · 5 exercises'), await total())
    await snap(page, `w${width}-builder-library.png`)
    await toRoutine()
    ok(JSON.stringify(await listed()) === JSON.stringify(['Rowing, Stationary', ...LEGS]), t('builder: the routine lists them in the order tapped'), await listed())
    const rowingMinutes = b.getByLabel('Minutes of Rowing, Stationary')
    ok((await rowingMinutes.inputValue()) === '10' && await seen(routine.getByText('3 × 12', { exact: true }).first()), t('builder: rowing has the minutes picker at 10, strength reads 3 × 12'))
    // Finish review R1: iOS zooms the page into a form control under 16 px; the app's touch targets are 44 px
    const pickerSize = await rowingMinutes.evaluate((el) => ({ font: parseFloat(getComputedStyle(el).fontSize), drawn: el.clientHeight, target: el.getBoundingClientRect().height }))
    // UI repair F12 (red on 8baf37f: a 44 px navy pill in the row): a value chip drawn at most 32 px on the meta line, 16 px text, still a 44 px target (finish review R1)
    ok(pickerSize.font >= 16 && pickerSize.drawn <= 32 && pickerSize.target >= 44, t('builder: the minutes value is a chip drawn at most 32 px, a 44 px target, 16 px text (UI repair F12)'), pickerSize)
    await rowingMinutes.selectOption('15')
    ok(await total() === '39 min · 5 exercises', t('builder: rowing at 15 → 39 min · 5 exercises'), await total())
    await save.click()
    ok(await seen(b.getByText('Give it a name.')) && await b.isVisible(), t('builder: SAVE without a name says "Give it a name." and stays'))
    await b.getByLabel('Name').fill('Row and legs')
    await snap(page, `w${width}-builder-routine.png`)
    // Flow 23: SAVE without a connection keeps everything on screen
    await ctx.setOffline(true)
    await save.click()
    ok(await seen(b.getByText('Couldn\'t save. Check your connection.')) && await b.isVisible() && await total() === '39 min · 5 exercises', t('offline: SAVE says it could not save and keeps the builder'))
    await backOnline(ctx, page)
    await save.click()
    ok(await sheetClosed(page) && await until(async () => (await vaultMeta(page, 'Row and legs')) === 'Default · 39 min · 5 exercises'), t('builder: SAVE lists Row and legs in the Vault as the default, 39 min'))

    // Flow 17: change it
    if (phone) await page.getByRole('button', { name: /^Row and legs/ }).click()
    await page.getByRole('button', { name: 'Edit', exact: true }).click()
    ok(await seen(b.getByRole('heading', { name: 'Edit routine' })) && (await b.getByLabel('Name').inputValue()) === 'Row and legs' && await total() === '39 min · 5 exercises', t('EDIT: the builder opens filled'))
    await b.getByLabel('Minutes of Rowing, Stationary').selectOption('20')
    await b.getByRole('button', { name: 'Remove Standing Calf Raises' }).click()
    await toLibrary()
    await tap('Upper', 'Hammer Curls')
    await toRoutine()
    ok(await total() === '44 min · 5 exercises', t('EDIT: rowing 20, one out, one in → 44 min · 5 exercises'), await total())
    // Flow 20: Back with changes asks first; Keep editing keeps them
    await b.getByRole('button', { name: 'Back', exact: true }).click()
    // UI repair F6 (red on 8baf37f: the question replaced the footer): a question is a sheet, like End session
    const changesQ = question(page, 'Discard your changes?')
    ok(await seen(changesQ.getByRole('heading', { name: 'Discard your changes?' })) && await b.isVisible(), t('EDIT: Back with changes asks "Discard your changes?" in a sheet (UI repair F6)'))
    await changesQ.getByRole('button', { name: 'Keep editing' }).click()
    ok(await total() === '44 min · 5 exercises' && (await listed()).includes('Hammer Curls'), t('Keep editing: nothing is lost'))
    await save.click()
    await sheetClosed(page)
    await page.reload()
    ok(await vaultMeta(page, 'Row and legs') === 'Default · 44 min · 5 exercises', t('EDIT: the Vault reads 44 min after a reload'), await vaultMeta(page, 'Row and legs'))
    if (phone) await page.getByRole('button', { name: /^Row and legs/ }).click()
    const lines = await shownLines()
    ok(JSON.stringify(lines) === JSON.stringify(['Rowing, Stationary 20 min', 'Barbell Squat 3 × 12', 'Leg Extensions 3 × 12', 'Lying Leg Curls 3 × 12', 'Hammer Curls 3 × 12']), t('EDIT: the list follows'), lines)

    // The limits: over 180 min SAVE is off; a 21st exercise cannot be added. Then Back → DISCARD drops the draft
    await page.getByRole('button', { name: 'New routine' }).click()
    await toLibrary()
    for (const name of CARDIO) await tap('Cardio', name)
    await segment(tabs, 'Upper').click()
    const upperRows = library.getByRole('button')
    for (let i = 0; i < 8; i++) await upperRows.nth(i).click()
    await toRoutine()
    // UI repair F13 (red on 8baf37f at 375: "Barbell Bench Press - Medium Grip" wrapped): every name in the list is one line
    const heights = await nameHeights(routine)
    ok(heights.length === 11 && heights.every(([, h]) => h <= 26), t('builder: every exercise name is drawn on one line, cut with an ellipsis when longer (UI repair F13, DESIGN §5)'), heights)
    for (const name of CARDIO) await b.getByLabel(`Minutes of ${name}`).selectOption('45')
    ok(await total() === '183 min · 11 exercises' && await seen(b.getByText('Keep it under 3 hours.')) && await save.isDisabled(), t('builder: over 180 min says "Keep it under 3 hours." and SAVE is off'), await total())
    await toLibrary()
    for (let i = 8; i < 17; i++) await upperRows.nth(i).click()
    ok(await total() === '237 min · 20 exercises' && await upperRows.nth(17).isDisabled() && (await upperRows.nth(17).getAttribute('aria-pressed')) === 'false', t('builder: at 20 a 21st cannot be added'), await total())
    await toRoutine() // on the phone Back in the Add view returns to the routine (the same as DONE); the question comes from the routine view
    await b.getByRole('button', { name: 'Back', exact: true }).click()
    ok(await seen(question(page, 'Discard this routine?').getByRole('heading', { name: 'Discard this routine?' })), t('builder: Back on a new routine asks "Discard this routine?" in a sheet'))
    await discard(page)
    ok((await page.getByRole('button', { name: /^Row and legs/ }).count()) === 1 && (await vaultCount()) === 1, t('DISCARD: the builder closes, nothing stored'))
    // Finish review R4 (red on e18ed17: the overlay closed under the still-open sheet, so focus fell to <body>)
    const focused = await page.evaluate(() => `${document.activeElement?.tagName} ${document.activeElement?.textContent?.trim().slice(0, 30)}`)
    ok(focused === 'BUTTON New routine', t('DISCARD: focus returns to NEW ROUTINE (UI repair finish review R4)'), focused)
    ok((await page.evaluate(() => getComputedStyle(document.body).overflow)) !== 'hidden', t('builder: the page scrolls again once the builder is closed'))
    await page.getByRole('button', { name: 'New routine' }).click()
    await page.keyboard.press('Escape')
    ok(await sheetClosed(page), t('builder: Escape without changes closes it'))

    // Spec update 2, flows 24 to 27: the grip moves a row. A held touch on the phone; the keyboard and the mouse from 768 px
    const touch = width < 768
    const grip = (name) => routine.getByRole('button', { name: `Move ${name}`, exact: true }) // not "Remove …"
    const rowOf = (name) => routine.locator('li').filter({ hasText: name })
    const inOrder = async (want) => JSON.stringify(await listed()) === JSON.stringify(want)
    const press = async (key) => { await page.keyboard.press(key); await page.waitForTimeout(150) }
    /** The lifted row as drawn: in the top layer, a white tile with a navy outline, no shadow. */
    const lifted = () => routine.locator('li[data-dnd-dragging]').evaluate((el) => {
      const s = getComputedStyle(el)
      return [el.matches(':popover-open'), s.backgroundColor, s.outlineColor, s.outlineWidth, s.boxShadow].join()
    }).catch((e) => e.message.split('\n')[0])
    const LIFTED = 'true,rgb(255, 255, 255),rgb(26, 59, 89),2px,none'
    /** Opens a Vault workout: its row on the phone, the panel from lg. Its actions are then the visible ones. */
    const openWorkout = async (name) => {
      const row = page.getByRole('button', { name: new RegExp(`^${name}`) })
      if ((await row.getAttribute('aria-expanded')) !== 'true') await row.click()
    }
    const action = (name) => page.getByRole('button', { name, exact: true }).filter({ visible: true })
    const ROW_FIRST = ['Rowing, Stationary', 'Barbell Squat', 'Leg Extensions']
    const SQUAT_LAST = ['Rowing, Stationary', 'Leg Extensions', 'Barbell Squat']

    await page.getByRole('button', { name: 'New routine' }).click()
    await toLibrary()
    for (const name of ROW_FIRST.slice(1)) await tap('Lower', name)
    await tap('Cardio', 'Rowing, Stationary')
    await toRoutine()
    const before = await total()
    ok(await inOrder([...ROW_FIRST.slice(1), ROW_FIRST[0]]) && (await routine.getByRole('button', { name: /^Move / }).count()) === 3, t('drag: every row has a grip; rowing was added last'), await listed())
    let look
    const lookAndSnap = async (file) => { look = await lifted(); await snap(page, `w${width}-${file}.png`) }
    if (touch) {
      // Flow 24 on the phone: hold rowing's grip, drag it above the squat
      await drag(page, grip('Rowing, Stationary'), rowOf('Barbell Squat'), { touch, during: () => lookAndSnap('builder-drag') })
    } else {
      // Flow 27: rowing's grip, Space, ArrowUp twice, Space
      await grip('Rowing, Stationary').focus()
      for (const key of ['Space', 'ArrowUp', 'ArrowUp']) await press(key)
      await lookAndSnap('builder-drag')
      await press('Space')
    }
    ok(await until(() => inOrder(ROW_FIRST)) && await total() === before,
      t(touch ? 'drag: a held touch on rowing\'s grip puts it above the squat; the total stays (flow 24)' : 'drag: Space, ArrowUp twice, Space on rowing\'s grip puts it first; the total stays (flow 27)'), [await listed(), await total()])
    ok(look === LIFTED, t('drag: the lifted row is a white tile with a navy outline in the top layer, no shadow'), look)
    if (touch) {
      // Flow 25: a finger on a name, or on a grip without the hold, never moves a row
      await drag(page, routine.getByText('Barbell Squat', { exact: true }), rowOf('Leg Extensions'), { touch, hold: 0 })
      await drag(page, grip('Barbell Squat'), rowOf('Leg Extensions'), { touch, hold: 0 })
      await page.waitForTimeout(500)
      ok(await inOrder(ROW_FIRST), t('drag: a swipe on a name or on a grip without the hold leaves the order (flow 25)'), await listed())
    } else {
      await grip('Barbell Squat').focus()
      for (const key of ['Space', 'ArrowDown', 'Escape']) await press(key)
      ok(await until(() => inOrder(ROW_FIRST)) && await b.isVisible() && (await question(page, 'Discard this routine?').count()) === 0, t('drag: Escape mid-drag puts the row back; the builder stays and does not ask'), await listed())
      await drag(page, routine.getByText('Barbell Squat', { exact: true }), rowOf('Leg Extensions'))
      ok(await inOrder(ROW_FIRST), t('drag: a mouse drag on a name leaves the order'), await listed())
    }
    await b.getByLabel('Name').fill('Row first')
    await save.click()
    await sheetClosed(page)
    await openWorkout('Row first')
    ok(JSON.stringify(await shownLines()) === JSON.stringify(['Rowing, Stationary 10 min', 'Barbell Squat 3 × 12', 'Leg Extensions 3 × 12']), t('drag: SAVE stores the order; the Vault lists rowing first (flow 24)'), await shownLines())
    await action('Start session').click()
    await page.waitForURL(/\/workout/)
    await tickButton(page, 0).waitFor()
    ok((await exerciseNames(page)).join() === ROW_FIRST.join(), t('drag: START SESSION opens a session whose first row is rowing (flow 24)'), await exerciseNames(page))
    await endSession(page)

    // EDIT: the squat to the end. A reorder alone is a change (flow 26)
    await page.goto(`${base}/vault`)
    await openWorkout('Row first')
    await action('Edit').click()
    await seen(b.getByRole('heading', { name: 'Edit routine' }))
    if (!touch) {
      // Escape in a mouse drag, nothing changed yet: the row goes back and the builder stays open
      await drag(page, grip('Barbell Squat'), rowOf('Leg Extensions'), { during: () => press('Escape') })
      ok(await until(() => inOrder(ROW_FIRST)) && await b.isVisible(), t('drag: Escape in a mouse drag puts the row back; the builder stays open'), await listed())
    }
    await drag(page, grip('Barbell Squat'), rowOf('Leg Extensions'), { touch, during: () => lookAndSnap('builder-drag-edit') })
    ok(await until(() => inOrder(SQUAT_LAST)) && look === LIFTED, t(`drag: ${touch ? 'a held touch' : 'the mouse'} on the squat's grip moves it to the end`), [await listed(), look])
    await b.getByRole('button', { name: 'Back', exact: true }).click()
    ok(await seen(question(page, 'Discard your changes?')), t('drag: Back after a reorder only asks "Discard your changes?" (flow 26)'))
    await question(page, 'Discard your changes?').getByRole('button', { name: 'Keep editing' }).click()
    ok(await inOrder(SQUAT_LAST), t('drag: Keep editing keeps the new order (flow 26)'), await listed())
    await save.click()
    await sheetClosed(page)
    await page.reload()
    await openWorkout('Row first')
    ok(JSON.stringify(await shownLines()) === JSON.stringify(['Rowing, Stationary 10 min', 'Leg Extensions 3 × 12', 'Barbell Squat 3 × 12']), t('drag: the edited order reads back in the Vault after a reload'), await shownLines())

    // Spec update 3, flows 28, 30, 34, 35 (plan Task 2.3): Create automatically in a new routine
    await clearVault()
    await page.goto(`${base}/vault`)
    await page.getByRole('button', { name: 'New routine' }).click()
    const lengths = b.getByRole('radiogroup', { name: 'Length' })
    const roll = b.getByRole('button', { name: 'Roll again' })
    const nameField = b.getByLabel('Name')
    const automaticOk = (names, focus = 'full-body') => names.length > 1 && CARDIO.includes(names[0])
      && names.slice(1).every((n) => getExerciseByName(n)?.mechanic === 'compound' && FOCUSES[focus].tabs.includes(getExerciseByName(n).tab) && !VESIVESKI_LACKS.includes(n))
    ok(await seen(b.getByRole('heading', { name: 'Length' })) && (await lengths.getByRole('radio', { checked: true }).count()) === 0 && (await roll.count()) === 0,
      t('automatic: a new routine opens in Automatic with the Length tile, no length chosen and no ROLL AGAIN'))
    await segment(lengths, '45 min').click()
    const first = await listed()
    ok(first.length === 7 && automaticOk(first) && (await b.getByLabel(`Minutes of ${first[0]}`).inputValue()) === '5' && await total() === '41 min · 7 exercises' && (await nameField.inputValue()) === 'Full body · 45 min',
      t('automatic: 45 min → cardio at 5 min, six Keila Vesiveski has, 41 min · 7 exercises, named Full body · 45 min (flow 28)'), { first, total: await total(), name: await nameField.inputValue() })
    await snap(page, `w${width}-builder-automatic.png`)
    await segment(lengths, '45 min').click()
    ok(JSON.stringify(await listed()) === JSON.stringify(first) && await total() === '41 min · 7 exercises', t('automatic: tapping the chosen length again changes nothing (finish review R3)'), await listed())
    await roll.click()
    const second = await listed()
    ok(second.length === 7 && automaticOk(second) && second.every((n, i) => n !== first[i]) && await total() === '41 min · 7 exercises' && (await nameField.inputValue()) === 'Full body · 45 min',
      t('automatic: ROLL AGAIN draws another exercise at every place; total and name stay'), { first, second })
    // Flow 34: a typed name survives ROLL AGAIN and another length; an empty one, or the one filled last, is filled
    await nameField.fill('Leg day')
    await roll.click()
    await segment(lengths, '60 min').click()
    ok((await nameField.inputValue()) === 'Leg day' && await total() === '59 min · 10 exercises' && automaticOk(await listed()), t('automatic: a typed name survives ROLL AGAIN and 60 min; 60 → 59 min · 10 exercises (flow 34)'), [await nameField.inputValue(), await total()])
    await nameField.fill('')
    await segment(lengths, '30 min').click()
    const name30 = await nameField.inputValue()
    await segment(lengths, '45 min').click()
    ok(name30 === 'Full body · 30 min' && (await nameField.inputValue()) === 'Full body · 45 min', t('automatic: an empty name is filled, and the filled one follows the length'), [name30, await nameField.inputValue()])
    // After filling it is the builder of today: the minutes picker, ✕, drag
    const filled = await listed()
    await b.getByLabel(`Minutes of ${filled[0]}`).selectOption('10')
    await b.getByRole('button', { name: `Remove ${filled.at(-1)}`, exact: true }).click()
    await drag(page, grip(filled[1]), rowOf(filled[0]), { touch })
    ok(await until(() => inOrder([filled[1], filled[0], ...filled.slice(2, -1)])) && await total() === '40 min · 6 exercises', t('automatic: the minutes picker, ✕ and drag work on the filled list'), [await listed(), await total()])
    // Flow 35: Back asks; Discard stores nothing
    await b.getByRole('button', { name: 'Back', exact: true }).click()
    ok(await seen(question(page, 'Discard this routine?')), t('automatic: Back after Create automatically asks "Discard this routine?" (flow 35)'))
    await discard(page)
    ok((await vaultCount()) === 0, t('automatic: Discard closes it and stores nothing (flow 35)'))
    // Flow 28 to the end: SAVE puts it under Automatic
    await page.getByRole('button', { name: 'New routine' }).click()
    await segment(lengths, '45 min').click()
    await save.click()
    ok(await sheetClosed(page) && await until(async () => (await vaultList(page, 'Full body · 45 min')) === 'Automatic'), t('automatic: SAVE lists it under Automatic (flow 28)'), await vaultList(page, 'Full body · 45 min'))
    // Spec update 6 (§4.4, plan Task 3.1): the builder's Focus row; a Kettlebell routine made the default and started from Custom
    await page.getByRole('button', { name: 'New routine' }).click()
    const focuses = b.getByRole('radiogroup', { name: 'Focus' })
    ok(await seen(b.getByRole('heading', { name: 'Focus' })) && await focuses.getByRole('radio', { name: 'Full body' }).isChecked()
      && (await focuses.getByRole('radio').count()) === 4 && await fitsOneRow(focuses) && await noSideways(page),
      t('focus: the builder opens on Full body; Full body, Upper, Lower, Kettlebell in one row, nothing sideways'), await focuses.innerText())
    await segment(focuses, 'Kettlebell').click()
    ok((await listed()).length === 0 && (await nameField.inputValue()) === '' && (await roll.count()) === 0, t('focus: a focus tap with no length draws nothing (spec §4.4)'), await listed())
    await segment(lengths, '45 min').click()
    const kb = await listed()
    ok(kb.length === 7 && automaticOk(kb, 'kettlebell') && await total() === '41 min · 7 exercises' && (await nameField.inputValue()) === 'Kettlebell · 45 min',
      t('focus: Kettlebell → 45 min: cardio, then 6 kettlebell exercises, 41 min · 7 exercises, named Kettlebell · 45 min'), { kb, name: await nameField.inputValue() })
    await snap(page, `w${width}-builder-kettlebell.png`)
    await roll.click()
    const kbAgain = await listed()
    ok(kbAgain.join() !== kb.join() && kbAgain.length === 7 && automaticOk(kbAgain, 'kettlebell') && await focuses.getByRole('radio', { name: 'Kettlebell' }).isChecked()
      && (await nameField.inputValue()) === 'Kettlebell · 45 min', t('focus: ROLL AGAIN draws again and keeps Kettlebell'), { kb, kbAgain })
    await segment(focuses, 'Upper').click()
    const up = await listed()
    ok(up.length === 7 && automaticOk(up, 'upper') && (await nameField.inputValue()) === 'Upper · 45 min' && await lengths.getByRole('radio', { name: '45 min' }).isChecked(),
      t('focus: Upper with 45 min picked refills in Upper and the name follows'), { up, name: await nameField.inputValue() })
    await nameField.fill('Bells')
    await segment(focuses, 'Kettlebell').click()
    ok((await nameField.inputValue()) === 'Bells' && automaticOk(await listed(), 'kettlebell'), t('focus: a typed name stays when the focus changes'), await nameField.inputValue())
    await nameField.fill('')
    await segment(lengths, '30 min').click()
    await segment(lengths, '45 min').click()
    await save.click()
    ok(await sheetClosed(page) && await until(async () => (await vaultList(page, 'Kettlebell · 45 min')) === 'Automatic'), t('focus: SAVE lists Kettlebell · 45 min under Automatic'), await vaultList(page, 'Kettlebell · 45 min'))
    await openWorkout('Kettlebell · 45 min')
    await action('Make default').click()
    await tapTrain(page)
    await segment(lengthPicker(page), 'Custom').click()
    ok(await seen(page.getByText(/^Kettlebell · 45 min · \d+ min$/)), t('focus: MAKE DEFAULT → Train\'s Custom names Kettlebell · 45 min'), await pageText(page))
    await startSession(page, 'Custom', false)
    const [kbSession] = await sql`SELECT focus FROM workout_sessions WHERE account_id = ${A} AND completed_at IS NULL`
    const kbRows = await exerciseNames(page)
    ok(kbSession?.focus === 'kettlebell' && await seen(page.getByRole('heading', { name: 'Kettlebell · 45 min' })), t('focus: Custom START of the Kettlebell routine → session focus kettlebell'), kbSession?.focus)
    const kbHinge = kbRows.findIndex((n) => getExerciseByName(n)?.pattern === 'hinge')
    await page.getByRole('button', { name: `Swap ${kbRows[kbHinge]}`, exact: true }).click()
    const kbSwapped = (await exerciseNames(page))[kbHinge]
    ok(kbHinge > 0 && kbSwapped !== kbRows[kbHinge] && getExerciseByName(kbSwapped)?.tab === 'kettlebell', t('focus: the dice in that session stays in Kettlebell'), [kbRows[kbHinge], kbSwapped])
    await endSession(page)
    await page.goto(`${base}/vault`)
    // Flow 30 (UI repair: the mode is chosen, not inferred): a routine built in Manual is saved under Manual; switching
    // modes never discards the list, only a length tap replaces it
    await page.getByRole('button', { name: 'New routine' }).click()
    await toLibrary()
    await tap('Lower', 'Barbell Squat')
    await toRoutine()
    ok((await b.getByRole('heading', { name: 'Length' }).count()) === 0 && (await roll.count()) === 0 && (await listed()).join() === 'Barbell Squat', t('manual: the list, no Length tile, no ROLL AGAIN (flow 30)'))
    await segment(modes, 'Automatic').click()
    ok(await seen(b.getByRole('heading', { name: 'Length' })) && (await listed()).join() === 'Barbell Squat' && (await lengths.getByRole('radio', { checked: true }).count()) === 0, t('manual → Automatic: the Length tile shows above the list; the list stays until a length is tapped'))
    // Finish review R3 (red on e18ed17: SAVE was on and stored the list under Manual while the mode row said Automatic)
    ok(await save.isDisabled(), t('manual → Automatic without a length: SAVE waits for a length (UI repair finish review R3)'))
    await segment(modes, 'Manual').click()
    ok((await b.getByRole('heading', { name: 'Length' }).count()) === 0 && (await listed()).join() === 'Barbell Squat', t('Automatic → Manual: the list stays, the Length tile goes'))
    await toLibrary()
    await tap('Kettlebell', 'Goblet Squat')
    await toRoutine()
    await nameField.fill('By hand')
    await save.click()
    ok(await sheetClosed(page) && await until(async () => (await vaultList(page, 'By hand')) === 'Manual'), t('manual: SAVE lists it under Manual (flow 30)'), await vaultList(page, 'By hand'))
    // Filled in Automatic, switched to Manual: the list stays and is saved under Manual (U4.3)
    await page.getByRole('button', { name: 'New routine' }).click()
    await segment(lengths, '30 min').click()
    const filledCount = (await listed()).length
    await segment(modes, 'Manual').click()
    ok(filledCount >= 2 && (await listed()).length === filledCount && (await b.getByRole('heading', { name: 'Length' }).count()) === 0, t('Automatic → Manual after a length: the filled list stays, the Length tile goes'), filledCount)
    await nameField.fill('Switched')
    await save.click()
    ok(await sheetClosed(page) && await until(async () => (await vaultList(page, 'Switched')) === 'Manual'), t('Automatic → Manual after a length: saved under Manual (U4.3)'), await vaultList(page, 'Switched'))
    if (!phone) {
      // From lg the library is always beside the routine: adding by hand in Automatic switches the mode to Manual (U4.2 tenet 23)
      await page.getByRole('button', { name: 'New routine' }).click()
      // Finish review R6 (red on e18ed17: the tabs sat inside the library's scroller and left the view with it)
      const tabsY = async () => Math.round((await tabs.boundingBox()).y)
      const tabsBefore = await tabsY()
      await library.locator('ul').evaluate((ul) => { ul.closest('[class*="overflow-y-auto"]').scrollTop = 600 })
      const tabsAfter = await tabsY()
      ok(tabsAfter === tabsBefore, t('desktop: the library tabs stay put while the library scrolls (UI repair finish review R6)'), { tabsBefore, tabsAfter })
      await tap('Kettlebell', 'Goblet Squat')
      ok(await modes.getByRole('radio', { name: 'Manual' }).isChecked() && (await b.getByRole('heading', { name: 'Length' }).count()) === 0, t('desktop: a hand-picked exercise in Automatic turns the mode to Manual'))
      await b.getByRole('button', { name: 'Back', exact: true }).click()
      await discard(page)
    }
    // UI repair F13, the whole library: the 20 longest names, one line each at this width
    const longest = [...CATALOG].sort((a, b) => b.name.length - a.name.length).slice(0, 20)
    await page.getByRole('button', { name: 'New routine' }).click()
    await toLibrary()
    for (const tabName of ['Upper', 'Lower', 'Core', 'Cardio', 'Kettlebell']) { // each tab once: every longest name it lists
      await segment(tabs, tabName).click()
      const listedNames = await library.getByRole('button').evaluateAll((els) => els.map((e) => e.innerText.split('\n')[0].trim()))
      for (const x of longest) if (listedNames.includes(x.name)) await library.getByRole('button').filter({ hasText: x.name }).click()
    }
    await toRoutine()
    const longHeights = await nameHeights(routine)
    ok(longHeights.length === 20 && longHeights.every(([, h]) => h <= 26), t('builder: the 20 longest names in the library each stay on one line (UI repair F13; a long name is cut, DESIGN §5)'), longHeights.filter(([, h]) => h > 26))
    await b.getByRole('button', { name: 'Back', exact: true }).click()
    await discard(page)

    ok(page.errors.length === 0, t('routines: no page errors'), page.errors)
    await ctx.close()
    await clearVault()
    await clearSessions()
  },

  /** Settings (spec 4.10, flow 10; plan Task 2.3): sets per exercise, the membership box, the account. */
  async settings(browser, width, t) {
    await resetSettings()
    const { ctx, page } = await newPage(browser, width)
    await signIn(page, base)
    await page.goto(`${base}/settings`)
    // Spec update 6 (D5): no Default length tile; Train opens on the last start instead
    ok(await seen(page.getByRole('heading', { name: 'Sets per exercise' })) && (await page.getByRole('heading', { name: 'Default length' }).count()) === 0,
      t('settings: no Default length tile'))

    // Sets per exercise (A1.4.7, plan Task 2.6): saved on tap; every built routine follows
    await clearVault()
    const built = await call(page, 'POST', '/api/vault', ROW_AND_LEGS)
    await go(page, 'Vault')
    ok(await until(async () => (await vaultMeta(page, 'Row and legs')) === 'Default · 39 min · 5 exercises'), t('settings: the Vault reads Row and legs at 39 min'),
      { build: built.status, row: await vaultMeta(page, 'Row and legs') })
    await go(page, 'Settings')
    const setsPicker = page.getByRole('radiogroup', { name: 'Sets per exercise' })
    ok(await setsPicker.getByRole('radio', { name: '3' }).isChecked(), t('settings: Sets per exercise starts at 3'))
    await setsPicker.getByText('2', { exact: true }).click()
    ok(await seen(page.getByRole('status').filter({ hasText: 'Saved' })), t('settings: Sets per exercise shows Saved'))
    await page.goBack()
    ok(/\/vault$/.test(page.url()) && await until(async () => (await vaultMeta(page, 'Row and legs')) === 'Default · 31 min · 5 exercises'), t('settings: Back to the Vault reads 31 min'), page.url())
    await go(page, 'Settings')
    await page.reload()
    ok(await setsPicker.getByRole('radio', { name: '2' }).isChecked(), t('settings: 2 sets survive a reload'))
    await ctx.setOffline(true)
    await setsPicker.getByText('1', { exact: true }).click()
    ok(await seen(page.getByText('Couldn\'t save. Check your connection.')) && await setsPicker.getByRole('radio', { name: '2' }).isChecked(), t('offline: sets that cannot save go back to 2 and say so'))
    await backOnline(ctx, page)
    await snap(page, `w${width}-settings-sets.png`)
    await clearVault()

    await page.goto(`${base}/settings`)
    ok(await seen(page.getByText('No membership yet.')) && await seen(page.getByText(/@example\.com$/)), t('settings: no membership yet; the account email'))
    await page.getByRole('button', { name: 'Add membership' }).click()
    const s = sheet(page)
    ok(await seen(s.getByRole('heading', { name: 'Membership' })) && (await s.getByLabel('Length (months)').inputValue()) === '6', t('membership sheet: opens with 6 months'))
    await s.getByLabel('Length (months)').fill('25')
    await s.getByLabel('Price (€)').fill('abc')
    await s.getByRole('button', { name: 'Save' }).click()
    ok(await seen(s.getByText('Pick a start date.')) && await seen(s.getByText('1 to 24 months.')) && await seen(s.getByText('Enter an amount like 120.00.')),
      t('membership sheet: bad inputs show the three error lines'))
    await s.getByLabel('Start date').fill('2026-11-29')
    await s.getByLabel('Length (months)').fill('6')
    await s.getByLabel('Price (€)').fill('120')
    ok(await seen(s.getByText('Ends 28 May 2027')), t('membership sheet: "Ends" follows the fields'))
    ok(await s.getByRole('paragraph').filter({ hasText: /^(Pick a start date\.|1 to 24 months\.|Enter an amount like 120\.00\.)$/ }).count() === 0,
      t('membership sheet: a corrected field drops its error line'))
    await snap(page, `w${width}-membership-sheet.png`)
    await ctx.setOffline(true)
    await s.getByRole('button', { name: 'Save' }).click()
    ok(await seen(s.getByText('Couldn\'t save. Check your connection.')) && await s.isVisible(), t('offline: SAVE says it could not save and keeps the sheet'))
    await backOnline(ctx, page)
    await s.getByRole('button', { name: 'Save' }).click()
    ok(await until(async () => !(await s.isVisible())), t('SAVE closes the sheet'))
    const tileReads = async () => await seen(page.getByText('29 Nov 2026 · 6 months · €120.00')) && await seen(page.getByText('Ends 28 May 2027'))
    ok(await tileReads(), t('settings: the tile reads 29 Nov 2026 · 6 months · €120.00, Ends 28 May 2027'))
    await page.reload()
    ok(await tileReads(), t('settings: the membership survives a reload'))
    const [row] = await sql`SELECT to_char(membership_start, 'YYYY-MM-DD') AS start, membership_months AS months, membership_price_cents AS price FROM accounts WHERE id = ${A}`
    ok(row?.start === '2026-11-29' && row.months === 6 && row.price === 12000, t('settings: stored as typed'), row)

    await page.getByRole('button', { name: 'Edit' }).click()
    ok((await s.getByLabel('Start date').inputValue()) === '2026-11-29' && (await s.getByLabel('Price (€)').inputValue()) === '120.00', t('EDIT: the sheet opens with the saved values'))
    await s.getByLabel('Price (€)').fill('')
    await s.getByRole('button', { name: 'Cancel' }).click()
    ok(await until(async () => !(await s.isVisible())) && await tileReads(), t('Cancel: nothing changes'))

    const bad = await Promise.all([
      call(page, 'PUT', '/api/settings', { defaultDuration: 45 }), // Spec update 6: no such setting any more
      call(page, 'PUT', '/api/settings', { membershipStart: '2026-02-30', membershipMonths: 6 }),
      call(page, 'PUT', '/api/settings', { membershipStart: '2026-11-29', membershipMonths: 25 }),
      call(page, 'PUT', '/api/settings', { membershipStart: '2026-11-29', membershipMonths: 6, membershipPriceCents: -1 }),
      call(page, 'PUT', '/api/settings', { defaultSets: 4 }),
      call(page, 'PUT', '/api/settings', { defaultSets: 2, defaultVaultId: '00000000-0000-0000-0000-000000000000' }),
    ])
    bad.push(await call(page, 'PUT', '/api/settings', { defaultSets: 2, membershipStart: '2026-11-29', membershipMonths: 6 }))
    ok(bad.every((r) => r.status === 400), t('api: bad settings → 400 (Default length gone; sets and a membership at once too)'), bad.map((r) => r.status))
    await snap(page, `w${width}-settings.png`)

    // The gym tile (Spec update 5, 4.1; was Your club): after Membership, the selected gym's name and street, opening the
    // gym list; Settings stays the active tab
    const headings = await page.locator('main h2').allInnerTexts()
    ok(headings.join() === 'Sets per exercise,Membership,Gym,Account', t('gym tile: it sits after Membership, before Account'), headings)
    const gymTile = page.getByRole('link', { name: /^Gym / })
    const gymTileText = (await gymTile.innerText().catch(() => '')).split('\n').map((s) => s.trim()).filter(Boolean).join(' | ')
    ok(gymTileText === 'Gym | Keila Vesiveski | Tallinna mnt 18', t('gym tile: it reads Gym, Keila Vesiveski, Tallinna mnt 18'), gymTileText)
    await gymTile.click()
    ok(await until(() => /\/settings\/gyms$/.test(page.url())) && await seen(page.getByRole('heading', { level: 1, name: 'Gyms' })), t('gym tile: a tap opens the gym list'), page.url())
    const nav = page.getByRole('navigation', { name: 'Main' }).filter({ visible: true })
    ok(await nav.getByRole('link', { name: 'Settings', exact: true }).getAttribute('aria-current') === 'page', t('gym list: Settings stays the active tab'))
    await page.getByRole('link', { name: 'Back', exact: true }).click() // in the top bar, outside main (UI repair)
    ok(await until(() => /\/settings$/.test(page.url())) && await seen(page.getByRole('heading', { level: 1, name: 'Settings' })), t('gym list: Back returns to Settings'), page.url())

    await page.getByRole('button', { name: 'Sign out' }).click()
    ok(await until(() => /\/sign-in/.test(page.url())), t('SIGN OUT → the sign-in page'), page.url())
    // The app's screens load Clerk without its sign-in UI; the sign-in page reached from them must still draw the card
    ok(await seen(page.getByRole('heading', { name: 'Sign in to GymPal 24/7' }), 15000) && await seen(page.getByRole('button', { name: /Continue with Google/ })), t('SIGN OUT: the sign-in card shows'))
    ok(page.errors.length === 0, t('settings: no page errors'), page.errors)
    await ctx.close()
  },

  /** Sign-in (spec 4.1, §9; plan Task 3.3): logged out, the only page is sign-in, in the app's look. */
  async signin(browser, width, t) {
    const { ctx, page } = await newPage(browser, width)
    const landed = []
    for (const route of ['/', '/train', '/workout', '/progress', '/exercises', '/vault', '/settings']) {
      await page.goto(`${base}${route}`, { waitUntil: 'commit' }) // the redirect is settled once the page commits
      landed.push(new URL(page.url()).pathname)
    }
    ok(landed.every((p) => p === '/sign-in'), t('logged out: every screen opens sign-in'), landed)
    const denied = await Promise.all(['/api/session', '/api/vault', '/api/settings', '/api/summary', `/api/visits?month=${todayIn().slice(0, 7)}`].map((p) => call(page, 'GET', p)))
    ok(denied.every((r) => r.status === 401), t('logged out: the API answers 401'), denied.map((r) => r.status))

    await page.goto(`${base}/sign-in`)
    ok(await seen(page.getByRole('img', { name: 'GymPal 24/7' })) && await seen(page.getByRole('heading', { name: 'Sign in to GymPal 24/7' }), 15000)
      && await seen(page.getByRole('button', { name: /Continue with Google/ })), t('sign-in: the logo, "Sign in to GymPal 24/7", Continue with Google'))
    ok((await page.getByText(/development mode/i).count()) === 0, t('sign-in: no development badge'))
    // Red on production 6 Dec: the system font (found in Phase 3)
    const font = await paintedFont(page, 'h1')
    ok(font === 'Lato', t('sign-in: the card is painted in Lato'), font)
    const fits = await page.evaluate(() => {
      const card = document.querySelector('.cl-cardBox')?.getBoundingClientRect()
      return !!card && document.documentElement.scrollWidth <= innerWidth && card.left >= 16 && card.right <= innerWidth - 16
    })
    ok(fits, t('sign-in: the card fits the screen'))
    await snap(page, `w${width}-sign-in.png`)
    // Signing in again before a delete (plan Task 2.2; Gate 6 review I1): there Clerk never turns a sign-in with a Google
    // account new to it into a sign-up (no stray account; nothing deleted), on the trip's page and on Clerk's OAuth
    // callback, which keeps only redirect_url (measured); the plain sign-in still lets new people in
    const refusesSignUp = async (path) => /transferable\\?":false/.test(await (await page.request.get(`${base}${path}`)).text())
    const back = encodeURIComponent(`${base}/settings?delete=user_x`)
    const refused = await Promise.all([`/sign-in?again=delete&redirect_url=${back}`, `/sign-in/sso-callback?redirect_url=${back}`,
      '/sign-in', `/sign-in/sso-callback?redirect_url=${encodeURIComponent(`${base}/train`)}`].map(refusesSignUp))
    ok(same(refused, [true, true, false, false]), t('sign-in: the trip before a delete signs up nobody, its callback too; plain sign-in as before'), refused)
    // Nor through the card's own Sign up link (finish review R3): hidden on the trip, there on plain sign-in
    const signUpLink = async (path) => {
      await page.goto(`${base}${path}`)
      await page.getByRole('heading', { name: 'Sign in to GymPal 24/7' }).waitFor({ timeout: 15000 })
      return page.getByRole('link', { name: 'Sign up', exact: true }).isVisible()
    }
    const links = [await signUpLink(`/sign-in?again=delete&redirect_url=${back}`), await signUpLink('/sign-in')]
    ok(same(links, [false, true]), t('sign-in: the trip\'s card has no Sign up link; plain sign-in has it'), links)
    await page.goto(`${base}/sign-up`)
    ok(await seen(page.getByRole('img', { name: 'GymPal 24/7' })) && await seen(page.getByRole('button', { name: /Continue with Google/ }), 15000), t('sign-up: the same frame'))
    await snap(page, `w${width}-sign-up.png`)

    await signIn(page, base)
    await page.goto(`${base}/sign-in`)
    ok(await until(() => new URL(page.url()).pathname === '/train'), t('signed in: sign-in opens Train'), page.url())
    ok(page.errors.length === 0, t('sign-in: no page errors'), page.errors)
    await ctx.close()
  },

  /** Desktop compositions (spec §10; plan Task 3.4): from 1024 px no screen is a phone column in a void. */
  async desktop(browser, width, t) {
    if (width < 1024) return
    await clearSessions()
    await clearVault()
    const { ctx, page } = await newPage(browser, width)
    await signIn(page, base)
    /** The content is as wide as it gets (1200 px, spec §10), nothing scrolls sideways, the top bar shows, the tab bar not. */
    const frame = async (name, nav = true) => {
      const main = await box(page.locator('main'))
      const noScroll = await page.evaluate(() => document.documentElement.scrollWidth <= innerWidth)
      const links = await page.getByRole('navigation', { name: 'Main' }).getByRole('link').count()
      ok(Math.abs(main.width - Math.min(width, 1200)) < 2 && noScroll && links === (nav ? 5 : 0), t(`desktop: ${name} fills the content width under the top bar`), { main: main.width, noScroll, links })
      await snap(page, `w${width}-desktop-${name.toLowerCase()}.png`)
    }
    /** The layout viewport's width: the window less the scrollbar's room the frame keeps on desktop (scrollbar-gutter). */
    const layoutWidth = () => page.evaluate(() => document.documentElement.getBoundingClientRect().width) // clientWidth ignores the gutter in headless
    /** An open sheet is a centred dialog, not a bottom sheet. */
    const centred = async (name) => {
      const d = await box(sheet(page))
      const { height } = page.viewportSize()
      ok(Math.abs(d.x + d.width / 2 - (await layoutWidth()) / 2) < 2 && Math.abs(d.y + d.height / 2 - height / 2) < 2 && d.width <= 450, t(`desktop: ${name} is a centred dialog`), d)
    }

    // Train: the start panel left; the month line and the last session right
    await seedWorkoutDay(addDays(todayIn(), -1))
    await page.goto(`${base}/train`)
    const start = await box(lengthPicker(page))
    const monthLine = await box(page.getByText(/^[A-Z][a-z]+: \d+ visits?$/))
    const last = await box(page.getByText('Last session'))
    ok(leftOf(start, monthLine) && last.x > start.x + start.width && last.y > monthLine.y, t('desktop: Train has the start panel left, the month and the last session right'), { start, monthLine, last })
    // Output critic, 22 Dec 2026, findings 3 and 9: the content starts under the navigation, both columns end on one line
    const [go1, lastRow] = await Promise.all([box(page.getByRole('button', { name: 'Start session' })), box(page.getByRole('link', { name: /^Last session/ }))])
    ok(start.y <= 64 + 40 && Math.abs(go1.y + go1.height - lastRow.y - lastRow.height) < 2, t('desktop: Train starts 32 px under the navigation and its columns end together'), { start, go1, lastRow })
    // A1.10: the Custom line sits in the start panel, under the picker
    await segment(lengthPicker(page), 'Custom').click()
    const line = await box(page.getByText('No routine yet.', { exact: true }))
    ok(line.y >= start.y + start.height && line.x >= start.x && line.x + line.width <= start.x + start.width + 1, t('desktop: the Custom line sits under the picker in the start panel'), { line, start })
    await frame('Train')

    // Session: no navigation, End at the top, the cards in two columns, the End sheet centred
    await call(page, 'POST', '/api/session', { minutes: 45, focus: 'full-body' })
    await page.goto(`${base}/workout`)
    await tickButton(page, 0).waitFor()
    const [c0, c1, c2] = await Promise.all([0, 1, 2].map((i) => box(tickButton(page, i))))
    const end = await box(page.getByRole('button', { name: 'End session' }))
    ok(leftOf(c0, c1) && below(c2, c0) && end.y < c0.y, t('desktop: Session has End at the top and the cards in two columns'), { c0, c1, c2, end })
    await frame('Session', false)
    await page.getByRole('button', { name: 'End session' }).click()
    await centred('the End sheet')
    await sheet(page).getByRole('button', { name: 'End and discard' }).click()
    await page.waitForURL(/\/train/)

    // Progress: Month and Summary side by side, no tabs
    await page.goto(`${base}/progress`)
    const month = await box(page.getByRole('heading', { name: formatMonth(todayIn().slice(0, 7), true) }))
    const summary = await box(page.getByRole('region', { name: 'Summary' }))
    ok(leftOf(month, summary) && (await page.getByRole('radiogroup', { name: 'Progress' }).count()) === 0, t('desktop: Progress has Month left and Summary right, no tabs'), { month, summary })
    await frame('Progress')

    // Exercises: three columns; the detail is a centred dialog with the photos beside the facts, no tabs
    await page.goto(`${base}/exercises`)
    const rows = exerciseRows(page)
    const [r0, r1, r2, r3] = await Promise.all([0, 1, 2, 3].map((i) => box(rows.nth(i))))
    ok(leftOf(r0, r1) && leftOf(r1, r2) && below(r3, r0), t('desktop: Exercises is a three-column grid'), { r0, r1, r2, r3 })
    const tabRow = await box(page.getByRole('radiogroup', { name: 'Body group' }))
    ok(leftOf(await box(page.getByText('78 exercises in the library')), tabRow) && tabRow.y + tabRow.height < r0.y, t('desktop: the five tabs sit in the header row, right of the title'), tabRow)
    await frame('Exercises')
    await rows.first().click()
    const detail = sheet(page)
    const d = await box(detail)
    const photo = await box(detail.getByRole('img').first())
    const facts = await box(detail.getByText('Primary muscles', { exact: true }))
    ok(Math.abs(d.x + d.width / 2 - (await layoutWidth()) / 2) < 2 && d.width <= 1024 && d.y > 20 && leftOf(photo, facts) && (await detail.getByRole('radiogroup').count()) === 0,
      t('desktop: the exercise detail is a centred dialog, photos and steps left, facts right'), { d, photo, facts })
    await snap(page, `w${width}-desktop-exercise-detail.png`)
    await page.mouse.click(10, 10)
    ok(await until(async () => !(await detail.isVisible())), t('desktop: a click beside the exercise detail closes it'))

    // Vault: the list left, the picked workout right (the newest until one is picked)
    await sql`INSERT INTO vault_workouts (account_id, name, duration, exercises, origin, created_at) VALUES
      (${A}, 'Older', 30, '[{"name":"Plank","sets":3,"reps":12}]', 'automatic', now() - interval '1 hour'),
      (${A}, 'Newer', 45, '[{"name":"Barbell Squat","sets":3,"reps":12},{"name":"Plank","sets":3,"reps":12}]', 'automatic', now())`
    await page.goto(`${base}/vault`)
    const panel = page.getByRole('region', { name: 'Workout' })
    const list = await box(page.getByRole('button', { name: /^Newer/ }))
    ok(leftOf(list, await box(panel)) && await seen(panel.getByRole('heading', { name: 'Newer' })) && await seen(panel.getByText('45 min · 2 exercises')),
      t('desktop: Vault has the list left and the newest workout open on the right'))
    await page.getByRole('button', { name: /^Older/ }).click()
    ok(await seen(panel.getByRole('heading', { name: 'Older' })) && await seen(panel.getByText('30 min · 1 exercise', { exact: true })) && await seen(panel.getByText(/^default$/i)), t('desktop: picking a workout shows it on the right, with the DEFAULT tag'))
    await frame('Vault')
    // The builder (A1.4.4): a centred dialog with the routine left and the library right, both always there
    await page.getByRole('button', { name: 'New routine' }).click()
    const builder = sheet(page)
    const [routineBox, libraryBox, dialogBox] = await Promise.all([box(builder.getByRole('region', { name: 'Routine' })), box(builder.getByRole('region', { name: 'Library' })), box(builder)])
    ok(leftOf(routineBox, libraryBox) && Math.abs(dialogBox.x + dialogBox.width / 2 - (await layoutWidth()) / 2) < 2 && !(await builder.getByRole('button', { name: 'Add exercises' }).isVisible()) && !(await builder.getByRole('button', { name: 'Done' }).isVisible()),
      t('desktop: the builder is centred, the routine left of the library, no ADD EXERCISES or DONE'), { routineBox, libraryBox, dialogBox })
    await snap(page, `w${width}-desktop-builder.png`)
    await page.keyboard.press('Escape')
    await sheetClosed(page)
    // Spec update 3 (review focus 4): both lists in the left column; the panel shows the first row on screen (Newer, at
    // the top of Automatic), not the newest workout (a routine built by hand after it, under Manual), until one is picked
    await sql`INSERT INTO vault_workouts (account_id, name, duration, exercises, custom, created_at)
      VALUES (${A}, 'Built newest', 6, '[{"name":"Plank"}]', true, now() + interval '1 minute')`
    await page.reload()
    const [autoHead, manualHead, panelBox] = await Promise.all([box(page.getByRole('heading', { name: 'Automatic', exact: true })), box(page.getByRole('heading', { name: 'Manual', exact: true })), box(panel)])
    ok(autoHead.y < manualHead.y && autoHead.width > 0 && autoHead.x + autoHead.width <= panelBox.x && manualHead.x + manualHead.width <= panelBox.x && await seen(panel.getByRole('heading', { name: 'Newer' })),
      t('desktop: both lists sit left, Automatic first; the panel shows the first row on screen'), { autoHead, manualHead, panelBox })
    await snap(page, `w${width}-desktop-vault-two-lists.png`)
    await clearVault()

    // Settings: two columns; the membership sheet centred
    await page.goto(`${base}/settings`)
    ok(leftOf(await box(page.getByRole('heading', { name: 'Sets per exercise' })), await box(page.getByRole('heading', { name: 'Membership' }))), t('desktop: Settings is two columns (Membership beside Sets per exercise)'))
    await frame('Settings')
    await page.getByRole('button', { name: /^(Add membership|Edit)$/ }).click()
    await centred('the membership sheet')
    await sheet(page).getByRole('button', { name: 'Cancel' }).click()

    // Keila Vesiveski's view (Spec update 5, 4.3; was Your club): the hero beside the about text, Getting in beside
    // Equipment, each area's text left of its photos in a row
    const [V] = await sql`SELECT * FROM gyms WHERE slug = 'keila-vesiveski'`
    await page.goto(`${base}/settings/gyms/keila-vesiveski`)
    const img = (alt) => box(page.getByRole('img', { name: alt, exact: true }))
    const [hero, about, gettingIn, kit] = await Promise.all([img(V.hero.alt), box(page.getByText(V.about)),
      box(page.getByRole('heading', { name: 'Getting in' })), box(page.getByRole('heading', { name: 'Equipment' }))])
    const freeWeights = V.areas.find((a) => a.heading === 'Free weights')
    const [freeText, f0, f1, f2] = await Promise.all([box(page.getByText(freeWeights.text)), ...freeWeights.photos.map((p) => img(p.alt))])
    ok(leftOf(hero, about) && leftOf(gettingIn, kit) && leftOf(freeText, f0) && leftOf(f0, f1) && leftOf(f1, f2),
      t('desktop: a gym view has the photo beside the about text, the two tiles side by side, area text left of its photos in a row'), { hero, about, gettingIn, kit, freeText, f0, f1, f2 })
    await frame('Gym')
    await snap(page, `w${width}-desktop-gym-full.png`, { fullPage: true })

    ok(page.errors.length === 0, t('desktop: no page errors'), page.errors)
    await ctx.close()
    await clearSessions()
  },

  /**
   * The design system's reference page (DESIGN.md §6, UI repair Phase 1): every piece renders, the top bar stays while
   * the page scrolls, an Overlay locks the page under it, a question is a sheet, the value chip is a chip.
   */
  async system(browser, width, t) {
    const { ctx, page } = await newPage(browser, width)
    await signIn(page, base)
    await page.goto(`${base}/system`)
    ok(await seen(page.getByRole('heading', { name: 'System', level: 1 })), t('system: the page opens with its title'))
    for (const name of ['Button', 'IconButton', 'Segmented', 'Tag and ActionRow', 'Row', 'RoutineRow with a ValueChip', 'Check', 'Field', 'Tiles and Stat', 'Area', 'StationList', 'StatusLine', 'Sheet, ConfirmSheet, Overlay'])
      ok(await page.getByRole('region', { name, exact: true }).isVisible(), t(`system: the ${name} specimen is on the page`))
    const bar = page.locator('header').filter({ has: page.getByRole('heading', { name: 'System', level: 1 }) })
    await page.evaluate(() => window.scrollTo(0, 600))
    await page.waitForTimeout(200)
    const barBox = await bar.boundingBox()
    if (width < 1024) ok(barBox && barBox.y === 0 && (await page.evaluate(() => scrollY)) > 0, t('system: the top bar stays at the top after a scroll'), barBox)
    else ok(barBox && barBox.y < 0, t('system: from lg the title row scrolls with the page under the desktop navigation'), barBox)
    const chip = page.getByRole('combobox', { name: 'Minutes of Rowing, Stationary' })
    const chipSize = await chip.evaluate((el) => ({ drawn: el.clientHeight, target: el.getBoundingClientRect().height }))
    ok(chipSize.drawn <= 32 && chipSize.target >= 44, t('system: the ValueChip draws at most 32 px with a 44 px target'), chipSize)
    const grip = page.getByRole('button', { name: 'Move Hack Squat', exact: true })
    const target = await grip.evaluate((el) => { const r = getComputedStyle(el, '::after'); return { inset: r.inset, drawn: el.getBoundingClientRect().height } })
    ok(target.drawn === 36 && /-4px/.test(target.inset), t('system: a row IconButton draws 36 px with a 44 px target'), target)
    // Spec update 6 (Task 1.1): Segmented fit holds the five tabs and the focus row on a tile in one row, nothing sideways
    for (const name of ['Five tabs, fit', 'Focus on a tile, fit'])
      ok(await fitsOneRow(page.getByRole('radiogroup', { name, exact: true })), t(`system: Segmented fit "${name}" fits one row`))
    ok(await noSideways(page), t('system: the page has no sideways scroll'))
    await snap(page, `w${width}-system.png`, { fullPage: true })
    // A question is a sheet
    await page.getByRole('button', { name: 'Open question', exact: true }).click()
    const q = sheet(page)
    ok(await seen(q.getByRole('heading', { name: 'Discard this routine?' })) && await q.getByRole('button', { name: 'Discard' }).isVisible() && await q.getByRole('button', { name: 'Keep editing' }).isVisible(), t('system: ConfirmSheet opens as a sheet with both answers'))
    await q.getByRole('button', { name: 'Keep editing' }).click()
    await sheetClosed(page)
    // Spec update 5 (Task 4.1): a question with its line; while the answer works both answers are off and Escape keeps
    // it open; a failed answer's line under the buttons
    await page.getByRole('button', { name: 'Open question with a line' }).click()
    ok(await seen(q.getByText('Your visits, routines, membership and settings are deleted.', { exact: false })), t('system: ConfirmSheet shows its line under the title'))
    await q.getByRole('button', { name: 'Delete account' }).click()
    const working = q.getByRole('button', { name: 'Deleting…' })
    ok(await seen(working) && await working.isDisabled() && await q.getByRole('button', { name: 'Keep my account' }).isDisabled(), t('system: while the answer works the top button reads its working label and both are off'))
    await page.keyboard.press('Escape')
    ok(await q.isVisible(), t('system: Escape does not close a question while its answer works'))
    ok(await seen(q.getByText("Couldn't delete. Check your connection.")) && await q.getByRole('button', { name: 'Delete account' }).isEnabled(), t('system: a failed answer shows its line and both answers again'))
    await q.getByRole('button', { name: 'Keep my account' }).click()
    await sheetClosed(page)
    // An Overlay locks the page under it
    const before = await page.evaluate(() => scrollY)
    await page.getByRole('button', { name: 'Open overlay' }).click()
    const overlay = page.getByRole('dialog')
    ok(await seen(overlay.getByRole('heading', { name: 'New routine' })), t('system: the Overlay opens with its title in the bar'))
    const locked = await page.evaluate(async (y) => {
      window.scrollTo(0, y + 400)
      await new Promise((r) => setTimeout(r, 150))
      return { scrollY, overflow: getComputedStyle(document.body).overflow }
    }, before)
    ok(locked.scrollY === before && locked.overflow === 'hidden', t('system: the page under the Overlay cannot scroll'), locked)
    const body = overlay.getByRole('region', { name: 'Routine' })
    await body.evaluate((el) => el.scrollTo(0, 9999))
    ok((await body.evaluate((el) => el.scrollTop)) > 0, t('system: the Overlay\'s own body scrolls'))
    await page.mouse.move(Math.round(width / 2), 400)
    await page.mouse.wheel(0, 800)
    await page.waitForTimeout(250)
    ok((await page.evaluate(() => scrollY)) === before, t('system: a wheel past the end of the Overlay\'s body moves nothing behind it (UI repair F3)'), await page.evaluate(() => scrollY))
    const footer = overlay.getByRole('button', { name: 'Save' })
    const fb = await footer.boundingBox()
    const vp = page.viewportSize()
    ok(fb && fb.y + fb.height <= vp.height && fb.height === 44, t('system: the Overlay\'s ActionBar is on screen with a 44 px SAVE'), fb)
    await overlay.getByRole('button', { name: 'Back', exact: true }).click()
    ok(await until(async () => (await page.getByRole('dialog').count()) === 0), t('system: Back closes the Overlay'))
    ok((await page.evaluate(() => getComputedStyle(document.body).overflow)) !== 'hidden', t('system: the page scrolls again once the Overlay is closed'))
    ok(page.errors.length === 0, t('system: no page errors'), page.errors)
    await ctx.close()
  },

  /** The Finish journey (plan, Gate 3 and Finish): the whole app in one pass from an empty account, as its user goes. */
  async journey(browser, width, t) {
    // A new person from their first sign-in to their delete (Spec update 5, the Finish): a throwaway account
    const [fresh] = await createThrowaways(1)
    throwaways.push(fresh)
    const { ctx, page } = await newPage(browser, width)
    const desktop = width >= 1024
    const today = todayIn()
    const yesterday = addDays(today, -1)
    const thisMonth = today.slice(0, 7)
    const month = formatMonth(thisMonth)
    const visitsLine = (n) => page.getByText(`${month}: ${n} ${n === 1 ? 'visit' : 'visits'}`, { exact: true })
    const region = page.getByRole('region', { name: 'Summary' })
    const view = async (name) => { if (!desktop) await segment(page.getByRole('radiogroup', { name: 'Progress' }), name).click() }
    const tile = (label) => tileText(region, label)
    const dayButton = (d, visit = false) => dayCell(page, d, visit)
    /** Yesterday's cell: one month back when today is the 1st. */
    const toYesterday = async () => { if (!yesterday.startsWith(thisMonth)) await page.getByRole('button', { name: 'Previous month' }).click() }

    // Logged out the app opens on sign-in; signed in, on an empty Train
    await page.goto(`${base}/`)
    ok(/\/sign-in/.test(page.url()) && await seen(page.getByRole('heading', { name: 'Sign in to GymPal 24/7' }), 15000), t('journey: logged out, the app opens on sign-in'))
    await signInAs(page, base, fresh)
    await page.goto(`${base}/`)
    ok(/\/welcome$/.test(page.url()) && await seen(page.getByRole('heading', { level: 1, name: 'Where do you train?' })), t('journey: a new account opens on Where do you train?'), page.url())
    await page.locator('main').getByRole('button', { name: /^Keila Vesiveski/ }).click()
    ok(await until(() => /\/train$/.test(page.url())) && await seen(visitsLine(0)) && (await page.getByText('Last session').count()) === 0,
      t('journey: Keila Vesiveski picked, Train reads 0 visits and no last session'), page.url())
    const J = await accountOf(fresh)
    await snap(page, `w${width}-journey-1-train-empty.png`)

    // The Summary asks for the membership; it is saved in Settings, with a 30 min default
    await go(page, 'Progress')
    await view('Summary')
    await region.getByRole('button', { name: 'Add membership' }).click()
    await page.waitForURL(/\/settings\?open=membership/)
    const start = addDays(today, -8)
    await sheet(page).getByLabel('Start date').fill(start)
    await sheet(page).getByLabel('Price (€)').fill('120')
    await sheet(page).getByRole('button', { name: 'Save' }).click()
    await sheetClosed(page)
    ok(await seen(page.getByText(`${formatDate(start)} · 6 months · €120.00`)), t('journey: the membership is saved in Settings'))

    // The gym visit: Start, tick, swap, read an exercise, save to the Vault; 47 minutes later the app is reopened
    await go(page, 'Train')
    ok(await lengthPicker(page).getByRole('radio', { name: '45 min' }).isChecked() && await focusPicker(page).getByRole('radio', { name: 'Full body' }).isChecked(),
      t('journey: a new account\'s Train opens on 45 min, Full body (spec §4.1)'))
    await startSession(page, 30, false)
    const names = await exerciseNames(page)
    ok(names.length === 5 && /^(30:00|29:5\d)$/.test(await clockText(page).innerText()), t('journey: START SESSION opens Session at 30:00 with 5 exercises'))
    await tickButton(page, 0).click()
    await page.getByRole('button', { name: `Swap ${names[1]}` }).click()
    await page.getByRole('button', { name: names[2], exact: true }).click()
    ok(await seen(sheet(page).getByRole('heading', { name: names[2] })), t('journey: an exercise name opens its detail'))
    await sheet(page).getByRole('button', { name: 'Back', exact: true }).click()
    await sheetClosed(page)
    await page.getByRole('button', { name: 'Save to Vault' }).click()
    ok(await seen(page.getByRole('button', { name: 'Saved' })), t('journey: the workout is saved to the Vault'))
    const kept = await exerciseNames(page)
    await until(async () => (await storedRows(J))[1]?.name === kept[1] && (await storedRows(J))[0]?.completed === true)
    await sql`UPDATE workout_sessions SET started_at = now() - interval '47 minutes' WHERE account_id = ${J} AND completed_at IS NULL`
    await page.reload()
    await tickButton(page, 0).waitFor()
    const over = await clockText(page).innerText()
    ok(/^\+1[67]:\d\d$/.test(over) && await seen(page.getByText('over', { exact: true })) && (await tickButton(page, 0).getAttribute('aria-checked')) === 'true'
      && (await exerciseNames(page)).join() === kept.join(), t('journey: reopened 47 min in, the clock is 17 min over and the tick and the swap are there'), over)
    await snap(page, `w${width}-journey-2-session-over.png`)
    for (let i = 1; i < 5; i++) await tickButton(page, i).click()
    ok(await seen(sheet(page).getByRole('heading', { name: 'Workout complete' })) && await seen(sheet(page).getByText(/^47 min$/)) && await seen(sheet(page).getByText('5 of 5 done')),
      t('journey: the last tick opens "Workout complete", 47 min, 5 of 5 done'))
    await sheet(page).getByRole('button', { name: 'End session' }).click()
    await page.waitForURL(/\/train/)
    ok(await seen(visitsLine(1)) && await seen(page.getByText(`${formatDay(today)} · 47 min · 5 exercises`)), t('journey: Train reads 1 visit and the last session'))

    // The record: the day is crossed out, its sheet lists the session; yesterday is added by hand
    await page.getByText('Last session').click()
    await page.waitForURL(/\/progress\?day=/)
    ok(await seen(sheet(page).getByText(/^47 min$/)) && await seen(sheet(page).getByText('5 of 5 done')), t('journey: the last-session row opens its day: 47 min, 5 of 5 done'))
    await page.keyboard.press('Escape')
    await sheetClosed(page)
    ok(await seen(dayButton(today, true)) && await seen(page.getByText('Visits: 1', { exact: true })), t('journey: today is crossed out, Visits: 1'))
    await toYesterday()
    await dayButton(yesterday).click()
    await sheet(page).getByRole('button', { name: 'Add visit' }).click()
    await sheetClosed(page)
    ok(await seen(dayButton(yesterday, true)), t('journey: yesterday, added by hand, is crossed out'))
    await snap(page, `w${width}-journey-3-month.png`)

    // The numbers: Day 9, two visits, 47 + 45 min, €120 over two visits
    await view('Summary')
    await until(async () => (await tile('Cost per visit')) === 'Cost per visit €60.00')
    const got = Object.fromEntries(await Promise.all(['Visits', 'Gym time', 'Average', 'Cost per visit', 'Last visit'].map(async (l) => [l, await tile(l)])))
    const want = { Visits: 'Visits 2 in this membership', 'Gym time': 'Gym time 1 h 32 min in total', Average: 'Average 46 min per visit', 'Cost per visit': 'Cost per visit €60.00', 'Last visit': 'Last visit Today' }
    ok(JSON.stringify(got) === JSON.stringify(want) && await seen(region.getByText(/^Day 9 of \d+$/)), t('journey: the Summary reads Day 9, 2 visits, 1 h 32 min, 46 min average, €60.00 a visit'), got)
    await snap(page, `w${width}-journey-4-summary.png`, { fullPage: true })

    // The Vault starts the saved workout; an accidental start is discarded and changes nothing
    await go(page, 'Vault')
    const row = page.getByRole('button', { name: /^Full body · 30 min/ })
    const opened = desktop ? page.getByRole('region', { name: 'Workout' }) : page.getByRole('listitem').filter({ has: row })
    if (!desktop) await row.click()
    await opened.getByRole('button', { name: 'Start session' }).click()
    await page.waitForURL(/\/workout/)
    await tickButton(page, 0).waitFor()
    ok((await exerciseNames(page)).join() === kept.join() && await seen(page.getByRole('heading', { name: 'Full body · 30 min' })), t('journey: START SESSION starts the saved workout'))
    await endSession(page)
    const inMonth = yesterday.startsWith(thisMonth) ? 2 : 1
    ok(await seen(visitsLine(inMonth)), t('journey: a start ended under 5 minutes leaves the record as it was'))

    // The library, then the record is corrected: yesterday's visit is removed and the cost per visit goes back up
    await go(page, 'Exercises')
    await exerciseRows(page).first().click()
    ok(await seen(sheet(page).getByRole('heading', { name: 'Barbell Bench Press - Medium Grip' })), t('journey: Exercises opens an exercise'))
    await page.keyboard.press('Escape')
    await sheetClosed(page)
    await go(page, 'Progress')
    await toYesterday()
    await dayButton(yesterday, true).click()
    await sheet(page).getByRole('button', { name: 'Remove visit' }).click()
    await sheet(page).getByRole('button', { name: 'Remove', exact: true }).click()
    await sheetClosed(page)
    await view('Summary')
    ok(await until(async () => (await tile('Cost per visit')) === 'Cost per visit €120.00') && (await tile('Visits')) === 'Visits 1 in this membership', t('journey: the visit removed, 1 visit at €120.00'))

    // A routine built by hand (A1.3, flows 13, 14, 16): built in the Vault, made the default, trained through Custom
    await go(page, 'Vault')
    await page.getByRole('button', { name: 'New routine' }).click()
    const b = sheet(page)
    await b.getByLabel('Name').fill('Row and legs')
    await segment(b.getByRole('radiogroup', { name: 'Mode' }), 'Manual').click() // built by hand (UI repair: the mode is chosen)
    if (!desktop) await b.getByRole('button', { name: 'Add exercises' }).click()
    await tapLibrary(b, 'Cardio', 'Rowing, Stationary')
    for (const name of LEGS) await tapLibrary(b, 'Lower', name)
    if (!desktop) await b.getByRole('button', { name: 'Done' }).click()
    await b.getByLabel('Minutes of Rowing, Stationary').selectOption('15')
    ok(await seen(b.getByText('39 min · 5 exercises', { exact: true })), t('journey: the builder totals Row and legs at 39 min'))
    await snap(page, `w${width}-journey-5-builder.png`)
    await b.getByRole('button', { name: 'Save' }).click()
    await sheetClosed(page)
    ok(await vaultMeta(page, 'Row and legs') === '39 min · 5 exercises' && (await vaultMeta(page, 'Full body · 30 min')).startsWith('Default · '),
      t('journey: Row and legs is saved; the older workout stays the default'), [await vaultMeta(page, 'Row and legs'), await vaultMeta(page, 'Full body · 30 min')])
    await page.getByRole('button', { name: /^Row and legs/ }).click()
    await page.getByRole('button', { name: 'Make default' }).filter({ visible: true }).click()
    ok(await until(async () => (await vaultMeta(page, 'Row and legs')) === 'Default · 39 min · 5 exercises'), t('journey: MAKE DEFAULT marks Row and legs'))
    // Spec update 3 (flow 28): one routine from Create automatically, saved under Automatic beside the saved session
    await page.getByRole('button', { name: 'New routine' }).click()
    await segment(b.getByRole('radiogroup', { name: 'Length' }), '45 min').click()
    ok(await seen(b.getByText('41 min · 7 exercises', { exact: true })) && (await b.getByLabel('Name').inputValue()) === 'Full body · 45 min', t('journey: Create automatically 45 min fills 7 exercises, 41 min and the name'))
    await b.getByRole('button', { name: 'Roll again' }).click()
    await snap(page, `w${width}-journey-5b-automatic.png`)
    await b.getByRole('button', { name: 'Save' }).click()
    await sheetClosed(page)
    ok(await until(async () => (await vaultList(page, 'Full body · 45 min')) === 'Automatic') && await vaultList(page, 'Full body · 30 min') === 'Automatic' && await vaultList(page, 'Row and legs') === 'Manual',
      t('journey: the automatic routine and the saved session sit under Automatic, Row and legs under Manual'), [await vaultList(page, 'Full body · 45 min'), await vaultList(page, 'Row and legs')])
    await go(page, 'Train')
    await segment(lengthPicker(page), 'Custom').click()
    ok(await seen(page.getByText('Row and legs · 39 min', { exact: true })), t('journey: Custom on Train names Row and legs · 39 min'))
    await snap(page, `w${width}-journey-6-train-custom.png`)
    await startSession(page, 'Custom', false)
    const clock = await clockText(page).innerText()
    ok(await seen(page.getByRole('heading', { name: 'Row and legs' })) && ROUTINE_CLOCK.test(clock) && await cardLine(page, 0) === '15 min · Machine',
      t('journey: START opens Row and legs at 39:00, rowing at 15 min'), [clock, await cardLine(page, 0)])
    await sql`UPDATE workout_sessions SET started_at = now() - interval '40 minutes' WHERE account_id = ${J} AND completed_at IS NULL`
    await page.reload()
    await tickButton(page, 0).waitFor()
    for (let i = 0; i < 5; i++) await tickButton(page, i).click()
    await sheet(page).getByRole('button', { name: 'End session' }).click()
    await page.waitForURL(/\/train/)
    await page.getByText('Last session').click()
    await page.waitForURL(/\/progress\?day=/)
    const rowing = sheet(page).locator('section').filter({ has: page.getByRole('heading', { name: 'Row and legs' }) }).getByRole('listitem').first()
    ok(await seen(rowing) && /^Rowing, Stationary.*15 min$/s.test((await rowing.innerText()).trim()), t('journey: the Day sheet lists the routine, rowing with 15 min'), await rowing.innerText().catch(() => ''))
    await snap(page, `w${width}-journey-7-day-routine.png`)
    await page.keyboard.press('Escape')
    await sheetClosed(page)

    // A Kettlebell visit (Spec update 6, the Finish): Train → 45 → Kettlebell → START; Train then opens on 45 and Kettlebell
    await go(page, 'Train')
    await startSession(page, 45, false, 'Kettlebell')
    const bells = await exerciseNames(page)
    ok(await seen(page.getByRole('heading', { name: 'Kettlebell · 45 min' })) && bells.length === 7 && CARDIO.includes(bells[0])
      && bells.slice(1).every((n) => getExerciseByName(n)?.tab === 'kettlebell'), t('journey: a Kettlebell 45 visit: cardio, then 6 kettlebell exercises'), bells)
    await snap(page, `w${width}-journey-7b-kettlebell.png`)
    await sql`UPDATE workout_sessions SET started_at = now() - interval '6 minutes' WHERE account_id = ${J} AND completed_at IS NULL`
    await page.reload()
    await tickButton(page, 0).waitFor()
    await endSession(page)
    ok(await lengthPicker(page).getByRole('radio', { name: '45 min' }).isChecked() && await focusPicker(page).getByRole('radio', { name: 'Kettlebell' }).isChecked(),
      t('journey: after the Kettlebell visit Train opens on 45 min, Kettlebell'))

    // Housekeeping: the Vault is emptied, then sign out
    await go(page, 'Vault')
    for (const name of ['Row and legs', 'Full body · 45 min', 'Full body · 30 min']) {
      await page.getByRole('button', { name: new RegExp(`^${name}`) }).click()
      await page.getByRole('button', { name: 'Delete' }).filter({ visible: true }).click()
      await until(async () => (await page.getByRole('button', { name: new RegExp(`^${name}`) }).count()) === 0)
    }
    ok(await seen(page.getByText('No routines yet. Build one, or save a session with Save to Vault.', { exact: true })), t('journey: the Vault is empty again'))

    // Another gym (flow 2): Keila Keskus selected; the next workout draws only from its equipment
    await go(page, 'Settings')
    await page.getByRole('link', { name: /^Gym / }).click()
    await page.locator('main').getByRole('link', { name: /^Keila Keskus/ }).click()
    await page.locator('main').getByRole('button', { name: 'Select this gym' }).click()
    ok(await until(() => /\/settings\/gyms$/.test(page.url())) && (await gymOf(J)) === 'keila-keskus', t('journey: Keila Keskus selected'), page.url())
    await go(page, 'Train')
    await startSession(page, 60, false)
    const atKeskus = await exerciseNames(page)
    ok(atKeskus.length > 0 && !atKeskus.some((n) => KESKUS_LACKS.includes(n)), t("journey: at Keila Keskus, START SESSION gives nothing Keskus lacks"), atKeskus)
    await endSession(page)

    // Leaving (flow 4): DELETE ACCOUNT; a sign-in older than 5 minutes signs in again first (plan Task 2.2)
    await go(page, 'Settings')
    const leave = async () => {
      await confirmDelete(page, new Set([fresh]))
      await onSignIn(page)
    }
    await page.getByRole('button', { name: 'Delete account', exact: true }).click()
    await leave()
    if (page.url().includes('again=delete')) {
      const trip = new URL(page.url())
      await signInThrough(page, base, fresh, trip.pathname + trip.search)
      await deleteSheet(page).waitFor()
      await leave()
    }
    ok(await seen(deletedLine(page), 10000), t('journey: DELETE ACCOUNT ends on sign-in with "Your account is deleted."'), page.url())
    await snap(page, `w${width}-journey-8-deleted.png`)
    const [{ n: left }] = await sql`SELECT (SELECT count(*)::int FROM accounts WHERE id = ${J}) + (SELECT count(*)::int FROM workout_sessions WHERE account_id = ${J})
      + (SELECT count(*)::int FROM vault_workouts WHERE account_id = ${J}) AS n`
    ok(left === 0 && (await deleteThrowaway(fresh)) === 'gone', t('journey: nothing of the account is left, in the database or Clerk'), left)
    ok(page.errors.length === 0, t('journey: no page errors'), page.errors)
    await ctx.close()
  },
  /**
   * Spec update 5, Phase 4 (plan Task 4.5): the gym list, the gym views from their records (sections, copy, equipment,
   * every photo), selecting a gym (offline too), the API, the first run for an account without a gym (Where do you
   * train?, no navigation), the old Your club address; the desktop compositions from 1024 (1440 and 1920).
   */
  async gyms(browser, width, t) {
    await resetSettings()
    const G = Object.fromEntries((await sql`SELECT * FROM gyms`).map((g) => [g.slug, g]))
    const [V, K, OG] = [G['keila-vesiveski'], G['keila-keskus'], G.other]
    const desktop = width >= 1024
    const { ctx, page } = await newPage(browser, width)
    await signIn(page, base)
    const main = page.locator('main')
    const lines = (text) => text.split('\n').map((x) => x.trim()).filter(Boolean).join(' | ')
    const rowsOf = async (p) => (await p.locator('main li').allInnerTexts()).map(lines)
    const navLinks = (p) => p.getByRole('navigation', { name: 'Main' }).getByRole('link').count()
    const ROWS = [['Keila Vesiveski', 'Tallinna mnt 18'], ['Keila Keskus', 'Harju tn 2'], ['Other gym']]
    const listOf = (selected) => ROWS.map((r) => [...r, ...(r[0] === selected ? ['SELECTED'] : [])].join(' | ')).join(' / ')
    const LIST = listOf(null)
    const marked = (rows, name) => rows.join(' / ') === listOf(name)

    // The list (spec 4.2)
    await page.goto(`${base}/settings/gyms`)
    ok(await seen(page.getByRole('heading', { level: 1, name: 'Gyms' })), t('gyms: the list opens, titled Gyms'))
    const sections = await main.locator('section').evaluateAll((els) => els.map((e) => [e.querySelector('h2')?.innerText, e.querySelectorAll('li').length]))
    let rows = await rowsOf(page)
    ok(JSON.stringify(sections) === '[["24/7 Fitness",2]]' && marked(rows, 'Keila Vesiveski'),
      t('gyms: 24/7 Fitness with Keila Vesiveski (SELECTED) and Keila Keskus, then Other gym last, on its own, without a second line'), { sections, rows })
    const current = await main.locator('[aria-current="true"]').allInnerTexts()
    ok(current.length === 1 && current[0].startsWith('Keila Vesiveski'), t('gyms: only the selected gym\'s row is marked current'), current)
    ok(await noSideways(page), t('gyms: the list never scrolls sideways'))
    if (desktop) {
      const [v, k, o] = await Promise.all(['Keila Vesiveski', 'Keila Keskus', 'Other gym'].map((n) => box(main.getByRole('link', { name: new RegExp(`^${n}`) }))))
      ok(leftOf(v, k) && below(o, v) && Math.abs(v.width - k.width) < 2, t('gyms (desktop): two columns of rows, Other gym under them'), { v, k, o })
    }
    await snap(page, `w${width}-gyms-list.png`)

    // The two real gyms' views, from their records (spec 4.3)
    const MISSING = {
      'keila-vesiveski': 'Not here: Dip bars · Back extension bench · Leg extension machine · Leg curl machine · Calf raise machine',
      'keila-keskus': 'Not here: Dip bars · Back extension bench · Smith machine · Hack squat machine · Calf raise machine · Pec fly machine',
    }
    for (const g of [V, K]) {
      await page.goto(`${base}/settings/gyms/${g.slug}`)
      ok(await seen(page.getByRole('heading', { level: 1, name: g.name })), t(`gyms: ${g.name}'s view opens with its name`))
      const heads = await main.locator('h2').allInnerTexts()
      ok(heads.join() === ['Getting in', ...g.areas.map((a) => a.heading), 'Equipment'].join(), t(`gyms: ${g.name}: Getting in, its ${g.areas.length} areas in order, Equipment`), heads)
      const text = (await main.innerText()).replace(/\s+/g, ' ')
      const e = equipment(g.stations)
      const copy = [`${g.brand} · ${g.place_line}`, g.about, ...g.getting_in, `${g.phone}${g.phone_hours ? ` ${g.phone_hours}` : ''} · ${g.email}`,
        ...g.areas.map((a) => a.text), ...e.groups.filter((x) => x.items.length).map((x) => x.items.join(' · ')), MISSING[g.slug], 'GymPal picks your workouts from this equipment.']
      ok(copy.every((line) => text.includes(line)), t(`gyms: ${g.name}: every line of its record, its equipment and Not here`), copy.filter((line) => !text.includes(line)))
      const groups = await main.locator('dt').allInnerTexts()
      ok(groups.join() === e.groups.filter((x) => x.items.length).map((x) => x.name).join(), t(`gyms: ${g.name}: the equipment groups it has, in order`), groups)
      ok(await main.locator(`a[href="tel:${g.phone.replaceAll(' ', '')}"]`).innerText() === g.phone && await main.locator(`a[href="mailto:${g.email}"]`).innerText() === g.email,
        t(`gyms: ${g.name}: the number is a tel: link, the address a mailto: link`))
      const want = [g.hero, ...g.areas.flatMap((a) => a.photos)]
      const photos = main.locator('img')
      const alts = await photos.evaluateAll((els) => els.map((x) => x.alt))
      ok(alts.join('|') === want.map((p) => p.alt).join('|'), t(`gyms: ${g.name}: ${want.length} photos, each with its alt text`), alts)
      const statuses = await Promise.all(want.map((p) => page.request.get(`${base}${p.file}`).then((r) => r.status(), () => 0)))
      ok(statuses.every((x) => x === 200), t(`gyms: ${g.name}: every photo file answers 200`), want.filter((_, i) => statuses[i] !== 200).map((p) => p.file))
      const undrawn = []
      for (let i = 0; i < alts.length; i++) {
        await photos.nth(i).scrollIntoViewIfNeeded()
        if (!(await until(() => photos.nth(i).evaluate((x) => x.complete && x.naturalWidth > 0)))) undrawn.push(alts[i])
      }
      ok(undrawn.length === 0, t(`gyms: ${g.name}: every photo has loaded`), undrawn)
      const selectButton = await main.getByRole('button', { name: 'Select this gym' }).count()
      ok(selectButton === (g === V ? 0 : 1), t(`gyms: ${g.name}: SELECT THIS GYM ${g === V ? 'is not shown on the selected gym' : 'is shown'}`), selectButton)
      ok(await noSideways(page), t(`gyms: ${g.name}: the page never scrolls sideways`))
      await page.evaluate(() => scrollTo(0, 0))
      await snap(page, `w${width}-gym-${g.slug}.png`, { fullPage: true })
    }
    if (desktop) { // Keskus: the hero beside the about text and the button under it, the tiles side by side, 6 photos 3 across
      const img = (alt) => box(main.getByRole('img', { name: alt, exact: true }))
      const machines = K.areas.find((a) => a.heading === 'Machines')
      const [hero, about, button, gettingIn, kit, mText, ...m] = await Promise.all([img(K.hero.alt), box(main.getByText(K.about)), box(main.getByRole('button', { name: 'Select this gym' })),
        box(main.getByRole('heading', { name: 'Getting in' })), box(main.getByRole('heading', { name: 'Equipment' })), box(main.getByText(machines.text)), ...machines.photos.map((p) => img(p.alt))])
      ok(leftOf(hero, about) && below(button, about) && leftOf(gettingIn, kit) && leftOf(mText, m[0]) && leftOf(m[0], m[1]) && leftOf(m[1], m[2]) && below(m[3], m[0]),
        t('gyms (desktop): Keila Keskus: hero beside the about text with the button under it, the tiles side by side, six photos 3 across'), { hero, about, button, gettingIn, kit, mText, m0: m[0], m3: m[3] })
    }

    // Other gym (spec 4.3): blank, its name and the button; the Medium stations stay behind it
    await page.goto(`${base}/settings/gyms/other`)
    ok(await seen(page.getByRole('heading', { level: 1, name: 'Other gym' })) && (await main.innerText()).trim() === 'SELECT THIS GYM'
      && await main.locator('img, h2').count() === 0, t('gyms: Other gym\'s view is blank: its name and SELECT THIS GYM'), await main.innerText())
    if (desktop) {
      const b = await box(main.getByRole('button', { name: 'Select this gym' }))
      ok(Math.abs(b.width - 448) < 2, t('gyms (desktop): Other gym\'s button keeps a real gym view\'s width (448 px)'), b)
    }
    ok(JSON.stringify(OG.stations) === JSON.stringify(V.stations), t('gyms: Other gym holds Keila Vesiveski\'s stations (Medium)'), OG.stations)
    await snap(page, `w${width}-gym-other.png`)

    // The API (spec §8): every gym and the selected one; an unknown gym is 404, not an id is 400, nothing changes
    const listed = await call(page, 'GET', '/api/gyms')
    ok(listed.status === 200 && listed.body.gyms.map((g) => g.slug).join() === 'keila-vesiveski,keila-keskus,other' && listed.body.selected === V.id,
      t('api: GET /api/gyms lists the three gyms in order and the selected one'), listed)
    const bad = [await call(page, 'PUT', '/api/settings', { gymId: '00000000-0000-4000-8000-000000000000' }), await call(page, 'PUT', '/api/settings', { gymId: 'keila-keskus' })]
    ok(bad[0].status === 404 && bad[1].status === 400 && (await gymOf(A)) === 'keila-vesiveski', t('api: PUT gymId of no gym → 404, not an id → 400, the gym unchanged'), bad.map((r) => r.status))

    // Selecting (spec §6.2): offline says so and nothing moves; then the list with the mark moved, kept on reload
    await page.goto(`${base}/settings/gyms/keila-keskus`)
    await ctx.setOffline(true)
    await main.getByRole('button', { name: 'Select this gym' }).click()
    ok(await seen(main.getByText("Couldn't save. Check your connection.")) && /keila-keskus$/.test(page.url()) && (await gymOf(A)) === 'keila-vesiveski',
      t('gyms: SELECT THIS GYM offline shows the line and changes nothing'), page.url())
    await backOnline(ctx, page)
    await main.getByRole('button', { name: 'Select this gym' }).click()
    ok(await until(() => /\/settings\/gyms$/.test(page.url())) && await until(async () => marked(await rowsOf(page), 'Keila Keskus')) && (await gymOf(A)) === 'keila-keskus',
      t('gyms: SELECT THIS GYM returns to the list with SELECTED on Keila Keskus'), await rowsOf(page))
    await page.reload()
    ok(await until(async () => marked(await rowsOf(page), 'Keila Keskus')), t('gyms: a reload keeps Keila Keskus selected'), await rowsOf(page))
    await page.getByRole('link', { name: 'Back', exact: true }).click()
    await page.waitForURL(/\/settings$/)
    const tile = lines(await page.getByRole('link', { name: /^Gym / }).innerText())
    ok(tile === 'Gym | Keila Keskus | Harju tn 2', t('gyms: Settings\' gym tile reads Keila Keskus'), tile)
    await page.getByRole('link', { name: /^Gym / }).click()
    await main.getByRole('link', { name: /^Keila Vesiveski/ }).click()
    await main.getByRole('button', { name: 'Select this gym' }).click()
    ok(await until(() => /\/settings\/gyms$/.test(page.url())) && await until(async () => marked(await rowsOf(page), 'Keila Vesiveski')) && (await gymOf(A)) === 'keila-vesiveski',
      t('gyms: back to Keila Vesiveski, the mark with it'), await rowsOf(page))
    // Red before the fix (Gate 4 review I1): the select replaced the view with a second list, so Back stayed on the list
    await page.goBack()
    const backTile = await until(() => /\/settings$/.test(page.url())) && lines(await page.getByRole('link', { name: /^Gym / }).innerText({ timeout: 5000 }).catch(() => ''))
    ok(backTile === 'Gym | Keila Vesiveski | Tallinna mnt 18', t('gyms: after selecting, the phone\'s Back reaches Settings, whose tile reads the gym just selected'), { url: page.url(), backTile })

    // The old address (spec §7) and an unknown gym
    await page.goto(`${base}/settings/club`)
    ok(await until(() => /\/settings\/gyms\/keila-vesiveski$/.test(page.url())), t('gyms: /settings/club opens the selected gym\'s view'), page.url())
    const unknown = await page.goto(`${base}/settings/gyms/no-such-gym`)
    ok(unknown.status() === 404 && await seen(page.getByRole('heading', { name: 'Page not found' })), t('gyms: an unknown gym is the not-found page (404)'), unknown.status())
    ok(page.errors.length === 0, t('gyms: no page errors'), page.errors)
    await ctx.close()

    // The first run (spec 4.4): an account without a gym (test account B) reaches nothing but Where do you train?
    const [fk] = await sql`SELECT confdeltype FROM pg_constraint WHERE conrelid = 'accounts'::regclass AND contype = 'f'
      AND conkey = ARRAY[(SELECT attnum FROM pg_attribute WHERE attrelid = 'accounts'::regclass AND attname = 'gym_id')]::smallint[]`
    ok(fk?.confdeltype === 'n', t('gyms: a gym removed centrally empties its accounts\' gym (gym_id ON DELETE SET NULL)'), fk)
    const B = await accountOf(await testUserId('b'))
    await sql`UPDATE accounts SET gym_id = NULL WHERE id = ${B}`
    const b = await newPage(browser, width)
    await signIn(b.page, base, 'b')
    const landed = []
    for (const path of ['/train', '/vault', '/progress', '/settings', '/settings/gyms', '/settings/gyms/keila-keskus', '/settings/club', '/workout']) {
      await b.page.goto(`${base}${path}`)
      landed.push(new URL(b.page.url()).pathname)
    }
    ok(landed.every((p) => p === '/welcome'), t('gyms: without a gym, Train, Vault, Progress, Settings, the gym list, a gym view, the old address and Session all open Where do you train?'), landed)
    const welcome = b.page.locator('main')
    ok(await seen(b.page.getByRole('heading', { level: 1, name: 'Where do you train?' })) && await b.page.getByRole('link', { name: 'Back', exact: true }).count() === 0 && await navLinks(b.page) === 0,
      t('gyms: Where do you train? has no back arrow and no navigation'))
    rows = await rowsOf(b.page)
    ok(rows.join(' / ') === LIST, t('gyms: Where do you train? lists the gyms, nothing marked'), rows)
    ok(await noSideways(b.page), t('gyms: Where do you train? never scrolls sideways'))
    if (desktop) {
      const [v, k, o] = await Promise.all(['Keila Vesiveski', 'Keila Keskus', 'Other gym'].map((n) => box(welcome.getByRole('button', { name: new RegExp(`^${n}`) }))))
      ok(leftOf(v, k) && below(o, v), t('gyms (desktop): Where do you train? is two columns of rows, Other gym under them'), { v, k, o })
    }
    await snap(b.page, `w${width}-welcome.png`)
    await b.ctx.setOffline(true)
    await welcome.getByRole('button', { name: /^Other gym/ }).click()
    ok(await seen(welcome.getByText("Couldn't save. Check your connection.")) && /\/welcome$/.test(b.page.url()) && (await gymOf(B)) === null,
      t('gyms: a pick offline shows the line, nothing moves'), b.page.url())
    await backOnline(b.ctx, b.page)
    await welcome.getByRole('button', { name: /^Other gym/ }).click()
    ok(await until(() => /\/train$/.test(b.page.url())) && await seen(b.page.getByRole('button', { name: 'Start session' })) && (await gymOf(B)) === 'other',
      t('gyms: picking Other gym selects it and opens Train'), b.page.url())
    await b.page.goto(`${base}/welcome`)
    ok(await until(() => /\/train$/.test(b.page.url())), t('gyms: with a gym, Where do you train? goes to Train'), b.page.url())
    ok(b.page.errors.length === 0, t('gyms: no page errors (first run)'), b.page.errors)
    await b.ctx.close()
    await resetSettings(B, 'keila-keskus') // spec §15: the second test account sits at Keila Keskus
  },

  /**
   * Spec update 5, Phase 5 (plan Task 5.2): the selected gym decides what Train, Swap and Create automatically hand out
   * (spec 4.5); a routine starts as saved and a running session keeps its exercises when the gym changes; a route that
   * makes a workout refuses an account without a gym.
   */
  async gymworkouts(browser, width, t) {
    await clearSessions()
    await clearVault()
    await resetSettings(A, 'keila-keskus')
    const { ctx, page } = await newPage(browser, width)
    await signIn(page, base)
    const gymId = async (slug) => (await sql`SELECT id FROM gyms WHERE slug = ${slug}`)[0].id
    const lacking = (names, lacks) => [...names].filter((n) => lacks.includes(n))

    // Train at Keila Keskus: START SESSION on the screen, then 20 starts and shuffles through the same route
    await page.goto(`${base}/train`)
    await page.getByRole('button', { name: 'Start session' }).click()
    await page.waitForURL(/\/workout/)
    await page.getByRole('checkbox').first().waitFor()
    const onScreen = await exerciseNames(page)
    ok(onScreen.length > 0 && !lacking(onScreen, KESKUS_LACKS).length, t('gymworkouts: START SESSION at Keila Keskus gives only what it has'), onScreen)
    await endSession(page)
    await clearSessions()
    const drawn = new Set()
    for (let i = 0; i < 20; i++) {
      const started = await call(page, 'POST', '/api/session', { minutes: [30, 45, 60][i % 3], focus: 'full-body' })
      for (const x of started.body?.exercises ?? []) drawn.add(x.exerciseName)
      const shuffled = await call(page, 'POST', `/api/session/${started.body?.id}/shuffle`)
      for (const x of Array.isArray(shuffled.body) ? shuffled.body : []) drawn.add(x.exerciseName)
      await clearSessions()
    }
    ok(drawn.size >= 10 && !lacking(drawn, KESKUS_LACKS).length, t('gymworkouts: 20 starts and shuffles at 30, 45 and 60 at Keila Keskus never give what it lacks'), { size: drawn.size, lacking: lacking(drawn, KESKUS_LACKS) })

    // Create automatically at 30, 45 and 60, rolled again, at each club
    const b = page.getByRole('dialog', { name: 'New routine' })
    const built = async () => {
      await page.goto(`${base}/vault`)
      await page.getByRole('button', { name: 'New routine' }).click()
      const lengths = b.getByRole('radiogroup', { name: 'Length' })
      const names = new Set()
      for (const length of ['30 min', '45 min', '60 min']) {
        await segment(lengths, length).click()
        for (let i = 0; i < 4; i++) {
          for (const n of await b.getByRole('region', { name: 'Routine' }).locator('li').evaluateAll((els) => els.map((e) => e.innerText.split('\n')[0]))) names.add(n)
          await b.getByRole('button', { name: 'Roll again' }).click()
        }
      }
      await page.keyboard.press('Escape')
      await discard(page)
      return names
    }
    const atKeskus = await built()
    ok(atKeskus.size >= 15 && !lacking(atKeskus, KESKUS_LACKS).length, t('gymworkouts: Create automatically at Keila Keskus never picks what it lacks'), { size: atKeskus.size, lacking: lacking(atKeskus, KESKUS_LACKS) })
    await call(page, 'PUT', '/api/settings', { gymId: await gymId('keila-vesiveski') })
    const atVesiveski = await built()
    ok(atVesiveski.size >= 15 && !lacking(atVesiveski, VESIVESKI_LACKS).length, t('gymworkouts: Create automatically at Keila Vesiveski never picks Leg Extensions, Lying Leg Curls or the rest it lacks'), { size: atVesiveski.size, lacking: lacking(atVesiveski, VESIVESKI_LACKS) })

    // A routine saved at Vesiveski with Hack Squat starts unchanged at Keskus ("a routine is a routine")
    const saved = (await call(page, 'POST', '/api/vault', { custom: true, name: 'Hack day', exercises: [{ name: 'Hack Squat' }, { name: 'Plank' }] })).body
    await call(page, 'PUT', '/api/settings', { gymId: await gymId('keila-keskus') })
    const fromVault = (await call(page, 'POST', '/api/session', { vaultId: saved.id })).body
    ok(fromVault?.exercises?.map((x) => x.exerciseName).join() === 'Hack Squat,Plank', t('gymworkouts: a routine with Hack Squat, saved at Vesiveski, starts unchanged at Keskus'), fromVault?.exercises?.map((x) => x.exerciseName))

    // Swap at Keskus: the route refuses a swap to what it lacks; the dice never offers one
    const hack = fromVault.exercises.find((x) => x.exerciseName === 'Hack Squat')
    const refused = await call(page, 'PATCH', `/api/session/${fromVault.id}/exercise/${hack.id}`, { swapTo: 'Smith Machine Squat' })
    ok(refused.status === 400, t('gymworkouts: at Keskus a swap to Smith Machine Squat answers 400'), refused.status)
    await page.goto(`${base}/workout`)
    await page.getByRole('checkbox').first().waitFor()
    const swappedTo = new Set()
    for (let i = 0; i < 12; i++) {
      const current = (await exerciseNames(page)).find((n) => n !== 'Plank') // the Hack Squat row, whatever it became
      await page.getByRole('button', { name: `Swap ${current}`, exact: true }).click()
      await until(async () => !(await exerciseNames(page)).includes(current), 2000)
      swappedTo.add((await exerciseNames(page)).find((n) => n !== 'Plank'))
    }
    ok(swappedTo.size >= 3 && !lacking(swappedTo, KESKUS_LACKS).length, t('gymworkouts: Swap at Keskus never offers what it lacks'), [...swappedTo])

    // The gym changes while a session runs: the session keeps its exercises
    await page.waitForLoadState('networkidle') // every swap has reached the server
    await until(async () => (await storedRows()).map((r) => r.name).join() === (await exerciseNames(page)).join())
    const before = (await storedRows()).map((r) => r.name)
    await call(page, 'PUT', '/api/settings', { gymId: await gymId('keila-vesiveski') })
    await page.reload()
    await page.getByRole('checkbox').first().waitFor()
    ok((await exerciseNames(page)).join() === before.join() && (await storedRows()).map((r) => r.name).join() === before.join(), t('gymworkouts: a running session keeps its exercises when the gym changes'), { before, after: await exerciseNames(page) })
    // At Vesiveski the swap rule is Vesiveski's: Leg Extensions refused, Leg Press allowed, on a fresh Hack day
    await endSession(page)
    await clearSessions()
    const atV = (await call(page, 'POST', '/api/session', { vaultId: saved.id })).body
    const hackV = atV.exercises.find((x) => x.exerciseName === 'Hack Squat')
    const legExt = await call(page, 'PATCH', `/api/session/${atV.id}/exercise/${hackV.id}`, { swapTo: 'Leg Extensions' })
    const legPress = await call(page, 'PATCH', `/api/session/${atV.id}/exercise/${hackV.id}`, { swapTo: 'Leg Press' })
    ok(legExt.status === 400 && legPress.status === 200, t('gymworkouts: at Vesiveski a swap to Leg Extensions answers 400, to Leg Press 200'), [legExt.status, legPress.status])
    await clearSessions()

    // Without a gym, the routes that make a workout refuse (spec 4.4); the pages send to Where do you train?
    await sql`UPDATE accounts SET gym_id = NULL WHERE id = ${A}`
    const noGym = await call(page, 'POST', '/api/session', { minutes: 30, focus: 'full-body' })
    ok(noGym.status === 409 && (await storedRows()).length === 0, t('gymworkouts: without a gym, a timed start answers 409 and starts nothing'), noGym)
    const asSaved = (await call(page, 'POST', '/api/session', { vaultId: saved.id })).body
    const tick = await call(page, 'PATCH', `/api/session/${asSaved?.id}/exercise/${asSaved?.exercises?.[0]?.id}`, { completed: true })
    const noGymSwap = await call(page, 'PATCH', `/api/session/${asSaved?.id}/exercise/${asSaved?.exercises?.[0]?.id}`, { swapTo: 'Leg Press' })
    ok(asSaved?.exercises?.length === 2 && tick.status === 200 && noGymSwap.status === 409,
      t('gymworkouts: without a gym a saved routine still starts and ticks, a swap answers 409'), [asSaved?.exercises?.length, tick.status, noGymSwap.status])

    // A gym removed while Session is open (spec §6 flow 7; finish review R1): the swap the phone queued is refused, the
    // tick queued behind it still reaches the server, and the screen shows the server's exercise again
    await clearSessions()
    await resetSettings()
    await startSession(page, 30)
    const [first] = await exerciseNames(page)
    await sql`UPDATE accounts SET gym_id = NULL WHERE id = ${A}`
    await page.getByRole('button', { name: `Swap ${first}`, exact: true }).click()
    await tickButton(page, 1).click()
    ok(await until(async () => (await storedRows())[1]?.completed === true, 12000) && (await storedRows())[0]?.name === first
      && await until(async () => (await exerciseNames(page))[0] === first),
      t('gymworkouts: a gym removed mid-session: the queued swap is refused, the tick behind it is stored, the screen shows the server'),
      { stored: await storedRows(), shown: await exerciseNames(page) })
    // A change made while Session reads the server after a refusal (Finish ship, 1440): the read is stale, but the screen
    // must still end on the server's state. Session's reads are held 1.5 s; the tick lands during the first one
    await clearSessions()
    await resetSettings()
    await startSession(page, 30)
    const [firstAgain] = await exerciseNames(page)
    await sql`UPDATE accounts SET gym_id = NULL WHERE id = ${A}`
    await page.route('**/api/session', async (route) => {
      if (route.request().method() === 'GET') await new Promise((r) => setTimeout(r, 1500))
      await route.continue()
    })
    const refusedSwap = page.waitForResponse((r) => r.request().method() === 'PATCH' && r.status() === 409)
    await page.getByRole('button', { name: `Swap ${firstAgain}`, exact: true }).click()
    await refusedSwap
    await page.waitForTimeout(300) // the read after the refusal is under way
    await tickButton(page, 2).click()
    ok(await until(async () => (await storedRows())[2]?.completed === true, 12000) && await until(async () => (await exerciseNames(page))[0] === firstAgain, 12000),
      t('gymworkouts: a tick made while Session reads the server after a refusal: stored, and the screen ends on the server'),
      { stored: await storedRows(), shown: await exerciseNames(page) })
    await page.unroute('**/api/session')
    ok(page.errors.length === 0, t('gymworkouts: no page errors'), page.errors)
    await ctx.close()
    await cleanup()
  },

  /**
   * Spec update 5 (plan Task 3.5): two real accounts never see each other's rows on any screen or route, the database
   * refuses it too, parallel first requests make one account, and every table holding personal data has row-level
   * security and a cascade link to accounts. Once per run.
   */
  async accounts(browser, width, t) {
    const B = await accountOf(await testUserId('b'))
    const clearB = async () => {
      await sql`DELETE FROM workout_sessions WHERE account_id = ${B}`
      await sql`DELETE FROM vault_workouts WHERE account_id = ${B}`
      await resetSettings(B, 'keila-keskus') // spec §15: the second test account sits at Keila Keskus
    }
    await clearB()
    if (width !== widths[0]) { // the cap's line on the screens at every width; the rest once per run
      await capShown(browser, width, t, B)
      return clearB()
    }
    const day = todayIn()
    // A's hand-added visit: visitDay, or today on the 1st, so it is on this month's calendar
    const visitDay = addDays(day, -1).slice(0, 7) === day.slice(0, 7) ? addDays(day, -1) : day
    const a = await newPage(browser, width)
    await signIn(a.page, base)
    const routine = (await call(a.page, 'POST', '/api/vault', { custom: true, name: 'Only A', exercises: [{ name: 'Plank' }] })).body
    await call(a.page, 'PUT', '/api/settings', { defaultVaultId: routine.id })
    await call(a.page, 'PUT', '/api/settings', { membershipStart: `${day.slice(0, 7)}-01`, membershipMonths: 6, membershipPriceCents: 12000 })
    await call(a.page, 'POST', `/api/visits/${visitDay}`)
    const session = (await call(a.page, 'POST', '/api/session', { minutes: 30, focus: 'full-body' })).body
    ok(Boolean(routine.id && session.id && session.exercises?.length), t('accounts: A has a routine, a default, a membership, a visit and a running session'), [routine.id, session.id])

    const b = await newPage(browser, width)
    await signIn(b.page, base, 'b')
    await b.page.goto(`${base}/train`)
    ok(new URL(b.page.url()).pathname === '/train' && await seen(b.page.getByText(/: 0 visits$/)) && !(await b.page.getByText('Last session').count()),
      t('accounts: B on Train: no running session, 0 visits, no last session'), await pageText(b.page))
    await b.page.goto(`${base}/vault`)
    ok(await seen(b.page.getByText('No routines yet. Build one, or save a session with Save to Vault.', { exact: true })), t("accounts: B on Vault: none of A's routines"))
    await b.page.goto(`${base}/settings`)
    ok(await seen(b.page.getByText('No membership yet.', { exact: true })), t('accounts: B on Settings: no membership'))
    // Progress: A's visit is crossed on A's month and counted in A's Summary (so the check can fail), and on B's neither
    const progress = async (page) => {
      await page.goto(`${base}/progress`)
      const crossed = await seen(dayCell(page, visitDay, true), 3000)
      if (width < 1024) await page.getByRole('radiogroup', { name: 'Progress' }).getByText('Summary', { exact: true }).click()
      const region = page.getByRole('region', { name: 'Summary' })
      await region.waitFor()
      return { crossed, visits: await tileText(region, 'Visits') }
    }
    const progA = await progress(a.page)
    const progB = await progress(b.page)
    ok(progA.crossed && /^Visits 1\b/.test(progA.visits) && !progB.crossed && /^Visits 0\b/.test(progB.visits),
      t("accounts: Progress: A's visit crossed and counted for A, on B's month and Summary nothing"), { progA, progB })
    const visitsB = (await call(b.page, 'GET', `/api/visits?month=${visitDay.slice(0, 7)}`)).body
    const summaryB = (await call(b.page, 'GET', '/api/summary')).body
    const settingsB = (await call(b.page, 'GET', '/api/settings')).body
    const vaultB = (await call(b.page, 'GET', '/api/vault')).body
    ok(visitsB.visits === 0 && summaryB.visits === 0 && summaryB.membership === null && settingsB.membershipStart === null && settingsB.defaultVaultId === null && vaultB.length === 0,
      t("accounts: B's month, Summary, settings and Vault hold nothing of A's"), { visitsB, summaryB: { visits: summaryB.visits, membership: summaryB.membership }, settingsB, vault: vaultB.length })

    // B with A's ids: not found; A's rows untouched (DELETE on the Vault and a visit stay idempotent 200s: their proof is A's rows)
    const ex = session.exercises[0].id
    const tries = {
      'PUT /api/vault': (await call(b.page, 'PUT', '/api/vault', { id: routine.id, name: 'Hijacked', exercises: [{ name: 'Plank' }] })).status,
      'PUT /api/settings defaultVaultId': (await call(b.page, 'PUT', '/api/settings', { defaultVaultId: routine.id })).status,
      'POST /api/session vaultId': (await call(b.page, 'POST', '/api/session', { vaultId: routine.id })).status,
      'PATCH exercise': (await call(b.page, 'PATCH', `/api/session/${session.id}/exercise/${ex}`, { completed: true })).status,
      'POST shuffle': (await call(b.page, 'POST', `/api/session/${session.id}/shuffle`)).status,
      'POST end': (await call(b.page, 'POST', `/api/session/${session.id}/end`)).status,
    }
    ok(Object.values(tries).every((s) => s === 404), t("accounts: every route taking an id answers 404 to B for A's ids"), tries)
    await call(b.page, 'DELETE', '/api/vault', { id: routine.id })
    await call(b.page, 'DELETE', `/api/visits/${visitDay}`)
    const [aLeft] = await sql`SELECT (SELECT name FROM vault_workouts WHERE id = ${routine.id}) AS routine,
      (SELECT count(*)::int FROM workout_sessions WHERE account_id = ${A} AND completed_at IS NULL) AS running,
      (SELECT count(*)::int FROM workout_sessions WHERE account_id = ${A} AND source = 'manual') AS visits,
      (SELECT completed FROM workout_exercises WHERE id = ${ex}) AS ticked, (SELECT membership_months FROM accounts WHERE id = ${A}) AS months`
    ok(aLeft.routine === 'Only A' && aLeft.running === 1 && aLeft.visits === 1 && aLeft.ticked === false && aLeft.months === 6, t("accounts: A's routine, session, tick, visit and membership survive B's calls"), aLeft)

    // The database itself: under the app's role, B sees only B's rows, and nothing without the account set
    await call(b.page, 'POST', '/api/vault', { custom: true, name: 'Only B', exercises: [{ name: 'Plank' }] })
    await call(b.page, 'POST', `/api/visits/${visitDay}`)
    const app = neon(process.env.DATABASE_URL)
    const [, sessB, vaultRows, accountRows, exRows] = await app.transaction([
      app`SELECT set_config('app.account_id', ${B}, true)`,
      app`SELECT account_id FROM workout_sessions`, app`SELECT account_id FROM vault_workouts`, app`SELECT id FROM accounts`, app`SELECT session_id FROM workout_exercises`,
    ])
    ok(sessB.length === 1 && sessB.every((r) => r.account_id === B) && vaultRows.length === 1 && vaultRows.every((r) => r.account_id === B) && accountRows.length === 1 && accountRows[0].id === B && exRows.length === 0,
      t("accounts: the app role, set to B, reads only B's rows with no filter"), { sessions: sessB.length, vault: vaultRows.length, accounts: accountRows.length, exercises: exRows.length })
    const [unset] = await app`SELECT (SELECT count(*) FROM workout_sessions) + (SELECT count(*) FROM vault_workouts) + (SELECT count(*) FROM accounts) + (SELECT count(*) FROM workout_exercises) AS n`
    let intrusion
    try { await app.transaction([app`SELECT set_config('app.account_id', ${B}, true)`, app`INSERT INTO vault_workouts (account_id, name, duration, exercises) VALUES (${A}, 'Intruder', 30, '[]')`]) } catch (e) { intrusion = e.code }
    ok(Number(unset.n) === 0 && intrusion === '42501', t('accounts: no account set reads nothing; writing a row for A as B is refused (42501)'), { unset: unset.n, intrusion })

    // Five first requests at once from a new person make one account
    const [fresh] = await createThrowaways(1)
    try {
      const c = await newPage(browser, width)
      await signInAs(c.page, base, fresh)
      const answers = await Promise.all(Array.from({ length: 5 }, () => c.page.request.get(`${base}/api/settings`)))
      const [{ n }] = await sql`SELECT count(*)::int AS n FROM accounts WHERE clerk_user_id = ${fresh}`
      ok(answers.every((r) => r.status() === 200) && n === 1, t('accounts: 5 parallel first requests make one account'), { statuses: answers.map((r) => r.status()), accounts: n })
      await c.ctx.close()
    } finally {
      await dropThrowaway(fresh)
    }

    // Every table: row-level security on; personal data linked to accounts with on delete cascade, directly or through its parent
    const CENTRAL = ['gyms'] // read by every account, written only by migrations (Spec update 5, §5.1)
    const tables = await sql`WITH fk AS (
        SELECT con.conrelid, con.confrelid, con.confdeltype, a.attname FROM pg_constraint con
        JOIN pg_attribute a ON a.attrelid = con.conrelid AND a.attnum = ANY(con.conkey) WHERE con.contype = 'f')
      SELECT c.relname AS name, c.relrowsecurity AS rls,
        EXISTS (SELECT 1 FROM pg_attribute a WHERE a.attrelid = c.oid AND a.attname = 'account_id' AND NOT a.attisdropped) AS has_account,
        EXISTS (SELECT 1 FROM fk WHERE fk.conrelid = c.oid AND fk.attname = 'account_id' AND fk.confrelid = 'accounts'::regclass AND fk.confdeltype = 'c') AS account_cascade,
        EXISTS (SELECT 1 FROM fk JOIN pg_attribute p ON p.attrelid = fk.confrelid AND p.attname = 'account_id' AND NOT p.attisdropped
                WHERE fk.conrelid = c.oid AND fk.confdeltype = 'c') AS parent_cascade
      FROM pg_class c WHERE c.relnamespace = 'public'::regnamespace AND c.relkind = 'r' AND c.relname <> 'schema_migrations' ORDER BY 1`
    const broken = tables.filter((x) => !x.rls || (x.name !== 'accounts' && !CENTRAL.includes(x.name) && !(x.has_account ? x.account_cascade : x.parent_cascade)))
    ok(tables.length >= 4 && broken.length === 0, t('accounts: every table has row-level security and its personal rows cascade from accounts'), broken.length ? broken : tables.map((x) => x.name))

    // The routine cap (spec §5.6, Task 3.4): 50 per account; a 51st is refused, and the builder says so
    await sql`DELETE FROM vault_workouts WHERE account_id = ${B}`
    await sql`INSERT INTO vault_workouts (account_id, name, duration, exercises, custom, origin)
      SELECT ${B}, 'Cap ' || g, 6, '[{"name":"Plank"}]', true, 'manual' FROM generate_series(1, 49) g`
    const fiftieth = (await call(b.page, 'POST', '/api/vault', { custom: true, name: 'Fiftieth', exercises: [{ name: 'Plank' }] })).status
    const built51 = (await call(b.page, 'POST', '/api/vault', { custom: true, name: 'One too many', exercises: [{ name: 'Plank' }] })).status
    const saved51 = (await call(b.page, 'POST', '/api/vault', { name: 'Saved too many', duration: 30, exercises: [{ name: 'Plank', sets: 3, reps: 12 }] })).status
    const [{ n: atCap }] = await sql`SELECT count(*)::int AS n FROM vault_workouts WHERE account_id = ${B}`
    ok(fiftieth === 200 && built51 === 409 && saved51 === 409 && atCap === 50, t('accounts: the 50th routine saves; a 51st, built or saved from a session, answers 409'), { fiftieth, built51, saved51, atCap })
    await capShown(browser, width, t, B)

    ok(a.page.errors.length === 0 && b.page.errors.length === 0, t('accounts: no page errors'), [...a.page.errors, ...b.page.errors])
    await a.ctx.close()
    await b.ctx.close()
    await clearB()
    await cleanup()
  },

  /**
   * Leaving (spec 4.6, 4.7, §5.5, §15; plan Tasks 2.2 and 6.4): DELETE ACCOUNT removes everything of the account, in
   * the database and in Clerk, and nothing of anyone else's; it is safe to repeat; a sign-in older than 5 minutes goes
   * through sign-in and back, where another account is refused; the Clerk webhook deletes too; signing out leaves no
   * session copy. Deletes only throwaway users this run made (`confirmDelete`, `deleteThrowaway`).
   */
  async delete(browser, width, t) {
    const st = stale[width]
    const [main, halfway, other] = await createThrowaways(3)
    const mine = new Set([main, halfway, other, st.id])
    const pages = [st]
    /** A new page signed in as `id`; with a sign-in address, through Clerk's sign-in component and on to its redirect_url. */
    const open = async (id, path) => {
      const p = await newPage(browser, width)
      pages.push(p)
      await (path ? signInThrough(p.page, base, id, path) : signInAs(p.page, base, id))
      return p
    }
    const tileDelete = (page) => page.getByRole('button', { name: 'Delete account', exact: true })
    const confirm = (page) => confirmDelete(page, mine)
    const backOnSheet = async (page) => await until(() => /\/settings\?delete=/.test(page.url()), 15000) && await seen(deleteSheet(page))
    const rowsOf = async (id) => (await sql`SELECT (SELECT count(*)::int FROM accounts WHERE id = ${id}) AS accounts,
      (SELECT count(*)::int FROM workout_sessions WHERE account_id = ${id}) AS sessions,
      (SELECT count(*)::int FROM workout_exercises e JOIN workout_sessions s ON s.id = e.session_id WHERE s.account_id = ${id}) AS exercises,
      (SELECT count(*)::int FROM vault_workouts WHERE account_id = ${id}) AS routines`)[0]
    // Every other account (the owner's, A's): its row and its counts
    const everyoneElse = async () => JSON.stringify(await sql`SELECT to_jsonb(a) - 'updated_at' AS account,
      (SELECT count(*)::int FROM workout_sessions s WHERE s.account_id = a.id) AS sessions,
      (SELECT count(*)::int FROM workout_exercises e JOIN workout_sessions s ON s.id = e.session_id WHERE s.account_id = a.id) AS exercises,
      (SELECT count(*)::int FROM vault_workouts v WHERE v.account_id = a.id) AS routines
      FROM accounts a WHERE a.clerk_user_id <> ALL(${[...mine]}) ORDER BY a.id`)
    /** What is left of an account in any table that has an account, login or session column, read from the database
     *  itself, so a table added later is checked too. */
    const leftovers = async (accountId, clerkId, sessionIds) => {
      const columns = await sql`SELECT c.table_name AS t, c.column_name AS c FROM information_schema.columns c
        JOIN information_schema.tables x ON x.table_name = c.table_name AND x.table_schema = c.table_schema AND x.table_type = 'BASE TABLE'
        WHERE c.table_schema = 'public' AND c.column_name IN ('account_id', 'clerk_user_id', 'session_id')`
      const found = {}
      for (const { t: table, c: column } of [...columns, { t: 'accounts', c: 'id' }]) {
        const values = column === 'session_id' ? sessionIds : column === 'clerk_user_id' ? [clerkId] : [accountId]
        const [{ n }] = await sql.query(`SELECT count(*)::int AS n FROM "${table}" WHERE "${column}"::text = ANY($1)`, [values])
        if (n) found[`${table}.${column}`] = n
      }
      return found
    }

    try {
      // SIGN OUT takes the session copy off the phone (spec §5.5). While a session runs the app shows only Session (spec
      // §4), so the copy here is one whose session was dropped on another device: the phone still holds it
      const copyOf = (page) => page.evaluate(() => localStorage.getItem('gympal.session'))
      /** A session copy on the phone: a session opened on Session, then dropped elsewhere (deleted here). */
      const strandCopy = async (page, accountId) => {
        const { body: s } = await call(page, 'POST', '/api/session', { minutes: 30, focus: 'full-body' })
        await page.goto(`${base}/workout`)
        const held = await until(async () => (await copyOf(page)) !== null)
        await page.goto('about:blank') // off Session first: it reacts to its session going
        await sql`DELETE FROM workout_sessions WHERE id = ${s?.id ?? null} AND account_id = ${accountId}`
        return held
      }
      const a = await newPage(browser, width)
      pages.push(a)
      await signIn(a.page, base)
      const hadCopy = await strandCopy(a.page, A)
      await a.page.goto(`${base}/settings`)
      await a.page.getByRole('button', { name: 'Sign out', exact: true }).click()
      ok(hadCopy && await onSignIn(a.page) && (await copyOf(a.page)) === null, t("SIGN OUT: the session copy leaves the phone"), { hadCopy, url: a.page.url() })

      // A throwaway account with a routine, a default, a membership, two visits, a session copy on the phone and, once
      // Settings shows, a session started on another device
      const day = todayIn()
      const m = await open(main)
      const mainId = await accountOf(main)
      await resetSettings(mainId, 'keila-keskus')
      const routine = (await call(m.page, 'POST', '/api/vault', { custom: true, name: 'Leaving', exercises: [{ name: 'Plank' }] })).body
      const seeded = [
        (await call(m.page, 'PUT', '/api/settings', { defaultVaultId: routine?.id })).status,
        (await call(m.page, 'PUT', '/api/settings', { membershipStart: `${day.slice(0, 7)}-01`, membershipMonths: 6, membershipPriceCents: 12000 })).status,
        (await call(m.page, 'POST', `/api/visits/${addDays(day, -1)}`)).status,
        (await call(m.page, 'POST', `/api/visits/${addDays(day, -2)}`)).status,
      ]
      const mainCopy = await strandCopy(m.page, mainId)
      await m.page.goto(`${base}/settings`)
      await m.page.getByRole('heading', { level: 1, name: 'Settings' }).waitFor()
      seeded.push((await call(m.page, 'POST', '/api/session', { minutes: 30, focus: 'full-body' })).status)
      const owned = await rowsOf(mainId)
      const mainSessions = (await sql`SELECT id FROM workout_sessions WHERE account_id = ${mainId}`).map((r) => r.id)
      const [{ running }] = await sql`SELECT count(*)::int AS running FROM workout_sessions WHERE account_id = ${mainId} AND completed_at IS NULL`
      ok(Boolean(routine?.id) && seeded.every((s) => s === 200) && owned.sessions === 3 && running === 1 && owned.routines === 1 && owned.exercises > 0 && mainCopy && (await copyOf(m.page)) !== null,
        t('delete: the throwaway has a routine, a default, a membership, two visits, a running session and a session copy on the phone'), { seeded, owned, running })
      const before = await everyoneElse()

      // Settings' Account tile (spec 4.1, DESIGN.md §4): SIGN OUT at the left, DELETE ACCOUNT apart at the right edge
      const out = await box(m.page.getByRole('button', { name: 'Sign out', exact: true }))
      const del = await box(tileDelete(m.page))
      ok(leftOf(out, del) && del.x - (out.x + out.width) > 40, t('Account tile: SIGN OUT at the left, DELETE ACCOUNT apart at the right'), { out, del })

      // The route refuses another account and a request without one (ApplyKit R1)
      const refused = [(await call(m.page, 'POST', '/api/account/delete', { expectedUserId: uid })).status, (await call(m.page, 'POST', '/api/account/delete', {})).status]
      ok(same(refused, [409, 400]) && same(await rowsOf(mainId), owned), t('api: a delete naming another account is 409, naming none 400; nothing deleted'), refused)

      // The sheet, then KEEP MY ACCOUNT
      await tileDelete(m.page).click()
      const s = deleteSheet(m.page)
      const keep = s.getByRole('button', { name: 'Keep my account', exact: true })
      ok(await seen(s.getByText("Your visits, routines, membership and settings are deleted. This can't be undone.", { exact: true }))
        && below(await box(keep), await box(s.getByRole('button', { name: 'Delete account', exact: true }))), t('DELETE ACCOUNT: the sheet says what goes; DELETE ACCOUNT on top, KEEP MY ACCOUNT under it'))
      await snap(m.page, `w${width}-delete-sheet.png`)
      await keep.click()
      ok(await sheetClosed(m.page) && same(await rowsOf(mainId), owned), t('KEEP MY ACCOUNT: the sheet closes, nothing is deleted'))

      // Offline: the line, everything kept
      await tileDelete(m.page).click()
      await m.ctx.setOffline(true)
      await confirm(m.page)
      ok(await seen(s.getByText("Couldn't delete. Check your connection.", { exact: true })) && await s.isVisible() && same(await rowsOf(mainId), owned),
        t('offline: DELETE ACCOUNT says it could not delete; the sheet and every row stay'))
      await backOnline(m.ctx, m.page)

      // The session as it stands just before the delete, a fresh token in it: its last minute is checked after
      await m.page.evaluate(() => window.Clerk.session?.getToken({ skipCache: true }))
      const lastCookies = await m.ctx.cookies()

      // Deleting… (the answer held back 2 s to see it), then sign-in with the line
      await m.page.route('**/api/account/delete', async (route) => {
        await new Promise((r) => setTimeout(r, 2000))
        await route.continue()
      })
      await confirm(m.page)
      const working = s.getByRole('button', { name: 'Deleting…', exact: true })
      ok(await seen(working, 1500) && await working.isDisabled() && await keep.isDisabled(), t('DELETE ACCOUNT: Deleting…, both buttons off'))
      await m.page.keyboard.press('Escape')
      ok(await s.isVisible(), t('Deleting…: the sheet cannot be closed'))
      await snap(m.page, `w${width}-deleting.png`)
      ok(await onSignIn(m.page) && await seen(deletedLine(m.page), 10000), t('deleted: sign-in with "Your account is deleted."'), m.page.url())
      await snap(m.page, `w${width}-deleted.png`)
      ok((await copyOf(m.page)) === null, t('deleted: the session copy has left the phone'))
      await m.page.waitForTimeout(1500) // Clerk's own navigations after a sign-out (the reason the line is not in the address)
      ok(await deletedLine(m.page).isVisible(), t('deleted: the line stays once Clerk has settled')) // finish review R6
      await m.page.reload()
      ok(await seen(m.page.getByRole('heading', { name: 'Sign in to GymPal 24/7' }), 15000) && (await deletedLine(m.page).count()) === 0, t('deleted: the line shows once (not after a reload)'))
      const left = await leftovers(mainId, main, mainSessions)
      ok(same(left, {}), t('deleted: no table holds a row of the account'), left)
      ok((await deleteThrowaway(main)) === 'gone', t('deleted: Clerk answers 404 for the user'))
      // The deleted person's session token lives up to a minute more (Gate 6 review M1, M5): with it, Settings goes to
      // sign-in, the API answers 401, a second delete answers 200, and nothing makes the account again
      const late = await browser.newContext()
      await late.addCookies(lastCookies)
      const lateSettings = await late.request.get(`${base}/settings`, { maxRedirects: 0 })
      const lateApi = (await late.request.get(`${base}/api/settings`)).status()
      const secondDelete = (await late.request.post(`${base}/api/account/delete`, { data: { expectedUserId: main } })).status()
      const [{ n: remadeMain }] = await sql`SELECT count(*)::int AS n FROM accounts WHERE clerk_user_id = ${main}`
      await late.close()
      ok(lateSettings.status() === 307 && /\/sign-in/.test(lateSettings.headers().location ?? '') && lateApi === 401 && secondDelete === 200 && remadeMain === 0,
        t("deleted: in the session's last minute Settings goes to sign-in, the API answers 401, a second delete 200, no account again"),
        { settings: [lateSettings.status(), lateSettings.headers().location], lateApi, secondDelete, remadeMain })
      ok((await everyoneElse()) === before, t("deleted: every other account (the owner's, A's) has the same rows"))

      // Stopped halfway (review focus 4): the account row is gone already; DELETE ACCOUNT again removes the Clerk user.
      // On an empty `?delete=` (finish review R7): no trip, so the sheet stays shut until tapped (Vercel drops an empty
      // parameter from the server's read, so opening it from the address broke hydration, Finish ship), and it deletes
      // the signed-in account, not a 409
      const h = await open(halfway)
      const halfId = await accountOf(halfway)
      await resetSettings(halfId)
      await h.page.goto(`${base}/settings?delete=`)
      await h.page.getByRole('heading', { level: 1, name: 'Settings' }).waitFor()
      await sql`DELETE FROM accounts WHERE id = ${halfId}`
      await tileDelete(h.page).click()
      const answer = h.page.waitForResponse((r) => r.url().endsWith('/api/account/delete')).catch(() => null) // never an unhandled rejection
      await confirm(h.page)
      const status = (await answer)?.status()
      ok(status === 200 && await onSignIn(h.page) && await seen(deletedLine(h.page), 10000), t('halfway: DELETE ACCOUNT again answers 200 and lands on sign-in'), { status, url: h.page.url() })
      const [{ n: remade }] = await sql`SELECT count(*)::int AS n FROM accounts WHERE clerk_user_id = ${halfway}`
      ok(remade === 0 && (await deleteThrowaway(halfway)) === 'gone', t('halfway: the Clerk user is removed, no account made again'), remade)

      // A sign-in older than 5 minutes (plan Task 2.2): sign in again, then back to the sheet
      const wait = st.at + 5 * 60_000 + 15_000 - Date.now()
      if (wait > 0) await st.page.waitForTimeout(wait)
      const staleId = await accountOf(st.id)
      const staleOwned = await rowsOf(staleId)
      await st.page.goto(`${base}/settings`)
      await tileDelete(st.page).click()
      await confirm(st.page)
      ok(await onSignIn(st.page) && await seen(st.page.getByRole('status').filter({ hasText: 'Sign in again to delete your account.' }), 10000),
        t('stale sign-in: DELETE ACCOUNT goes to sign-in with "Sign in again to delete your account."'), st.page.url())
      const trip = new URL(st.page.url())
      ok(trip.searchParams.get('redirect_url') === `${base}/settings?delete=${st.id}` && same(await rowsOf(staleId), staleOwned),
        t('stale sign-in: nothing deleted; sign-in returns to the sheet'), trip.search)
      await snap(st.page, `w${width}-sign-in-again.png`)
      const tripPath = trip.pathname + trip.search

      // Another account comes back: refused, nothing deleted
      const otherId = await accountOf(other)
      await resetSettings(otherId, 'keila-keskus')
      const o = await open(other, tripPath)
      ok(await backOnSheet(o.page), t('back from sign-in: Settings with the Delete account sheet open'), o.page.url())
      await confirm(o.page)
      ok(await seen(deleteSheet(o.page).getByText('That was another account. Nothing was deleted.', { exact: true })) && same(await rowsOf(staleId), staleOwned) && (await rowsOf(otherId)).accounts === 1,
        t('another account came back: "That was another account. Nothing was deleted."; both accounts kept'))
      await snap(o.page, `w${width}-other-account.png`)
      await deleteSheet(o.page).getByRole('button', { name: 'Keep my account', exact: true }).click()
      ok(await sheetClosed(o.page) && new URL(o.page.url()).search === '', t('KEEP MY ACCOUNT: the sheet closes, the address forgets the trip'), o.page.url())
      // A 401 from the delete (finish review R2: the delete went through, its answer was lost, the session is gone by the
      // retry): sign-in, not "Couldn't delete" for ever. The answer is made here; nothing reaches the server
      await o.page.route('**/api/account/delete', (route) => route.fulfill({ status: 401, contentType: 'application/json', body: '{"error":"Unauthorized"}' }))
      await tileDelete(o.page).click()
      await confirm(o.page)
      ok(await onSignIn(o.page) && (await deletedLine(o.page).count()) === 0 && (await rowsOf(otherId)).accounts === 1,
        t('the delete answered 401: sign-in, without the deleted line; nothing deleted'), o.page.url())
      await o.ctx.close()

      // The webhook (spec §7): a forged event changes nothing; a Clerk user deleted elsewhere loses its account
      const event = JSON.stringify({ type: 'user.deleted', object: 'event', data: { id: other, object: 'user', deleted: true } })
      const hook = (headers) => fetch(`${base}/api/webhooks/clerk`, { method: 'POST', headers: { 'content-type': 'application/json', ...headers }, body: event })
      const forged = (await hook({ 'svix-id': 'msg_forged', 'svix-timestamp': String(Math.floor(Date.now() / 1000)), 'svix-signature': `v1,${Buffer.alloc(32).toString('base64')}` })).status
      ok(forged === 400 && (await rowsOf(otherId)).accounts === 1, t('webhook: a forged event is refused (400), nothing deleted'), forged)
      if (/^http:\/\/(localhost|127\.)/.test(base)) {
        // Clerk delivers to the production endpoint; a local build gets the same event signed here with the same secret
        const real = (await hook(signedHeaders(event))).status
        ok(real === 204 && (await rowsOf(otherId)).accounts === 0, t('webhook: a signed user.deleted deletes the account'), real)
      } else {
        ok((await deleteThrowaway(other)) === 'deleted' && await until(async () => (await rowsOf(otherId)).accounts === 0, 30_000),
          t('webhook: a Clerk user deleted through the Backend API loses its account within 30 s'))
      }

      // The same account comes back: fresh, so the delete goes through
      const back = await open(st.id, tripPath)
      ok(await backOnSheet(back.page), t('the same account back: the sheet open again'), back.page.url())
      await confirm(back.page)
      ok(await onSignIn(back.page) && await seen(deletedLine(back.page), 10000), t('the same account back: DELETE ACCOUNT deletes; sign-in says so'), back.page.url())
      const staleLeft = await leftovers(staleId, st.id, [])
      ok(same(staleLeft, {}) && (await deleteThrowaway(st.id)) === 'gone', t('the same account back: nothing of it in the database or Clerk'), staleLeft)
      ok((await everyoneElse()) === before, t('delete: every other account still has the same rows'))
      const errors = pages.flatMap((p) => p.page.errors)
      ok(errors.length === 0, t('delete: no page errors'), errors)
    } finally {
      for (const p of pages) await p.ctx.close().catch(() => {})
      for (const id of [main, halfway, other]) await dropThrowaway(id) // the stale one: with the run's throwaways
    }
  },
}

/** The Svix headers Clerk sends with a webhook event, signed with CLERK_WEBHOOK_SIGNING_SECRET (Standard Webhooks). */
function signedHeaders(body) {
  const id = `msg_${Date.now()}`
  const at = String(Math.floor(Date.now() / 1000))
  const key = Buffer.from(process.env.CLERK_WEBHOOK_SIGNING_SECRET.replace(/^whsec_/, ''), 'base64')
  return { 'svix-id': id, 'svix-timestamp': at, 'svix-signature': `v1,${createHmac('sha256', key).update(`${id}.${at}.${body}`).digest('base64')}` }
}

const browser = await chromium.launch({ headless: !args.includes('--headed') })
await cleanup()
// The delete flow's sign-ins older than 5 minutes (plan Task 2.2): one throwaway per width, signed in before any flow
// runs and kept open, so a whole-suite run never waits for them to age (`--only delete` waits the rest)
const stale = {}
try {
  if (!only || only.includes('delete')) {
    const ids = await createThrowaways(widths.length)
    throwaways.push(...ids)
    for (const [i, width] of widths.entries()) {
      stale[width] = { id: ids[i], ...(await newPage(browser, width)) }
      await resetSettings(await accountOf(ids[i]))
      await signInAs(stale[width].page, base, ids[i])
      stale[width].at = Date.now()
    }
  }
  for (const width of widths) {
    for (const [name, flow] of Object.entries(flows)) {
      if (only && !only.includes(name)) continue
      const t = (step) => `[${width}] ${step}`
      // a flow that crashed mid-session must not leave the next one on the Session screen
      await sql`DELETE FROM workout_sessions WHERE account_id = ${A} AND completed_at IS NULL`
      try {
        await flow(browser, width, t)
      } catch (e) {
        const where = lastPage ? ` | at ${lastPage.url()}: ${await pageText(lastPage)}` : ''
        ok(false, t(`${name} crashed`), e.message.split('\n').slice(0, 4).join(' | ') + where)
      }
    }
  }
} finally {
  await browser.close()
  await cleanup()
  await sql`DELETE FROM accounts WHERE id = ${O}` // the made-up second user: never left on the target database
  for (const id of throwaways) await dropThrowaway(id) // the flows delete them; a flow that stopped early leaves them
}
console.log(`\n${passed} passed, ${failed} failed (${base}, widths ${widths.join(', ')})`)
process.exit(failed ? 1 : 0)
