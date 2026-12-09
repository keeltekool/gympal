// The design system's visual baseline (DESIGN.md §6): signs in as the test user, screenshots /system at 375 and 1440
// (full page, animations off) and compares each with tests/visual/system-<width>.png pixel by pixel. More than 0.05 %
// of the pixels different, or a different size, fails and writes the new shot and a diff beside the baseline.
// Usage: node scripts/check-design-visual.mjs <base URL> [--update]   (--update writes the baselines)
import { createRequire } from 'node:module'
import { existsSync, mkdirSync, writeFileSync } from 'node:fs'
import { join } from 'node:path'
import { signIn } from './test-user.mjs'

const require = createRequire('C:/Users/Kasutaja/.claude/scripts/')
const { chromium } = require('playwright')
const sharp = createRequire(import.meta.url)('sharp')
process.loadEnvFile(join(import.meta.dirname, '../.env.local'))

const args = process.argv.slice(2)
const base = (args.find((a) => /^https?:/.test(a)) ?? 'http://localhost:3000').replace(/\/$/, '')
const update = args.includes('--update')
const dir = join(import.meta.dirname, '../tests/visual')
mkdirSync(dir, { recursive: true })
const LIMIT = 0.0005

const browser = await chromium.launch()
let failed = 0
try {
  for (const width of [375, 1440]) {
    const ctx = await browser.newContext(width < 768
      ? { viewport: { width, height: 812 }, isMobile: true, hasTouch: true, deviceScaleFactor: 2 }
      : { viewport: { width, height: 900 } })
    const page = await ctx.newPage()
    await signIn(page, base)
    await page.goto(`${base}/system`)
    await page.getByRole('heading', { name: 'System' }).waitFor()
    await page.evaluate(() => document.fonts.ready)
    await page.waitForTimeout(500)
    const shot = await page.screenshot({ fullPage: true, animations: 'disabled' })
    const file = join(dir, `system-${width}.png`)
    if (update || !existsSync(file)) {
      writeFileSync(file, shot)
      console.log(`${update ? 'updated' : 'created'} ${file}`)
    } else {
      const a = sharp(file).ensureAlpha().raw()
      const b = sharp(shot).ensureAlpha().raw()
      const [ma, mb] = await Promise.all([a.toBuffer({ resolveWithObject: true }), b.toBuffer({ resolveWithObject: true })])
      let different = 0
      let sameSize = ma.info.width === mb.info.width && ma.info.height === mb.info.height
      const diff = Buffer.alloc(ma.data.length, 255)
      if (sameSize) {
        for (let i = 0; i < ma.data.length; i += 4) {
          const d = Math.abs(ma.data[i] - mb.data[i]) + Math.abs(ma.data[i + 1] - mb.data[i + 1]) + Math.abs(ma.data[i + 2] - mb.data[i + 2])
          if (d > 24) { different++; diff[i] = 222; diff[i + 1] = 29; diff[i + 2] = 61 } else { const g = 200 + Math.round(ma.data[i] / 255 * 55); diff[i] = diff[i + 1] = diff[i + 2] = g }
        }
      }
      const share = sameSize ? different / (ma.info.width * ma.info.height) : 1
      const ok = sameSize && share <= LIMIT
      console.log(`${ok ? 'ok  ' : 'FAIL'} system-${width}: ${sameSize ? `${(share * 100).toFixed(3)} % of pixels differ` : `size ${mb.info.width}×${mb.info.height}, baseline ${ma.info.width}×${ma.info.height}`}`)
      if (!ok) {
        failed++
        writeFileSync(join(dir, `system-${width}.new.png`), shot)
        if (sameSize) await sharp(diff, { raw: { width: ma.info.width, height: ma.info.height, channels: 4 } }).png().toFile(join(dir, `system-${width}.diff.png`))
      }
    }
    await ctx.close()
  }
} finally {
  await browser.close()
}
process.exit(failed ? 1 : 0)
