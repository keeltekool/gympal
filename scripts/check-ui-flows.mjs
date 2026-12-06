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

async function cleanup() {
  await sql`DELETE FROM workout_sessions WHERE clerk_user_id IN (${uid}, ${OTHER})`
  await sql`DELETE FROM vault_workouts WHERE clerk_user_id = ${uid}`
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

const clockText = (page) => page.getByText(/^\+?\d{1,2}:\d{2}(:\d{2})?$/).first()
const toSeconds = (text) => text.replace('+', '').split(':').map(Number).reduce((s, n) => s * 60 + n, 0)

/** Seconds since Start as the screen shows them (a countdown shows "left"; a count-up is the elapsed time). */
async function shownElapsed(page, plannedMin) {
  const secs = toSeconds(await clockText(page).innerText())
  const countdown = (await page.getByText(/^left$/i).count()) > 0
  return countdown ? plannedMin * 60 - secs : secs
}

async function startSession(page, minutes = 30) {
  await page.goto(`${base}/train`)
  await page.getByRole('button', { name: `${minutes}m`, exact: true }).click()
  await page.getByRole('button', { name: /start workout/i }).click()
  await page.waitForURL(/\/workout/)
  await page.getByRole('button', { name: 'Swap exercise' }).first().waitFor()
}

const exerciseNames = async (page) =>
  (await page.getByRole('img', { name: / - start$/ }).evaluateAll((els) => els.map((e) => e.alt))).map((a) => a.replace(/ - start$/, ''))
const tickButton = (page, i) => page.getByRole('button', { name: 'Swap exercise' }).nth(i).locator('xpath=../../..').locator('button').first()

async function endSession(page) {
  await page.getByRole('button', { name: /end workout/i }).click()
  await page.getByRole('button', { name: 'Done' }).click()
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
    await sql`DELETE FROM workout_sessions WHERE clerk_user_id = ${uid}`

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

    ok(page.errors.length === 0, t('api: no page errors'), page.errors)
    await ctx.close()
    await sql`DELETE FROM workout_sessions WHERE clerk_user_id IN (${uid}, ${OTHER})`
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
    await sql`DELETE FROM workout_sessions WHERE clerk_user_id = ${uid}`
  },

  async workout(browser, width, t) {
    const { ctx, page } = await newPage(browser, width)
    await signIn(page, base)
    await startSession(page, 30)
    ok(await seen(page.getByText('Full Body · 30 min')), t('start: header names the workout'))
    const names = await exerciseNames(page)
    ok(names.length === 5, t('start: 30 min gives 5 exercises'), names)
    await tickButton(page, 0).click()
    ok(await seen(page.getByText('1 of 5 done')), t('tick: 1 of 5 done'))
    await page.getByRole('button', { name: 'Swap exercise' }).nth(1).click()
    await page.waitForFunction((old) => document.querySelectorAll('img[alt$=" - start"]')[1]?.alt !== `${old} - start`, names[1])
    ok((await exerciseNames(page))[1] !== names[1], t('swap: the second exercise changes'))
    await page.screenshot({ path: join(shots, `w${width}-workout.png`) })
    const beforeShuffle = await exerciseNames(page)
    await page.getByRole('button', { name: /shuffle/i }).click()
    await page.waitForFunction((old) => [...document.querySelectorAll('img[alt$=" - start"]')].map((e) => e.alt).join() !== old,
      beforeShuffle.map((n) => `${n} - start`).join())
    ok(await seen(page.getByText('0 of 5 done')), t('shuffle: new exercises, ticks reset'))
    await endSession(page)
    ok(true, t('end: back on Train'))
    ok(page.errors.length === 0, t('workout: no page errors'), page.errors)
    await ctx.close()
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
    ok(await seen(page.getByRole('img', { name: /Plank - start position/ })), t('detail: start photo'))
    await page.getByRole('button', { name: 'Info' }).click()
    ok(await seen(page.getByText('Primary Muscles')), t('detail: muscles on Info'))
    await page.screenshot({ path: join(shots, `w${width}-exercise-detail.png`) })
    await page.getByRole('button', { name: 'Back' }).click()
    ok(await seen(page.getByText('36 exercises in the library')), t('detail: Back returns to Exercises'))
    ok(page.errors.length === 0, t('exercises: no page errors'), page.errors)
    await ctx.close()
  },

  async vault(browser, width, t) {
    const { ctx, page } = await newPage(browser, width)
    await signIn(page, base)
    await startSession(page, 30)
    const names = await exerciseNames(page)
    await page.getByRole('button', { name: /save to vault/i }).click()
    ok(await seen(page.getByRole('button', { name: /saved/i })), t('vault: Save to Vault turns into Saved'))
    await endSession(page)
    await page.goto(`${base}/vault`)
    await page.getByRole('button', { name: /Full Body · 30 min/ }).click()
    ok(await seen(page.getByText(names[0])), t('vault: expanded workout lists its exercises'))
    await page.screenshot({ path: join(shots, `w${width}-vault.png`) })
    await page.getByRole('button', { name: /use this workout/i }).click()
    await page.waitForURL(/\/workout/)
    await page.getByRole('button', { name: 'Swap exercise' }).first().waitFor()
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
    await page.waitForLoadState('networkidle')
    ok(/bg-accent/.test(await page.getByRole('button', { name: '60m', exact: true }).getAttribute('class')), t('settings: Train preselects 60 min'))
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
