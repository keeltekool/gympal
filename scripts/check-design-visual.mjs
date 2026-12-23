// The design system's visual baseline (DESIGN.md §6): signs in as the test user, screenshots /system at 375 and 1440
// (full page, animations off, both widths at once) and compares each with tests/visual/system-<width>.png pixel by
// pixel. More than 0.05 % of the pixels different, or a different size, fails and writes the new shot and a diff
// beside the baseline. Usage: node scripts/check-design-visual.mjs <base URL> [--update]   (--update writes the baselines)
import { createRequire } from 'node:module'
import { existsSync, mkdirSync, writeFileSync } from 'node:fs'
import { join } from 'node:path'
import { signIn } from './test-user.mjs'

const { chromium } = createRequire('C:/Users/Kasutaja/.claude/scripts/')('playwright')
const sharp = createRequire(import.meta.url)('sharp')
process.loadEnvFile(join(import.meta.dirname, '../.env.local'))

const args = process.argv.slice(2)
const base = (args.find((a) => /^https?:/.test(a)) ?? 'http://localhost:3000').replace(/\/$/, '')
const update = args.includes('--update')
const dir = join(import.meta.dirname, '../tests/visual')
mkdirSync(dir, { recursive: true })
const LIMIT = 0.0005

/** Screenshots /system at one width; returns the shot and a line about it, true when it matches the baseline. */
async function run(browser, width) {
  const ctx = await browser.newContext(width < 768
    ? { viewport: { width, height: 812 }, isMobile: true, hasTouch: true, deviceScaleFactor: 2 }
    : { viewport: { width, height: 900 } })
  const page = await ctx.newPage()
  try {
    await signIn(page, base)
    await page.goto(`${base}/system`)
    await page.getByRole('heading', { name: 'System' }).waitFor()
    await page.evaluate(() => document.fonts.ready)
    // Every photo, the lazy ones down the page too: a fresh build makes each on its first request
    await page.evaluate(async () => {
      for (const i of document.images) i.loading = 'eager'
      await Promise.all([...document.images].map((i) => i.decode().catch(() => {})))
    })
    await page.waitForTimeout(500)
    const shot = await page.screenshot({ fullPage: true, animations: 'disabled' })
    const file = join(dir, `system-${width}.png`)
    if (update || !existsSync(file)) {
      writeFileSync(file, shot)
      return [true, `${update ? 'updated' : 'created'} ${file}`]
    }
    const [a, b] = await Promise.all([file, shot].map((src) => sharp(src).ensureAlpha().raw().toBuffer({ resolveWithObject: true })))
    const sameSize = a.info.width === b.info.width && a.info.height === b.info.height
    let different = 0
    if (sameSize) {
      for (let i = 0; i < a.data.length; i += 4) {
        if (Math.abs(a.data[i] - b.data[i]) + Math.abs(a.data[i + 1] - b.data[i + 1]) + Math.abs(a.data[i + 2] - b.data[i + 2]) > 24) different++
      }
    }
    const share = sameSize ? different / (a.info.width * a.info.height) : 1
    const ok = sameSize && share <= LIMIT
    if (!ok) {
      writeFileSync(join(dir, `system-${width}.new.png`), shot)
      if (sameSize) {
        // the diff image: differing pixels in red on a faint copy of the baseline
        const diff = Buffer.alloc(a.data.length, 255)
        for (let i = 0; i < a.data.length; i += 4) {
          const d = Math.abs(a.data[i] - b.data[i]) + Math.abs(a.data[i + 1] - b.data[i + 1]) + Math.abs(a.data[i + 2] - b.data[i + 2])
          if (d > 24) { diff[i] = 222; diff[i + 1] = 29; diff[i + 2] = 61 } else diff[i] = diff[i + 1] = diff[i + 2] = 200 + Math.round((a.data[i] / 255) * 55)
        }
        await sharp(diff, { raw: { width: a.info.width, height: a.info.height, channels: 4 } }).png().toFile(join(dir, `system-${width}.diff.png`))
      }
    }
    return [ok, `${ok ? 'ok  ' : 'FAIL'} system-${width}: ${sameSize ? `${(share * 100).toFixed(3)} % of pixels differ` : `size ${b.info.width}×${b.info.height}, baseline ${a.info.width}×${a.info.height}`}`]
  } finally {
    await ctx.close()
  }
}

const browser = await chromium.launch()
let failed = 0
try {
  for (const [ok, line] of await Promise.all([375, 1440].map((w) => run(browser, w)))) {
    console.log(line)
    if (!ok) failed++
  }
} finally {
  await browser.close()
}
process.exit(failed ? 1 : 0)
