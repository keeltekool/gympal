// GymPal 24/7 click-through suite (CLAUDE.md §2). Signs in as the Clerk test user, never the owner, and
// deletes that user's sessions, vault rows and settings at the start and the end of every run.
// Usage: node scripts/check-ui-flows.mjs <base URL> [--only flow,flow] [--width 375]
// Without --width every flow runs at 375 and 1440. Prints FAIL lines and a count; exit 1 on any FAIL.
// Screenshots: %TEMP%/gympal-ui-shots.
import { createRequire } from 'node:module'
import { mkdirSync } from 'node:fs'
import { tmpdir } from 'node:os'
import { join } from 'node:path'
import { neon } from '@neondatabase/serverless'
import { signIn, testUserId } from './test-user.mjs'
import { dayOf, formatDay, formatMonth } from '../src/lib/time.ts'

const { chromium } = createRequire('C:/Users/Kasutaja/.claude/scripts/')('playwright')
process.loadEnvFile(join(import.meta.dirname, '../.env.local'))

const args = process.argv.slice(2)
const flag = (name) => (args.includes(name) ? args[args.indexOf(name) + 1] : null)
const base = (args.find((a) => /^https?:/.test(a)) ?? process.env.BASE ?? 'http://localhost:3000').replace(/\/$/, '')
const only = flag('--only')?.split(',')
const widths = flag('--width') ? [Number(flag('--width'))] : [375, 1440]
const shots = join(tmpdir(), 'gympal-ui-shots')
mkdirSync(shots, { recursive: true })

const sql = neon(process.env.DATABASE_URL)
const uid = await testUserId()
let passed = 0
let failed = 0

function ok(cond, name, detail) {
  if (cond) passed++
  else {
    failed++
    console.log(`FAIL ${name}${detail === undefined ? '' : ` — ${JSON.stringify(detail).slice(0, 300)}`}`)
  }
}

// A made-up second user for ownership checks: rows are inserted straight into the database, never the owner's.
const OTHER = 'user_check_other'

const clearSessions = () => sql`DELETE FROM workout_sessions WHERE clerk_user_id IN (${uid}, ${OTHER})`

async function cleanup() {
  await clearSessions()
  await sql`DELETE FROM vault_workouts WHERE clerk_user_id IN (${uid}, ${OTHER})`
  await sql`DELETE FROM user_settings WHERE clerk_user_id = ${uid}`
}

async function newPage(browser, width) {
  const ctx = await browser.newContext(
    width < 768
      ? { viewport: { width, height: 812 }, isMobile: true, hasTouch: true, deviceScaleFactor: 2 }
      : { viewport: { width, height: 900 } },
  )
  const page = await ctx.newPage()
  page.errors = []
  page.on('pageerror', (e) => page.errors.push(e.message))
  return { ctx, page }
}

/** Waits up to 5 s for the locator to show. */
const seen = (loc, timeout = 5000) => loc.waitFor({ timeout }).then(() => true, () => false)

/** Polls `fn` until it is true or `ms` pass. */
async function until(fn, ms = 8000) {
  for (const end = Date.now() + ms; Date.now() < end; await new Promise((r) => setTimeout(r, 250))) if (await fn()) return true
  return false
}

const clockText = (page) => page.getByText(/^\+?\d{1,2}:\d{2}(:\d{2})?$/).first()
const toSeconds = (text) => text.replace('+', '').split(':').map(Number).reduce((s, n) => s * 60 + n, 0)

/** Seconds since Start as the screen shows them (a countdown shows "left"; a count-up is the elapsed time). */
async function shownElapsed(page, plannedMin) {
  const secs = toSeconds(await clockText(page).innerText())
  const countdown = (await page.getByText(/^left$/i).count()) > 0
  return countdown ? plannedMin * 60 - secs : secs
}

const lengthPicker = (page) => page.getByRole('radiogroup', { name: 'Workout length' })

async function startSession(page, minutes = 30) {
  await page.goto(`${base}/train`)
  await lengthPicker(page).getByText(`${minutes} min`, { exact: true }).click()
  await page.getByRole('button', { name: 'Start session' }).click()
  await page.waitForURL(/\/workout/)
  await page.getByRole('checkbox').first().waitFor()
}


const exerciseNames = (page) => page.getByRole('checkbox').evaluateAll((els) => els.map((e) => e.getAttribute('aria-label')))
const tickButton = (page, i) => page.getByRole('checkbox').nth(i)
const sheet = (page) => page.getByRole('dialog')
/** The running session's rows as the server has them. */
const storedRows = () => sql`SELECT e.exercise_name AS name, e.completed FROM workout_exercises e JOIN workout_sessions s ON s.id = e.session_id
                             WHERE s.clerk_user_id = ${uid} AND s.completed_at IS NULL ORDER BY e.order_index`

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

const SQUATS = ['Barbell Squat', 'Goblet Squat', 'Leg Press']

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
    ok((await call(page, 'POST', '/api/session', { minutes: 50 })).status === 400, t('api: minutes other than 30, 45, 60 → 400'))
    r = await call(page, 'POST', '/api/session', { minutes: 60 })
    const s1 = r.body
    ok(r.status === 200 && s1?.duration === 60 && s1.exercises.length === 7 && s1.exercises.every((x) => x.id && x.sets === 4 && x.reps === 10),
      t('api: start 60 → 7 exercises at 4 × 10 with row ids'), r)
    ok((await call(page, 'POST', '/api/session', { minutes: 30 })).body?.id === s1.id, t('api: a second start returns the running one'))
    ok((await call(page, 'GET', '/api/session')).body?.id === s1.id, t('api: GET returns the running session'))

    const [first] = s1.exercises
    r = await call(page, 'PATCH', `/api/session/${s1.id}/exercise/${first.id}`, { completed: true })
    ok(r.body?.completed === true, t('api: PATCH tick'), r)
    ok((await call(page, 'GET', '/api/session')).body?.exercises[0].completed === true, t('api: the tick reads back'))
    const [{ completed_count }] = await sql`SELECT completed_count FROM workout_sessions WHERE id = ${s1.id}`
    ok(completed_count === 1, t('api: completed_count kept in step'), { completed_count })

    const to = SQUATS.find((n) => !s1.exercises.some((x) => x.exerciseName === n))
    r = await call(page, 'PATCH', `/api/session/${s1.id}/exercise/${first.id}`, { swapTo: to })
    ok(r.body?.exerciseName === to && r.body.sets === 4 && r.body.reps === 10 && r.body.completed === false,
      t('api: swap keeps the session\'s 4 × 10 and unticks (finding C10)'), r)
    ok((await call(page, 'PATCH', `/api/session/${s1.id}/exercise/${first.id}`, { swapTo: 'Plank' })).status === 400, t('api: swap to another movement → 400'))

    r = await call(page, 'POST', `/api/session/${s1.id}/shuffle`)
    ok(r.status === 200 && r.body.length === 7 && r.body.every((x) => !x.completed && x.sets === 4), t('api: shuffle → 7 new unticked rows'), r)
    ok((await call(page, 'GET', '/api/session')).body?.exercises.map((x) => x.id).join() === r.body.map((x) => x.id).join(), t('api: shuffle is stored'))

    r = await call(page, 'POST', `/api/session/${s1.id}/end`)
    const [{ n: left }] = await sql`SELECT (SELECT count(*) FROM workout_sessions WHERE id = ${s1.id}) + (SELECT count(*) FROM workout_exercises WHERE session_id = ${s1.id}) AS n`
    ok(r.body?.saved === false && Number(left) === 0, t('api: End under 5 min → saved false, session and exercises gone'), { r, left })

    const s2 = (await call(page, 'POST', '/api/session', { minutes: 30 })).body
    await sql`UPDATE workout_sessions SET started_at = now() - interval '6 minutes' WHERE id = ${s2.id}`
    r = await call(page, 'POST', `/api/session/${s2.id}/end`)
    ok(r.body?.saved === true && r.body.seconds >= 360 && r.body.seconds < 400, t('api: End after 6 min → saved with its real seconds'), r)
    ok((await call(page, 'POST', `/api/session/${s2.id}/end`)).body?.seconds === r.body?.seconds, t('api: a repeated End returns the same result'))

    const [stale] = await sql`INSERT INTO workout_sessions (clerk_user_id, duration, exercise_count, started_at)
                              VALUES (${uid}, 30, 0, now() - interval '4 hours') RETURNING id`
    ok((await call(page, 'GET', '/api/session')).body === null, t('api: a session open 4 h is not running any more'))
    const [closed] = await sql`SELECT actual_duration, completed_at - started_at = interval '30 minutes' AS at_plan FROM workout_sessions WHERE id = ${stale.id}`
    ok(closed.actual_duration === 1800 && closed.at_plan, t('api: 3-hour rule closed it at its planned 30 min'), closed)

    const [other] = await sql`INSERT INTO workout_sessions (clerk_user_id, duration, exercise_count) VALUES (${OTHER}, 30, 1) RETURNING id`
    const [otherEx] = await sql`INSERT INTO workout_exercises (session_id, exercise_name, movement_pattern, tier, sets, reps, order_index)
                                VALUES (${other.id}, 'Plank', 'core', 'B', 3, 12, 0) RETURNING id`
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
    // never trusted: a non-list is a 404, not a server error, and pattern, tier, sets and reps come from the catalog
    await clearSessions()
    const [otherVault] = await sql`INSERT INTO vault_workouts (clerk_user_id, name, duration, exercises) VALUES (${OTHER}, 'Other', 30, '[]') RETURNING id`
    await call(page, 'DELETE', '/api/vault', { id: otherVault.id })
    const [{ n: kept }] = await sql`SELECT count(*)::int AS n FROM vault_workouts WHERE id = ${otherVault.id}`
    ok(kept === 1, t('api: deleting another user\'s vault workout changes nothing'), { kept })
    const [broken] = await sql`INSERT INTO vault_workouts (clerk_user_id, name, duration, exercises) VALUES (${uid}, 'Broken', 30, '{"not":"a list"}') RETURNING id`
    r = await call(page, 'POST', '/api/session', { vaultId: broken.id })
    ok(r.status === 404, t('api: a vault workout with no usable exercises → 404, not a server error'), r.status)
    const [crafted] = await sql`INSERT INTO vault_workouts (clerk_user_id, name, duration, exercises)
                                VALUES (${uid}, 'Crafted', 30, '[{"name":"Plank","movementPattern":"squat","tier":"Z","sets":999,"reps":-1}, null]') RETURNING id`
    r = await call(page, 'POST', '/api/session', { vaultId: crafted.id })
    const plank = r.body?.exercises?.[0]
    ok(r.body?.exercises?.length === 1 && plank.movementPattern === 'core' && plank.tier === 'B' && plank.sets === 3 && plank.reps === 12,
      t('api: a vault start takes pattern and tier from the catalog and sane sets × reps'), r)
    await clearSessions()

    // Two starts at once (a double tap, two devices): one session, both get it
    const [a, b] = await Promise.all([call(page, 'POST', '/api/session', { minutes: 30 }), call(page, 'POST', '/api/session', { minutes: 45 })])
    const [{ n: runningNow }] = await sql`SELECT count(*)::int AS n FROM workout_sessions WHERE clerk_user_id = ${uid} AND completed_at IS NULL`
    ok(a.status === 200 && b.status === 200 && a.body?.id === b.body?.id && runningNow === 1, t('api: two starts at once → one running session'), { a: a.status, b: b.status, runningNow })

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
    ok(elapsed >= 120 && elapsed < 140, t('(a) clock shows the real time after the screen wakes'), { elapsed })

    // (b) A tick is stored on the server.
    await tickButton(page, 0).click()
    await page.waitForTimeout(2000)
    const [{ n }] = await sql`SELECT count(*)::int AS n FROM workout_exercises e JOIN workout_sessions s ON s.id = e.session_id
                              WHERE s.clerk_user_id = ${uid} AND s.completed_at IS NULL AND e.completed`
    ok(n === 1, t('(b) the tick is stored on the server'), { storedTicks: n })

    // (c) iOS closes the app: a new page in the same browser returns to the running session.
    const reopened = await ctx.newPage()
    await page.close()
    await reopened.goto(`${base}/`)
    await reopened.waitForLoadState('networkidle')
    ok(/\/workout/.test(reopened.url()), t('(c) reopening the app returns to the running session'), reopened.url())
    await reopened.screenshot({ path: join(shots, `w${width}-regression-reopened.png`) })
    await ctx.close()
    await clearSessions()
  },

  /** Train (spec 4.2, flows 5, 9; plan Task 1.8; review focus 2: two devices). */
  async train(browser, width, t) {
    const { ctx, page } = await newPage(browser, width)
    await signIn(page, base)
    await clearSessions()
    await page.goto(`${base}/train`)
    const month = formatMonth(dayOf(Date.now()).slice(0, 7))
    ok(await seen(page.getByText(`${month}: 0 visits`)), t(`train: no sessions → "${month}: 0 visits"`))
    ok((await page.getByText('Last session').count()) === 0, t('train: no sessions → no last-session row'))
    await page.screenshot({ path: join(shots, `w${width}-train-empty.png`) })

    // Two counted sessions (5 min or more) and one too short: the month line counts days, not sessions.
    // Plus the Tallinn month edge (review focus 1): 00:30 on the 1st counts in this month (22:30 UTC the day before),
    // 23:30 on the last day of last month does not.
    const seeded = await sql`INSERT INTO workout_sessions (clerk_user_id, duration, exercise_count, started_at, completed_at, actual_duration) VALUES
      (${uid}, 30, 5, now() - interval '50 minutes', now() - interval '40 minutes', 600),
      (${uid}, 45, 6, now() - interval '30 minutes', now() - interval '10 minutes', 1200),
      (${uid}, 30, 5, now() - interval '9 minutes', now() - interval '7 minutes', 100) RETURNING started_at`
    const edge = await sql`WITH m AS (SELECT date_trunc('month', now() AT TIME ZONE 'Europe/Tallinn') AT TIME ZONE 'Europe/Tallinn' AS first)
      INSERT INTO workout_sessions (clerk_user_id, duration, exercise_count, started_at, completed_at, actual_duration)
      SELECT ${uid}, 30, 5, at, at + interval '10 minutes', 600 FROM m, LATERAL (VALUES (first + interval '30 minutes'), (first - interval '30 minutes')) v(at)
      RETURNING started_at`
    const thisMonth = dayOf(Date.now()).slice(0, 7)
    const counted = [seeded[0], seeded[1], ...edge].map((r) => dayOf(r.started_at))
    ok(counted[2].endsWith('-01') && counted[2].startsWith(thisMonth) && !counted[3].startsWith(thisMonth), t('train: edge sessions sit either side of the Tallinn month start'), counted)
    const visits = new Set(counted.filter((d) => d.startsWith(thisMonth))).size
    await page.reload()
    ok(await seen(page.getByText(`${month}: ${visits} ${visits === 1 ? 'visit' : 'visits'}`)), t('train: the month line counts visit days'), { visits })
    ok(await seen(page.getByText(`${formatDay(dayOf(seeded[1].started_at))} · 20 min · 6 exercises`)), t('train: last session row (the short one does not count)'))
    await sql`INSERT INTO workout_sessions (clerk_user_id, duration, exercise_count, started_at, completed_at, actual_duration, source)
              VALUES (${uid}, 45, 0, now() - interval '3 minutes', now() + interval '42 minutes', 2700, 'manual')`
    await page.reload()
    ok(await seen(page.getByText(/· 45 min · added by hand$/)), t('train: a hand-added visit reads "added by hand"'))
    await page.screenshot({ path: join(shots, `w${width}-train.png`) })

    await ctx.setOffline(true)
    await page.getByRole('button', { name: 'Start session' }).click()
    ok(await seen(page.getByText('Couldn\'t start. Check your connection.')), t('train: START offline → the connection error'))
    await ctx.setOffline(false)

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
    ok(page.errors.length === 0, t('train: no page errors'), page.errors)
    await ctx.close()
    await clearSessions()
  },

  /** The Session screen (spec 4.3, 4.4, flows 1-5 and 12; plan Task 1.7). */
  async session(browser, width, t) {
    const { ctx, page } = await newPage(browser, width)
    await signIn(page, base)
    await startSession(page, 30)
    ok(await seen(page.getByRole('heading', { name: 'Full body · 30 min' })), t('session: header names the workout'))
    const shown = await clockText(page).innerText()
    ok(/^(30:00|29:5\d)$/.test(shown) && await seen(page.getByText('left', { exact: true })), t('session: clock counts down from 30:00'), shown)
    const names = await exerciseNames(page)
    ok(names.length === 5, t('session: 30 min gives 5 exercises'), names)
    await page.screenshot({ path: join(shots, `w${width}-session.png`) })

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
    await page.getByRole('button', { name: 'End session' }).click()
    await sheet(page).getByRole('button', { name: 'End and discard' }).click()
    ok(await seen(page.getByText('Couldn\'t end the session. Check your connection.')), t('offline: End shows the connection error'))
    ok(await sheet(page).isVisible(), t('offline: the End sheet stays open'))
    await ctx.setOffline(false)
    ok(await until(async () => (await storedRows())[2]?.completed === true), t('offline: the tick reaches the server once online'))
    await sheet(page).getByRole('button', { name: 'Keep going' }).click()
    ok(await until(async () => !(await sheet(page).isVisible())), t('End sheet: Keep going closes it, nothing changes'))
    ok((await storedRows()).length === 5, t('End sheet: the session still runs'))

    // Six minutes in: every tick → "Workout complete" opens by itself; END SESSION saves the real time
    await sql`UPDATE workout_sessions SET started_at = started_at - interval '6 minutes' WHERE clerk_user_id = ${uid} AND completed_at IS NULL`
    await page.reload()
    await tickButton(page, 0).waitFor()
    for (let i = 0; i < 5; i++) if ((await tickButton(page, i).getAttribute('aria-checked')) !== 'true') await tickButton(page, i).click()
    ok(await seen(sheet(page).getByRole('heading', { name: 'Workout complete' })), t('End sheet: all ticked → "Workout complete" opens'))
    ok(await seen(sheet(page).getByText(/^6 min$/)) && await seen(sheet(page).getByText('5 of 5 done')), t('End sheet: 6 min, 5 of 5 done'))
    await page.screenshot({ path: join(shots, `w${width}-end-sheet.png`) })
    await sheet(page).getByRole('button', { name: 'End session' }).click()
    await page.waitForURL(/\/train/)
    const [kept] = await sql`SELECT actual_duration, completed_count FROM workout_sessions WHERE clerk_user_id = ${uid} ORDER BY started_at DESC LIMIT 1`
    ok(kept?.actual_duration >= 360 && kept.actual_duration < 420 && kept.completed_count === 5, t('END SESSION: saved with its minutes and 5 ticks'), kept)

    // Accidental start (flow 2): under 5 minutes → END AND DISCARD leaves nothing
    await startSession(page, 30)
    await page.getByRole('button', { name: 'End session' }).click()
    ok(await seen(sheet(page).getByText('Under 5 minutes, so it won\'t be saved.')), t('End sheet: under 5 min says it won\'t be saved'))
    await sheet(page).getByRole('button', { name: 'End and discard' }).click()
    await page.waitForURL(/\/train/)
    const [{ n }] = await sql`SELECT count(*)::int AS n FROM workout_sessions WHERE clerk_user_id = ${uid}`
    ok(n === 1, t('END AND DISCARD: the session is gone'), { sessions: n })

    // Time over (flow 4): 31 minutes into a 30-minute pick the clock reads +01:0x in red, "over"
    await startSession(page, 30)
    await sql`UPDATE workout_sessions SET started_at = now() - interval '31 minutes' WHERE clerk_user_id = ${uid} AND completed_at IS NULL`
    await page.reload()
    await tickButton(page, 0).waitFor()
    const overText = await clockText(page).innerText()
    // +00:59 is fine: the PC's clock can trail the database's by a fraction of a second
    ok(/^\+0(0:59|1:0\d)$/.test(overText) && await seen(page.getByText('over', { exact: true })), t('time over: about +01:00, "over"'), overText)
    await page.screenshot({ path: join(shots, `w${width}-time-over.png`) })

    // Back into a session that ended meanwhile (review focus 3): Train, not the old running state
    await page.goto(`${base}/exercises`)
    const [running] = await sql`SELECT id FROM workout_sessions WHERE clerk_user_id = ${uid} AND completed_at IS NULL`
    await call(page, 'POST', `/api/session/${running.id}/end`)
    await page.goBack()
    ok(await until(() => /\/train/.test(page.url())), t('back to an ended session lands on Train'), page.url())

    // iOS back/forward cache (review focus 3): Playwright's Chromium runs without it, so restore it by hand: the
    // page is shown again without loading, with `pageshow` persisted, and must notice the session ended elsewhere
    await startSession(page, 30)
    const [again] = await sql`SELECT id FROM workout_sessions WHERE clerk_user_id = ${uid} AND completed_at IS NULL`
    await call(page, 'POST', `/api/session/${again.id}/end`)
    await page.evaluate(() => window.dispatchEvent(new PageTransitionEvent('pageshow', { persisted: true })))
    ok(await until(() => /\/train/.test(page.url())), t('a page restored from the back/forward cache leaves an ended session for Train'), page.url())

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

    ok(page.errors.length === 0, t('resilience: no page errors'), page.errors)
    await ctx.close()
    await clearSessions()
  },

  async calendar(browser, width, t) {
    const { ctx, page } = await newPage(browser, width)
    await signIn(page, base)
    await page.goto(`${base}/calendar`)
    const now = new Date()
    const month = (d) => d.toLocaleString('en-US', { month: 'long', year: 'numeric', timeZone: 'Europe/Tallinn' })
    ok(await seen(page.getByRole('heading', { name: month(now) })), t('calendar: opens on this month'))
    await page.locator('h1').locator('xpath=..').getByRole('button').first().click()
    const prev = new Date(now.getFullYear(), now.getMonth() - 1, 15)
    ok(await seen(page.getByRole('heading', { name: month(prev) })), t('calendar: arrow goes to last month'))
    await page.screenshot({ path: join(shots, `w${width}-calendar.png`) })
    ok(page.errors.length === 0, t('calendar: no page errors'), page.errors)
    await ctx.close()
  },

  async exercises(browser, width, t) {
    const { ctx, page } = await newPage(browser, width)
    await signIn(page, base)
    await page.goto(`${base}/exercises`)
    ok(await seen(page.getByText('36 exercises in the library')), t('exercises: count line'))
    for (const [tab, has] of [['Upper Body', 'Bent Over Barbell Row'], ['Lower Body', 'Barbell Squat'], ['Core', 'Plank']]) {
      await page.getByRole('button', { name: new RegExp(`^${tab}`) }).click()
      ok(await seen(page.getByRole('button', { name: new RegExp(`^${has}`) }).first()), t(`exercises: ${tab} lists ${has}`))
    }
    await page.getByRole('button', { name: 'Plank' }).first().click()
    ok(await seen(page.getByRole('heading', { name: 'Plank' })), t('detail: opens with the name'))
    ok(await seen(page.getByRole('img', { name: 'Plank, start position' })) && await seen(page.getByRole('img', { name: 'Plank, end position' })), t('detail: both photos'))
    await page.getByRole('radiogroup', { name: 'Show' }).getByText('Info', { exact: true }).click()
    ok(await seen(page.getByText('Primary muscles')) && await seen(page.getByText('Effort guidance')), t('detail: muscles and effort guidance on Info'))
    await page.screenshot({ path: join(shots, `w${width}-exercise-detail.png`) })
    await page.getByRole('button', { name: 'Back' }).click()
    ok(await seen(page.getByText('36 exercises in the library')), t('detail: Back returns to Exercises'))
    ok(page.errors.length === 0, t('exercises: no page errors'), page.errors)
    await ctx.close()
  },

  async vault(browser, width, t) {
    await sql`DELETE FROM vault_workouts WHERE clerk_user_id = ${uid}` // rows saved by earlier flows
    const { ctx, page } = await newPage(browser, width)
    await signIn(page, base)
    await startSession(page, 30)
    const names = await exerciseNames(page)
    await page.getByRole('button', { name: 'Save to Vault' }).click()
    ok(await seen(page.getByRole('button', { name: 'Saved' })), t('vault: Save to Vault turns into Saved'))
    await endSession(page)
    await page.goto(`${base}/vault`)
    await page.getByRole('button', { name: /Full body · 30 min/i }).click()
    ok(await seen(page.getByText(names[0])), t('vault: expanded workout lists its exercises'))
    await page.screenshot({ path: join(shots, `w${width}-vault.png`) })
    await page.getByRole('button', { name: /use this workout/i }).click()
    await page.waitForURL(/\/workout/)
    await page.getByRole('checkbox').first().waitFor()
    ok(JSON.stringify(await exerciseNames(page)) === JSON.stringify(names), t('vault: Use starts a session with the saved exercises'))
    await endSession(page)
    await page.goto(`${base}/vault`)
    await page.getByRole('button', { name: 'Delete' }).click()
    await page.getByText(/no saved workouts/i).waitFor()
    const [{ n }] = await sql`SELECT count(*)::int AS n FROM vault_workouts WHERE clerk_user_id = ${uid}`
    ok(n === 0, t('vault: Delete removes the row'), { rows: n })
    ok(page.errors.length === 0, t('vault: no page errors'), page.errors)
    await ctx.close()
  },

  async settings(browser, width, t) {
    const { ctx, page } = await newPage(browser, width)
    await signIn(page, base)
    await page.goto(`${base}/settings`)
    await page.getByRole('button', { name: '60m', exact: true }).click()
    ok(await seen(page.getByText(/^saved/i)), t('settings: Saved shows'))
    await page.waitForTimeout(500)
    await page.reload()
    await page.waitForLoadState('networkidle')
    ok(/bg-accent/.test(await page.getByRole('button', { name: '60m', exact: true }).getAttribute('class')), t('settings: 60 min survives a reload'))
    await page.goto(`${base}/train`)
    ok(await lengthPicker(page).getByRole('radio', { name: '60 min' }).isChecked(), t('settings: Train preselects 60 min'))
    await page.screenshot({ path: join(shots, `w${width}-settings.png`) })
    ok(page.errors.length === 0, t('settings: no page errors'), page.errors)
    await ctx.close()
  },
}

const browser = await chromium.launch()
await cleanup()
try {
  for (const width of widths) {
    for (const [name, flow] of Object.entries(flows)) {
      if (only && !only.includes(name)) continue
      const t = (step) => `[${width}] ${step}`
      // a flow that crashed mid-session must not leave the next one on the Session screen
      await sql`DELETE FROM workout_sessions WHERE clerk_user_id = ${uid} AND completed_at IS NULL`
      try {
        await flow(browser, width, t)
      } catch (e) {
        ok(false, t(`${name} crashed`), e.message.split('\n').slice(0, 4).join(' | '))
      }
    }
  }
} finally {
  await browser.close()
  await cleanup()
}
console.log(`\n${passed} passed, ${failed} failed (${base}, widths ${widths.join(', ')})`)
process.exit(failed ? 1 : 0)
