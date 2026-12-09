// Captures the Livery package's originals: the production app signed in as the test user (never the owner), the six template
// screens at 1440×900 and 375×812, into livery/inputs/. Test data it makes (three routines, one session) is removed again.
//   node livery/capture-originals.mjs [base]
import { createRequire } from 'node:module'
import { join } from 'node:path'
const require = createRequire('C:/Users/Kasutaja/.claude/scripts/package.json')
const { chromium } = require('playwright')
const { signIn } = await import('../scripts/test-user.mjs')
process.loadEnvFile(join(import.meta.dirname, '../.env.local'))

const base = process.argv[2] ?? 'https://gym-app-eight-phi.vercel.app'
const out = join(import.meta.dirname, 'inputs')
const browser = await chromium.launch()
const call = (page, method, path, data) => page.evaluate(async ([m, p, d]) => {
  const r = await fetch(p, { method: m, headers: { 'content-type': 'application/json' }, body: d === undefined ? undefined : JSON.stringify(d) })
  return { status: r.status, body: await r.json().catch(() => undefined) }
}, [method, path, data])
const AUTOMATIC_45 = ['Rowing, Stationary', 'Hack Squat', 'Leg Extensions', 'Barbell Bench Press - Medium Grip', 'Leverage High Row', 'Side Lateral Raise', 'Plank']
const AUTOMATIC_30 = ['Running, Treadmill', 'Goblet Squat', 'Pullups', 'Butterfly']
const MANUAL = ['Rowing, Stationary', 'Barbell Squat', 'Leg Extensions', 'Lying Leg Curls', 'Standing Calf Raises']
const rows = (names, cardio) => names.map((name) => (name === cardio ? { name, minutes: cardio === 'Rowing, Stationary' && names === MANUAL ? 15 : 5 } : { name }))

for (const [width, height] of [[1440, 900], [375, 812]]) {
  const ctx = await browser.newContext(width < 768 ? { viewport: { width, height }, isMobile: true, hasTouch: true, deviceScaleFactor: 2 } : { viewport: { width, height } })
  const page = await ctx.newPage()
  await signIn(page, base)
  const shot = async (name) => { await page.waitForLoadState('networkidle'); await page.evaluate(() => document.fonts.ready); await page.waitForTimeout(400); await page.screenshot({ path: join(out, `${name}-${width}.png`) }) }
  const made = []
  for (const [name, origin, list, cardio] of [['Row and legs', 'manual', MANUAL, 'Rowing, Stationary'], ['Full body · 30 min', 'automatic', AUTOMATIC_30, 'Running, Treadmill'], ['Full body · 45 min', 'automatic', AUTOMATIC_45, 'Rowing, Stationary']]) {
    const r = await call(page, 'POST', '/api/vault', { custom: true, origin, name, exercises: rows(list, cardio) })
    if (r.body?.id) made.push(r.body.id)
  }
  await call(page, 'PUT', '/api/settings', { defaultVaultId: made.at(-1) })

  await page.goto(`${base}/train`); await shot('home')
  await page.goto(`${base}/vault`)
  await page.getByRole('button', { name: /^Full body · 45 min/ }).click()
  await shot('list')
  await page.goto(`${base}/exercises`); await shot('library')
  await page.goto(`${base}/settings`); await shot('settings')
  await page.goto(`${base}/system`); await shot('components')
  await page.goto(`${base}/vault`)
  if (width < 1024) await page.getByRole('button', { name: /^Full body · 45 min/ }).click()
  await page.getByRole('button', { name: 'Start session' }).filter({ visible: true }).click()
  await page.waitForURL(/\/workout/)
  await page.getByRole('checkbox').first().waitFor()
  await page.getByRole('checkbox').nth(0).click()
  await page.getByRole('checkbox').nth(1).click()
  await shot('session')
  await page.getByRole('button', { name: 'End session' }).filter({ visible: true }).click()
  await page.getByRole('dialog').getByRole('button', { name: /^End (session|and discard)$/ }).click()
  await page.waitForURL(/\/train/)
  for (const id of made) await call(page, 'DELETE', '/api/vault', { id })
  await ctx.close()
  console.log(`${width}: six originals captured`)
}
await browser.close()
