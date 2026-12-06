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
import { addDays, addMonths, dayOf, formatDate, formatDay, formatDuration, formatMonth, today as todayIn } from '../src/lib/time.ts'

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

/** A closed 47 min workout at 10:00 Tallinn on `day`: Barbell Squat done, Plank not. Returns the session row. */
async function seedWorkoutDay(day) {
  const at = `${day} 10:00`
  const [real] = await sql`INSERT INTO workout_sessions (clerk_user_id, duration, exercise_count, completed_count, started_at, completed_at, actual_duration)
    VALUES (${uid}, 45, 2, 1, ${at}::timestamp AT TIME ZONE 'Europe/Tallinn', (${at}::timestamp AT TIME ZONE 'Europe/Tallinn') + interval '47 minutes', 2820) RETURNING id`
  await sql`INSERT INTO workout_exercises (session_id, exercise_name, movement_pattern, tier, sets, reps, order_index, completed)
    VALUES (${real.id}, 'Barbell Squat', 'squat', 'A', 3, 12, 0, true), (${real.id}, 'Plank', 'core', 'B', 3, 12, 1, false)`
  return real
}

/** Review focus 1: closed sessions at 00:30 on the 1st of this Tallinn month and at 23:30 the day before. Their days. */
async function seedMonthEdge() {
  const rows = await sql`WITH m AS (SELECT date_trunc('month', now() AT TIME ZONE 'Europe/Tallinn') AT TIME ZONE 'Europe/Tallinn' AS first)
    INSERT INTO workout_sessions (clerk_user_id, duration, exercise_count, started_at, completed_at, actual_duration)
    SELECT ${uid}, 30, 5, at, at + interval '10 minutes', 600 FROM m, LATERAL (VALUES (first + interval '30 minutes'), (first - interval '30 minutes')) v(at)
    RETURNING started_at`
  return rows.map((r) => dayOf(r.started_at))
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
      to_char(started_at AT TIME ZONE 'Europe/Tallinn', 'YYYY-MM-DD HH24:MI') AS at FROM workout_sessions WHERE clerk_user_id = ${uid}`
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
    const [{ n: added }] = await sql`SELECT count(*)::int AS n FROM workout_sessions WHERE clerk_user_id = ${uid}`
    const statuses = twice.map((x) => x.status).sort().join()
    ok(added === 1 && statuses === '200,409', t('visits: two adds at once → one visit'), { added, statuses })
    await clearSessions()

    // A day holding a real workout (47 min, 1 of 2 done) and another user's session that day
    const real = await seedWorkoutDay(day)
    const at = `${day} 10:00`
    const [others] = await sql`INSERT INTO workout_sessions (clerk_user_id, duration, exercise_count, started_at, completed_at, actual_duration)
      VALUES (${OTHER}, 30, 0, ${at}::timestamp AT TIME ZONE 'Europe/Tallinn', (${at}::timestamp AT TIME ZONE 'Europe/Tallinn') + interval '30 minutes', 1800) RETURNING id`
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
    const [stale4] = await sql`INSERT INTO workout_sessions (clerk_user_id, duration, exercise_count, started_at) VALUES (${uid}, 30, 0, now() - interval '4 hours') RETURNING started_at`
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
    const month = formatMonth(todayIn().slice(0, 7))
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
    const thisMonth = todayIn().slice(0, 7)
    const counted = [...[seeded[0], seeded[1]].map((r) => dayOf(r.started_at)), ...(await seedMonthEdge())]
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

    // The last-session row opens its day's sheet in Progress (spec 4.2)
    await page.getByText('Last session').click()
    await page.waitForURL(/\/progress\?day=/)
    ok(await seen(sheet(page).getByRole('heading', { name: formatDay(todayIn(), true) })) && await seen(sheet(page).getByText('Added by hand')),
      t('train: the last-session row opens its day in Progress'), page.url())
    // Gate 2 review I4: remove that visit, then Back: Train must not show the old month line
    await sheet(page).getByRole('button', { name: 'Remove visit' }).click()
    await sheet(page).getByRole('button', { name: 'Remove', exact: true }).click()
    await until(async () => !(await sheet(page).isVisible()))
    const left = (await call(page, 'GET', `/api/visits?month=${thisMonth}`)).body?.visits
    await page.goBack()
    ok(await seen(page.getByText(`${month}: ${left} ${left === 1 ? 'visit' : 'visits'}`)), t('Back to Train after REMOVE shows the new month line (review I4)'), { left })
    await page.goto(`${base}/train`)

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

  /** Progress, Month and the Day sheet (spec 4.5, 4.6, flows 7, 8; plan Task 2.2). */
  async progress(browser, width, t) {
    await clearSessions()
    await sql`DELETE FROM user_settings WHERE clerk_user_id = ${uid}`
    const { ctx, page } = await newPage(browser, width)
    await signIn(page, base)
    const today = todayIn()
    const thisMonth = today.slice(0, 7)
    const lastMonth = addMonths(thisMonth, -1)
    const day = today.endsWith('-01') ? today : addDays(today, -1) // a past day of this month (today on the 1st)
    const dayButton = (d, visit = false) => page.getByRole('button', { name: `${formatDay(d, true)}${visit ? ', visit' : ''}`, exact: true })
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
    await ctx.setOffline(false)
    await sheet(page).getByRole('button', { name: 'Add visit' }).click()
    ok(await until(async () => !(await sheet(page).isVisible())), t('ADD VISIT: the sheet closes'))
    ok(await seen(dayButton(day, true)) && await seen(visitsLine(1)), t('ADD VISIT: the day is crossed out and Visits: 1'))
    const [added] = await sql`SELECT source, actual_duration FROM workout_sessions WHERE clerk_user_id = ${uid}`
    ok(added?.source === 'manual' && added.actual_duration === 2700, t('ADD VISIT: stored as a 45 min visit added by hand'), added)
    await page.reload()
    ok(await seen(dayButton(day, true)), t('ADD VISIT: the X survives a reload'))
    await page.screenshot({ path: join(shots, `w${width}-progress-month.png`) })
    await dayButton(day, true).click()
    ok(await seen(sheet(page).getByText(/^45 min$/)) && await seen(sheet(page).getByText('Added by hand')), t('day sheet: a hand-added visit reads 45 min, added by hand'))
    await sheet(page).getByRole('button', { name: 'Remove visit' }).click()
    ok(await seen(sheet(page).getByText('Remove this visit? Its 45 min are deleted.')), t('REMOVE VISIT: the sheet asks to confirm'))
    await sheet(page).getByRole('button', { name: 'Remove', exact: true }).click()
    ok(await until(async () => !(await sheet(page).isVisible())) && await seen(visitsLine(0)) && await seen(dayButton(day)), t('REMOVE: the sheet closes, the X goes, Visits: 0'))
    const [{ n: left }] = await sql`SELECT count(*)::int AS n FROM workout_sessions WHERE clerk_user_id = ${uid}`
    ok(left === 0, t('REMOVE: the session is deleted'), { left })

    // A real workout that day (47 min, 1 of 2 done) and a visit last month, so there is a month to go back to
    await seedWorkoutDay(day)
    const mid = `${lastMonth}-15 12:00`
    await sql`INSERT INTO workout_sessions (clerk_user_id, duration, exercise_count, started_at, completed_at, actual_duration, source)
      VALUES (${uid}, 45, 0, ${mid}::timestamp AT TIME ZONE 'Europe/Tallinn', (${mid}::timestamp AT TIME ZONE 'Europe/Tallinn') + interval '45 minutes', 2700, 'manual')`
    await page.reload()
    await dayButton(day, true).click()
    const s = sheet(page)
    ok(await seen(s.getByText(/^47 min$/)) && await seen(s.getByText('Full body · 45 min')) && await seen(s.getByText('1 of 2 done'))
      && await seen(s.getByText('Barbell Squat, done')) && await seen(s.getByText('Plank, not done')), t('day sheet: a workout day shows 47 min and its exercises done or not'))
    await page.screenshot({ path: join(shots, `w${width}-day-sheet.png`) })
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
    await ctx.setOffline(false)

    // Two sessions on one day add up (spec tenet 3): each with its own minutes, the confirm names both
    const at2 = `${day} 15:00`
    const [second] = await sql`INSERT INTO workout_sessions (clerk_user_id, duration, exercise_count, completed_count, started_at, completed_at, actual_duration, title)
      VALUES (${uid}, 30, 1, 1, ${at2}::timestamp AT TIME ZONE 'Europe/Tallinn', (${at2}::timestamp AT TIME ZONE 'Europe/Tallinn') + interval '30 minutes', 1800, 'Leg day') RETURNING id`
    await sql`INSERT INTO workout_exercises (session_id, exercise_name, movement_pattern, tier, sets, reps, order_index, completed)
      VALUES (${second.id}, 'Goblet Squat', 'squat', 'B', 3, 12, 0, true)`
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
    await ctx.setOffline(false)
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
    await sql`DELETE FROM user_settings WHERE clerk_user_id = ${uid}`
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
    /** A tile's text, label to caption: "Visits 2 in this membership". */
    const tile = async (label) => (await region.getByText(label, { exact: true }).locator('xpath=..').innerText()).replace(/\s+/g, ' ').trim()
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
    await sql`INSERT INTO user_settings (clerk_user_id, membership_start, membership_months, membership_price_cents) VALUES (${uid}, ${start}, 6, 12000)`
    const a = addDays(today, -2)
    const before = addDays(start, -1)
    await sql`INSERT INTO workout_sessions (clerk_user_id, duration, exercise_count, started_at, completed_at, actual_duration) VALUES
      (${uid}, 45, 0, ${`${a} 10:00`}::timestamp AT TIME ZONE 'Europe/Tallinn', (${`${a} 10:00`}::timestamp AT TIME ZONE 'Europe/Tallinn') + interval '47 minutes', 2820),
      (${uid}, 30, 0, ${`${a} 18:00`}::timestamp AT TIME ZONE 'Europe/Tallinn', (${`${a} 18:00`}::timestamp AT TIME ZONE 'Europe/Tallinn') + interval '20 minutes', 1200),
      (${uid}, 60, 0, ${`${before} 10:00`}::timestamp AT TIME ZONE 'Europe/Tallinn', (${`${before} 10:00`}::timestamp AT TIME ZONE 'Europe/Tallinn') + interval '60 minutes', 3600)`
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
    await until(async () => !(await sheet(page).isVisible()))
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
    await page.screenshot({ path: join(shots, `w${width}-summary.png`), fullPage: true })

    await sql`UPDATE user_settings SET membership_price_cents = NULL WHERE clerk_user_id = ${uid}`
    await open()
    ok((await region.getByText('Cost per visit').count()) === 0, t('summary: no price → no cost per visit'))

    const later = addDays(today, 10)
    await sql`UPDATE user_settings SET membership_start = ${later}, membership_price_cents = 12000 WHERE clerk_user_id = ${uid}`
    await open()
    got = await tiles(['Visits', 'Cost per visit', 'Last visit'])
    ok(await seen(region.getByText(`Starts ${formatDate(later)}`)) && JSON.stringify(got) === JSON.stringify({
      Visits: 'Visits 0 in this membership', 'Cost per visit': 'Cost per visit No visits yet', 'Last visit': 'Last visit No visits yet' }),
    t('summary: not started → "Starts …", nothing counted yet'), got)

    const old = addDays(today, -200)
    const [{ ended }] = await sql`SELECT to_char((${old}::date + interval '6 months')::date - 1, 'YYYY-MM-DD') AS ended`
    await sql`UPDATE user_settings SET membership_start = ${old} WHERE clerk_user_id = ${uid}`
    await open()
    ok(await seen(region.getByText(`Ended ${formatDate(ended)}`)) && await seen(region.getByRole('button', { name: 'Add membership' })), t('summary: ended → "Ended …" and ADD MEMBERSHIP'))
    await region.getByRole('button', { name: 'Add membership' }).click()
    await page.waitForURL(/\/settings\?open=membership/)
    // Red on production 6 Dec with a bare ?membership: Vercel never passed it to searchParams on a client navigation
    ok(await seen(sheet(page).getByRole('heading', { name: 'Membership' })), t('ADD MEMBERSHIP opens the membership sheet in Settings'))
    // Gate 2 review I4 (flow 10): SAVE, then Back: the Summary must show the new membership, not the cached old one
    await sheet(page).getByLabel('Start date').fill(start)
    await sheet(page).getByRole('button', { name: 'Save' }).click()
    await until(async () => !(await sheet(page).isVisible()))
    await page.goBack()
    await tab('Summary')
    ok(await seen(region.getByText(`Day 9 of ${total}`)), t('Back to Progress after a membership SAVE shows it (review I4)'))
    ok(page.errors.length === 0, t('summary: no page errors'), page.errors)
    await ctx.close()
    await clearSessions()
    await sql`DELETE FROM user_settings WHERE clerk_user_id = ${uid}`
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

  /** Settings (spec 4.10, flow 10; plan Task 2.3): default length, the membership box, the account. */
  async settings(browser, width, t) {
    await sql`DELETE FROM user_settings WHERE clerk_user_id = ${uid}`
    const { ctx, page } = await newPage(browser, width)
    await signIn(page, base)
    await page.goto(`${base}/settings`)
    const picker = page.getByRole('radiogroup', { name: 'Default length' })
    ok(await picker.getByRole('radio', { name: '45 min' }).isChecked(), t('settings: a new account starts at 45 min'))
    await picker.getByText('60 min', { exact: true }).click()
    ok(await seen(page.getByRole('status').filter({ hasText: 'Saved' })), t('settings: Saved shows'))
    await page.reload()
    ok(await picker.getByRole('radio', { name: '60 min' }).isChecked(), t('settings: 60 min survives a reload (the first save creates the row)'))
    await page.goto(`${base}/train`)
    ok(await lengthPicker(page).getByRole('radio', { name: '60 min' }).isChecked(), t('settings: Train preselects 60 min'))
    await page.goto(`${base}/settings`)
    await ctx.setOffline(true)
    await picker.getByText('30 min', { exact: true }).click()
    ok(await seen(page.getByText('Couldn\'t save. Check your connection.')) && await picker.getByRole('radio', { name: '60 min' }).isChecked(), t('offline: a length that cannot save goes back to 60 min and says so'))
    await ctx.setOffline(false)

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
    await page.screenshot({ path: join(shots, `w${width}-membership-sheet.png`) })
    await ctx.setOffline(true)
    await s.getByRole('button', { name: 'Save' }).click()
    ok(await seen(s.getByText('Couldn\'t save. Check your connection.')) && await s.isVisible(), t('offline: SAVE says it could not save and keeps the sheet'))
    await ctx.setOffline(false)
    await s.getByRole('button', { name: 'Save' }).click()
    ok(await until(async () => !(await s.isVisible())), t('SAVE closes the sheet'))
    const tileReads = async () => await seen(page.getByText('29 Nov 2026 · 6 months · €120.00')) && await seen(page.getByText('Ends 28 May 2027'))
    ok(await tileReads(), t('settings: the tile reads 29 Nov 2026 · 6 months · €120.00, Ends 28 May 2027'))
    await page.reload()
    ok(await tileReads(), t('settings: the membership survives a reload'))
    const [row] = await sql`SELECT to_char(membership_start, 'YYYY-MM-DD') AS start, membership_months AS months, membership_price_cents AS price,
      default_duration AS minutes FROM user_settings WHERE clerk_user_id = ${uid}`
    ok(row?.start === '2026-11-29' && row.months === 6 && row.price === 12000 && row.minutes === 60, t('settings: stored as typed, the default length kept'), row)

    await page.getByRole('button', { name: 'Edit' }).click()
    ok((await s.getByLabel('Start date').inputValue()) === '2026-11-29' && (await s.getByLabel('Price (€)').inputValue()) === '120.00', t('EDIT: the sheet opens with the saved values'))
    await s.getByLabel('Price (€)').fill('')
    await s.getByRole('button', { name: 'Cancel' }).click()
    ok(await until(async () => !(await s.isVisible())) && await tileReads(), t('Cancel: nothing changes'))

    const bad = await Promise.all([
      call(page, 'PUT', '/api/settings', { defaultDuration: 50 }),
      call(page, 'PUT', '/api/settings', { membershipStart: '2026-02-30', membershipMonths: 6 }),
      call(page, 'PUT', '/api/settings', { membershipStart: '2026-11-29', membershipMonths: 25 }),
      call(page, 'PUT', '/api/settings', { membershipStart: '2026-11-29', membershipMonths: 6, membershipPriceCents: -1 }),
    ])
    bad.push(await call(page, 'PUT', '/api/settings', { defaultDuration: 30, membershipStart: '2026-11-29', membershipMonths: 6 }))
    ok(bad.every((r) => r.status === 400), t('api: bad settings → 400 (a length and a membership at once too)'), bad.map((r) => r.status))
    await page.screenshot({ path: join(shots, `w${width}-settings.png`) })

    await page.getByRole('button', { name: 'Sign out' }).click()
    ok(await until(() => /\/sign-in/.test(page.url())), t('SIGN OUT → the sign-in page'), page.url())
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
