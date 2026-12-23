// The visible-flaw sweep: opens every screen and state by tapping, in WebKit (an iPhone's engine) at 375 px and Chromium
// at 1440 px, takes a screenshot of each and counts what looks wrong. The rules are in inspect() below; DESIGN.md §6 says
// what each one means. Only the test accounts: A on the phone, B on the desktop, emptied, filled and emptied again.
// Usage: node scripts/check-ui-sweep.mjs <base URL> [--out <folder>] [--only 375|1440] [--state name,name]
// Prints every flaw and a table of states; exit 1 on any flaw. Screenshots: %TEMP%/gympal-ui-sweep, or --out.
// WebKit comes with Prospector's playwright-core: this machine's own Playwright has no WebKit build.
import { createRequire } from 'node:module'
import { mkdirSync, writeFileSync } from 'node:fs'
import { tmpdir } from 'node:os'
import { join } from 'node:path'
import { neon } from '@neondatabase/serverless'
import { signIn, testUserId } from './test-user.mjs'
import { addDays, addMonths, formatDay, today as todayIn } from '../src/lib/time.ts'

const { chromium, webkit } = createRequire(join(import.meta.dirname, '../../prospector/package.json'))('playwright-core')
process.loadEnvFile(join(import.meta.dirname, '../.env.local'))

const args = process.argv.slice(2)
const flag = (name) => (args.includes(name) ? args[args.indexOf(name) + 1] : null)
const base = (args.find((a) => /^https?:/.test(a)) ?? 'http://localhost:3000').replace(/\/$/, '')
const out = flag('--out') ?? join(tmpdir(), 'gympal-ui-sweep')
const onlyStates = flag('--state')?.split(',')
mkdirSync(out, { recursive: true })

const sql = neon(process.env.DATABASE_OWNER_URL)
const accountOf = async (clerkUserId) =>
  (await sql`INSERT INTO accounts (clerk_user_id) VALUES (${clerkUserId}) ON CONFLICT (clerk_user_id) DO UPDATE SET clerk_user_id = EXCLUDED.clerk_user_id RETURNING id`)[0].id
const RUNS = [
  { width: 375, height: 812, engine: webkit, name: 'WebKit', who: 'a', home: 'keila-vesiveski' },
  { width: 1440, height: 900, engine: chromium, name: 'Chromium', who: 'b', home: 'keila-keskus' },
].filter((r) => !flag('--only') || Number(flag('--only')) === r.width)

/** An account with nothing in it, at a gym (null: none chosen yet). */
async function empty(id, gym) {
  await sql`DELETE FROM workout_sessions WHERE account_id = ${id}`
  await sql`DELETE FROM vault_workouts WHERE account_id = ${id}`
  await sql`UPDATE accounts SET default_sets = 3, default_vault_id = NULL, membership_start = NULL, membership_months = NULL,
    membership_price_cents = NULL, gym_id = (SELECT id FROM gyms WHERE slug = ${gym}), updated_at = now() WHERE id = ${id}`
}

/** Two months of visits, a membership with a price, three routines (one the default, one with cardio and long names). */
async function fill(id, today) {
  const lastMonth = `${addMonths(today.slice(0, 7), -1)}-01`
  await sql`UPDATE accounts SET membership_start = ${lastMonth}, membership_months = 6, membership_price_cents = 12000 WHERE id = ${id}`
  for (const day of [addDays(lastMonth, 4), addDays(lastMonth, 11), addDays(lastMonth, 19), addDays(today, -4), addDays(today, -1)]) {
    const at = `${day} 10:00`
    const [s] = await sql`INSERT INTO workout_sessions (account_id, duration, exercise_count, completed_count, started_at, completed_at, actual_duration)
      VALUES (${id}, 45, 3, 2, ${at}::timestamp AT TIME ZONE 'Europe/Tallinn', (${at}::timestamp AT TIME ZONE 'Europe/Tallinn') + interval '47 minutes', 2820) RETURNING id`
    await sql`INSERT INTO workout_exercises (session_id, exercise_name, sets, reps, order_index, completed)
      VALUES (${s.id}, 'Barbell Squat', 3, 12, 0, true), (${s.id}, 'Barbell Bench Press - Medium Grip', 3, 12, 1, true), (${s.id}, 'Plank', 3, 12, 2, false)`
  }
  const vault = (name, origin, exercises) => sql`INSERT INTO vault_workouts (account_id, name, duration, exercises, custom, origin)
    VALUES (${id}, ${name}, 45, ${JSON.stringify(exercises)}, true, ${origin}) RETURNING id`
  const plain = (...names) => names.map((name) => ({ name, sets: 3, reps: 12 }))
  await vault('Row and legs', 'manual', [{ name: 'Rowing, Stationary', minutes: 15 }, ...plain('Barbell Squat', 'Barbell Bench Press - Medium Grip', 'Plank')])
  await vault('Full body · 45 min', 'automatic', [{ name: 'Rowing, Stationary', minutes: 5 }, ...plain('Barbell Squat', 'Dumbbell Bench Press', 'Bent Over Barbell Row', 'Plank')])
  const [d] = await vault('Kettlebells after a long day at the office', 'manual', plain('Goblet Squat', 'Plank'))
  await sql`UPDATE accounts SET default_vault_id = ${d.id} WHERE id = ${id}`
}

/**
 * Runs in the page: what looks wrong in the view on top (the last open dialog, else the page), and the gaps between
 * pieces, which the script compares across all screens afterwards. `typed`: the step tapped a text field, whose ring is
 * meant; `fresh`: the step opened a page, so it must stand at its top. Lengths are CSS px; 1.5 px is the tolerance (a capital label carries 1 px of tracking after its last letter).
 */
function inspect({ phone, typed, fresh, label }) {
  const flaws = []
  const gaps = []
  const dialog = [...document.querySelectorAll('dialog[open]')].at(-1)
  const root = dialog ?? document.body
  const W = document.documentElement.clientWidth
  const NEAR = [1.5, 14] // closer is aligned, further is another line on purpose
  const round = (n) => Math.round(n * 10) / 10
  const css = (e) => getComputedStyle(e)
  const name = (e) => {
    const el = e.nodeType === 3 ? e.parentElement : e
    const label = el.closest('[aria-label]')?.getAttribute('aria-label')
    const text = (e.textContent ?? '').trim().replace(/\s+/g, ' ').slice(0, 40)
    return `${el.tagName.toLowerCase()} "${text || label || el.closest('button,a,li,section')?.textContent?.trim().slice(0, 30) || ''}"`
  }
  const add = (rule, e, detail) => flaws.push({ rule, what: typeof e === 'string' ? e : name(e), detail })
  const seen = (e) => {
    if (!e.checkVisibility({ opacityProperty: true, visibilityProperty: true })) return false
    const r = e.getBoundingClientRect()
    return r.width > 1.5 && r.height > 1.5
  }
  const alpha = (c) => (c === 'transparent' ? 0 : /^rgba/.test(c) ? Number(c.split(',')[3]?.replace(')', '')) : 1)
  const behind = (e) => {
    for (let p = e.parentElement; p; p = p.parentElement) if (alpha(css(p).backgroundColor) > 0) return css(p).backgroundColor
    return 'rgb(255, 255, 255)'
  }
  const bordered = (e) => ['Left', 'Top'].some((s) => parseFloat(css(e)[`border${s}Width`]) > 0 && css(e)[`border${s}Style`] !== 'none' && alpha(css(e)[`border${s}Color`]) > 0)
  const painted = (e) => (alpha(css(e).backgroundColor) > 0 && css(e).backgroundColor !== behind(e)) || bordered(e)
  const textRect = (node) => {
    const g = document.createRange()
    g.selectNodeContents(node)
    const rs = [...g.getClientRects()].filter((r) => r.width > 0.5)
    if (!rs.length) return null
    const left = Math.min(...rs.map((r) => r.left)), right = Math.max(...rs.map((r) => r.right))
    const top = Math.min(...rs.map((r) => r.top)), bottom = Math.max(...rs.map((r) => r.bottom))
    return { left, right, top, bottom, width: right - left, height: bottom - top }
  }
  const CONTROL = 'button,a,select,summary,label,input,textarea'

  // 1. A ring (an outline) that a tap left on something
  for (const e of root.querySelectorAll('*')) {
    const s = css(e)
    if (s.outlineStyle === 'none' || !(parseFloat(s.outlineWidth) > 0) || !alpha(s.outlineColor) || !seen(e)) continue
    if (typed && e.matches('input,textarea,select')) continue
    add('ring', e, `${s.outlineWidth} ${s.outlineColor}`)
  }
  if (dialog && css(dialog).outlineStyle !== 'none' && parseFloat(css(dialog).outlineWidth) > 0) add('ring', 'the dialog itself', css(dialog).outline)

  // 2. Edges: every mark (text, icon, photo, painted box) on a surface sits on that surface's left and right line, or
  // clearly off it. Full-width bars and the ground are one surface: the screen
  const frame = root === dialog ? dialog.getBoundingClientRect() : { left: 0, right: W, width: W }
  const wide = (e) => e.getBoundingClientRect().width >= frame.width - 2
  const surfaces = new Map() // surface → marks
  const mark = (surface, e, r, kind) => {
    if (!r || r.width < 1) return
    if (!surfaces.has(surface)) surfaces.set(surface, [])
    surfaces.get(surface).push({ e, r, kind })
  }
  const centred = (e, stop) => {
    for (let p = e; p && p !== stop; p = p.parentElement) {
      const s = css(p)
      if (s.textAlign === 'center') return true
      if (s.display.includes('grid') && /center/.test(s.justifyItems)) return true
      if (s.display.includes('flex') && s.justifyContent === 'center') return true
    }
    return false
  }
  const ink = (e) => {
    const rs = []
    const walk = (n) => {
      if (n.nodeType === 3) { if (n.textContent.trim()) rs.push(textRect(n)) }
      else if (n.nodeType === 1 && seen(n)) {
        if (n.matches('svg,img') || (n !== e && painted(n))) rs.push(n.getBoundingClientRect())
        else n.childNodes.forEach(walk)
      }
    }
    walk(e)
    const ok = rs.filter(Boolean)
    if (!ok.length) return null
    const left = Math.min(...ok.map((r) => r.left)), right = Math.max(...ok.map((r) => r.right))
    const top = Math.min(...ok.map((r) => r.top)), bottom = Math.max(...ok.map((r) => r.bottom))
    return { left, right, top, bottom, width: right - left, height: bottom - top }
  }
  const walk = (n, surface) => {
    if (n.nodeType !== 1 || !seen(n) || n.matches('nav, [aria-hidden="true"]:not(svg), .cl-rootBox, input[type=radio]')) return
    const r = n.getBoundingClientRect()
    if (n.matches('svg,img')) return centred(n.parentElement, surface) ? undefined : mark(surface, n, r, 'image')
    const isPainted = painted(n)
    if (isPainted && !wide(n)) {
      if (!centred(n.parentElement, surface)) mark(surface, n, r, 'box')
      // A tile (a row that is one, a figure) is a surface of its own; a control, a chip or a track is not
      if (r.height < 56 || n.matches('[role=radiogroup],input,select')) return
      return [...n.childNodes].forEach((c) => walk(c, n))
    }
    if (n.matches(CONTROL) && !isPainted && css(n).textAlign !== 'left' && !n.matches('label')) {
      const i = ink(n)
      if (i && r.width - i.width < 56 && !centred(n.parentElement, surface)) mark(surface, n, i, 'label')
      return
    }
    // A line of text is one mark, however many nodes write it (`€`, `24.00`)
    if ([...n.childNodes].some((c) => c.nodeType === 3 && c.textContent.trim())) return centred(n, surface) ? undefined : mark(surface, n, textRect(n), 'text')
    for (const c of n.childNodes) walk(c, surface)
  }
  walk(root, root)
  /** The last thing in a row whose other side stretches: it belongs on the right line. */
  const anchored = (node, surface) => {
    let e = node.nodeType === 3 ? node.parentElement : node
    for (; e && e !== surface && e.parentElement; e = e.parentElement) {
      if (parseFloat(css(e).flexGrow) > 0) return false
      const p = e.parentElement
      const s = css(p)
      if (!s.display.includes('flex') || s.flexDirection !== 'row') continue
      const kids = [...p.children].filter(seen)
      if (kids.at(-1) !== e) return false
      if (s.justifyContent === 'flex-end' || (kids.length > 1 && (s.justifyContent === 'space-between' || kids.slice(0, -1).some((k) => parseFloat(css(k).flexGrow) > 0)))) return true
    }
    return false
  }
  for (const [surface, marks] of surfaces) {
    const screen = surface === root
    let L, R
    if (screen && !(dialog && !wide(dialog.firstElementChild ?? dialog))) {
      const sheet = dialog && !dialog.querySelector('header')
      const main = dialog ?? root.querySelector('main')
      if (sheet) {
        const box = dialog.firstElementChild
        L = box.getBoundingClientRect().left + parseFloat(css(box).paddingLeft)
        R = box.getBoundingClientRect().right - parseFloat(css(box).paddingRight)
      } else if (phone) [L, R] = [16, W - 16]
      else if (dialog) [L, R] = [frame.left + 32, frame.right - 32]
      else if (main) [L, R] = [main.getBoundingClientRect().left + parseFloat(css(main).paddingLeft), main.getBoundingClientRect().right - parseFloat(css(main).paddingRight)]
    } else {
      // The line most marks near the surface's left side share (a second column, a name beside its photo, is not it)
      const count = new Map()
      const first = Math.min(...marks.map((m) => m.r.left))
      for (const m of marks) if (m.r.left - first <= NEAR[1]) count.set(round(m.r.left), (count.get(round(m.r.left)) ?? 0) + 1)
      const box = surface.getBoundingClientRect()
      const best = [...count].sort((a, b) => b[1] - a[1] || a[0] - b[0])[0]
      L = best?.[0]
      R = box.right - (L - box.left)
    }
    if (L === undefined) continue
    for (const { e, r, kind } of marks) {
      const left = Math.abs(r.left - L)
      if (left > NEAR[0] && left <= NEAR[1]) add('left edge', e, `${round(r.left)}, the line is ${round(L)}`)
      const full = (kind === 'box' || kind === 'image') && r.width >= 0.6 * (R - L)
      const right = Math.abs(r.right - R)
      if ((full || anchored(e, surface)) && right > NEAR[0] && right <= NEAR[1]) add('right edge', e, `${round(r.right)}, the line is ${round(R)}`)
    }
  }

  // 3. A control, a Tag or a chip whose own fill is the colour under it: its edge cannot be seen
  for (const e of root.querySelectorAll('[class*="--inset"],[class*="--mark"],.bg-brand-tint,.bg-sunken')) {
    if (seen(e) && css(e).backgroundColor === behind(e)) add('invisible fill', e, `${css(e).backgroundColor} on the same`)
  }

  // 4. A finger's target (the phone only: a mouse needs less), its ::after counted; links inside a sentence are exempt
  if (phone) {
    for (const e of root.querySelectorAll('button,a,summary,select,label:has(input[type=radio]),input:not([type=radio])')) {
      if (!seen(e) || e.disabled || e.closest('.cl-rootBox')) continue
      const r = e.getBoundingClientRect()
      const after = getComputedStyle(e, '::after')
      const grow = after.content !== 'none' && after.position === 'absolute' ? [after.top, after.right].map((v) => Math.max(0, -parseFloat(v) || 0)) : [0, 0]
      const [h, w] = [r.height + 2 * grow[0], r.width + 2 * grow[1]]
      if (e.matches('a') && css(e).display === 'inline') continue
      if (h < 43.5 || w < 43.5) add('target', e, `${round(w)} × ${round(h)}`)
    }
  }

  // 5. Text cut, out of its box, or over other text. RoutineRow's one-line name is the system's own (DESIGN.md §5)
  const texts = []
  const tw = document.createTreeWalker(root, NodeFilter.SHOW_TEXT)
  while (tw.nextNode()) {
    const n = tw.currentNode
    const p = n.parentElement
    if (!n.textContent.trim() || !seen(p) || p.closest('svg,.cl-rootBox,option,.sr-only')) continue
    const r = textRect(n)
    if (!r) continue
    for (let e = p; e && e !== root; e = e.parentElement) {
      const s = css(e)
      if (s.overflowX === 'hidden' && e.scrollWidth > e.clientWidth + 1) {
        if (!(e.matches('p.truncate') && e.closest('li')?.querySelector('[aria-label^="Move "]'))) add('cut text', n, `${e.scrollWidth} px in ${e.clientWidth}`)
        break
      }
      if (alpha(s.backgroundColor) > 0 && s.backgroundColor !== behind(e)) {
        const b = e.getBoundingClientRect()
        if (r.left < b.left - 1 || r.right > b.right + 1) add('text out of its box', n, `${round(r.left)} to ${round(r.right)}, box ${round(b.left)} to ${round(b.right)}`)
        break
      }
    }
    if (!p.closest('.fixed, .sticky')) texts.push({ n, r })
  }
  for (let i = 0; i < texts.length; i++) {
    for (let j = i + 1; j < texts.length; j++) {
      const [a, b] = [texts[i].r, texts[j].r]
      if (texts[i].n.parentElement.contains(texts[j].n) || texts[j].n.parentElement.contains(texts[i].n)) continue
      if (Math.min(a.right, b.right) - Math.max(a.left, b.left) > 2 && Math.min(a.bottom, b.bottom) - Math.max(a.top, b.top) > 4) add('text over text', texts[i].n, name(texts[j].n))
    }
  }

  // 6. Sideways scroll, of the page or of a scroller that is not a photo row
  if (document.documentElement.scrollWidth > innerWidth || (phone && innerWidth !== 375)) add('sideways scroll', 'the page', `${document.documentElement.scrollWidth} in ${innerWidth}`)
  for (const e of root.querySelectorAll('*')) {
    if (/auto|scroll/.test(css(e).overflowX) && e.scrollWidth > e.clientWidth + 1 && css(e).scrollSnapType === 'none' && seen(e)) add('sideways scroll', e, `${e.scrollWidth} in ${e.clientWidth}`)
  }

  // 7. A page opened by a tap stands at its top
  if (fresh && scrollY > 0) add('opened scrolled', 'the page', `${scrollY} px down`)

  // 8. Things on one line share its middle (a title and the button beside it), and the first lines of tiles side by side
  const line = (e) => {
    const g = document.createRange()
    g.selectNodeContents(e)
    return [...g.getClientRects()].find((r) => r.width > 0.5)
  }
  const middle = (r) => (r.top + r.bottom) / 2
  for (const row of root.querySelectorAll('div,header,li,p')) {
    const s = css(row)
    if (!s.display.includes('flex') || s.flexDirection !== 'row' || s.alignItems === 'baseline' || !seen(row)) continue
    const kids = [...row.children].filter(seen)
    const control = kids.find((k) => k.matches('button,a,[role=radiogroup]') || k.querySelector(':scope > button, :scope > [role=radiogroup]'))
    const text = kids.find((k) => k !== control && (k.matches('h1,h2,h3') ? k : k.querySelector(':scope h1, :scope h2')))
    if (!control || !text || row.contains(root.querySelector('.fixed')) || centred(text, row)) continue
    const title = text.matches('h1,h2,h3') ? text : text.querySelector('h1,h2')
    if (title !== text && title.nextElementSibling && seen(title.nextElementSibling)) continue // a title with a line under it: the pair is the text
    const off = middle(control.getBoundingClientRect()) - middle(line(title))
    if (Math.abs(off) > NEAR[0]) add('off the line', title, `its ${control.getAttribute('aria-label') ?? control.textContent.trim().slice(0, 20)} sits ${round(off)} lower`)
  }
  const heading = (t) => [...t.querySelectorAll('h2,h3,p')].find((e) => seen(e) && e.matches('.text-small.font-bold'))
  const tiles = [...root.querySelectorAll('.rounded-tile')].filter(seen)
  for (const t of tiles) {
    const beside = tiles.find((o) => o !== t && o.parentElement === t.parentElement && Math.abs(o.getBoundingClientRect().top - t.getBoundingClientRect().top) < 1 && o.getBoundingClientRect().left < t.getBoundingClientRect().left)
    const [a, b] = [beside && heading(beside), heading(t)]
    if (a && b && Math.abs(line(a).top - line(b).top) > NEAR[0]) add('uneven tops', b, `${round(line(b).top)}, beside it ${round(line(a).top)}`)
  }

  // 9. A label wider than its own button; a sheet's button off the ladder; a sheet's error line above the buttons; the
  // browser's own disclosure marker
  for (const b of root.querySelectorAll('button,a')) {
    if (!seen(b) || b.closest('.cl-rootBox')) continue
    const i = ink(b)
    const box = b.getBoundingClientRect()
    if (i && i.left < box.left - 0.5) add('label wider than its button', b, `${round(i.width)} px in ${round(box.width)}`)
  }
  for (const m of root.querySelectorAll('summary')) if (seen(m) && css(m).display === 'list-item' && css(m).listStyleType !== 'none') add("browser's own marker", m, css(m).listStyleType)
  if (dialog && !dialog.querySelector('header')) {
    const buttons = [...dialog.querySelectorAll('button')].filter(seen)
    for (const b of buttons) if (b.getBoundingClientRect().height < 56) add('off the ladder', b, `${b.getBoundingClientRect().height} px in a sheet, 56 on the ladder`)
    for (const a of dialog.querySelectorAll('[role=alert]')) if (seen(a) && buttons.length && a.getBoundingClientRect().top < buttons.at(-1).getBoundingClientRect().top) add('error above the buttons', a, 'DESIGN.md §3: under them')
  }

  // One icon weight (DESIGN.md §5); the tick and the circle of a done or open exercise are marks, not icons
  for (const e of root.querySelectorAll('svg.lucide:not(.lucide-circle)')) {
    if (seen(e) && !e.closest('.bg-navy.rounded-control') && css(e).strokeWidth !== '1.75px') add('icon weight', e, `${css(e).strokeWidth} (${[...e.classList].find((c) => c.startsWith('lucide-'))})`)
  }
  // Tabs with no room round their words; a block pulled apart by the taller one beside it
  if (!phone) for (const l of root.querySelectorAll('[role=radiogroup] label')) {
    const i = seen(l) && ink(l.querySelector('span'))
    if (i && l.getBoundingClientRect().width - i.width < 24) add('cramped tabs', l, `${round((l.getBoundingClientRect().width - i.width) / 2)} px each side`)
  }
  for (const s of root.querySelectorAll('section.grid')) {
    const [a] = s.children
    const loose = a?.lastElementChild && seen(a) ? a.getBoundingClientRect().bottom - parseFloat(css(a).paddingBottom) - a.lastElementChild.getBoundingClientRect().bottom : 0
    if (loose > 4) add('stretched block', a, `${round(loose)} px`)
  }

  // 10. A list that scrolls under a bar goes all the way to it
  const bars = [...root.querySelectorAll('.safe-bottom-bar')].filter((e) => seen(e) && !e.matches('nav'))
  if (dialog && bars.length) {
    for (const e of dialog.querySelectorAll('*')) {
      if (!/auto|scroll/.test(css(e).overflowY) || e.scrollHeight <= e.clientHeight + 1 || !seen(e)) continue
      const short = bars[0].getBoundingClientRect().top - e.getBoundingClientRect().bottom
      if (short > NEAR[0]) add('list cut before the bar', e.closest('[aria-label]') ?? e, `${round(short)} px above it`)
      const under = e.getBoundingClientRect().top - dialog.querySelector('header').getBoundingClientRect().bottom
      if (phone && under > NEAR[0]) add('list cut before the bar', e.closest('[aria-label]') ?? e, `${round(under)} px under the top bar`)
    }
  }

  // 11. DESIGN.md, sections 3, 4, 5 and 7, read off the drawn page (Clerk's card is not ours)
  const own = [...root.querySelectorAll('*')].filter((e) => !e.closest('.cl-rootBox') && !e.matches('option') && seen(e))
  const bar = root.querySelector('header.safe-top')
  const alone = /^(sign-|not-found)/.test(label)
  const session = !dialog && /^session/.test(label)
  const reference = label === 'system' // shows pieces out of their place: a header tile's title, an md button on the ground
  // §3 the frame
  const titles = [...root.querySelectorAll('h1,h2')].filter((e) => e.matches(dialog ? 'h2' : 'h1') && !e.closest('.cl-rootBox'))
  if (!dialog && !reference && !label.startsWith('sign-') && titles.length !== 1) add('§3 one title', 'the page', `${titles.length} h1`)
  if (!dialog && Boolean(bar) === (alone || session)) add('§3 top bar', 'the page', bar ? 'has one' : 'has none')
  if (dialog && css(titles[0]).fontSize !== css(document.documentElement).getPropertyValue(bar && !phone ? '--text-display' : '--text-title').trim()) add('§3 title step', titles[0], css(titles[0]).fontSize)
  const nav = [...root.querySelectorAll('nav')].filter(seen).length
  if (!dialog && nav !== (alone || session || label === 'welcome' ? 0 : 1)) add('§3 navigation', 'the page', `${nav} shown`)
  for (const e of own) if (/fixed|sticky/.test(css(e).position) && !e.matches('nav,header,.safe-bottom-bar,dialog')) add('§3 only bars stay', e, css(e).position)
  // §4 the button ladder; the reference page shows every button at once
  const labelled = own.filter((e) => e.matches('button.uppercase,a.uppercase'))
  const red = labelled.filter((e) => e.matches('.bg-brand'))
  if (red.length > 1 && !label.startsWith('system')) add('§4 one primary', red[1], `${red.length} in the view`)
  for (const b of reference ? [] : labelled) {
    const h = b.getBoundingClientRect().height
    const foot = b.closest('.safe-bottom-bar')
    const want = foot ? (foot.querySelector('p') ? 44 : 56) : dialog && !bar ? 56 : b.closest('.on-surface,.bg-navy,header') || !b.matches('.bg-brand') || alone ? 44 : 56
    if (Math.abs(h - want) > 0.5) add('§4 size', b, `${h}, the ladder says ${want}`)
  }
  // §5 the pieces: type steps, weights, icon sizes, Segmented's 2 to 5
  const root0 = css(document.documentElement)
  const steps = ['clock', 'stat', 'display', 'title', 'heading', 'body-lg', 'body', 'small', 'caption', 'micro'].map((s) => root0.getPropertyValue(`--text-${s}`).trim())
  for (const e of own) {
    if (![...e.childNodes].some((c) => c.nodeType === 3 && c.textContent.trim())) continue
    const s = css(e)
    if (!steps.includes(s.fontSize)) add('§5 type step', e, s.fontSize)
    if (!['400', '700'].includes(s.fontWeight)) add('§5 weight', e, s.fontWeight)
    if (!/lato/i.test(s.fontFamily.split(',')[0])) add('§5 font', e, s.fontFamily.slice(0, 40))
  }
  for (const e of own) {
    if (e.matches('svg.lucide') && !e.closest('.bg-navy.rounded-control') && ![16, 20, 24].includes(Math.round(e.getBoundingClientRect().width))) add('§5 icon size', e, `${e.getBoundingClientRect().width}`)
    if (e.matches('[role=radiogroup]') && (e.children.length < 2 || e.children.length > 5)) add('§5 Segmented', e, `${e.children.length} values`)
  }
  // §7 the don'ts: colours, corners, shadows, blur, gradients, borders, movement, a tile in a tile, anything weekly
  const probe = document.body.appendChild(document.createElement('i'))
  const palette = new Set(['rgba(0, 0, 0, 0)'])
  for (const c of ['brand', 'brand-pressed', 'brand-text', 'brand-tint', 'brand-on-navy', 'on-brand', 'navy', 'navy-pressed', 'on-navy', 'on-navy-muted', 'navy-track', 'ground', 'surface', 'sunken', 'sunken-pressed', 'ink', 'muted', 'line', 'danger']) {
    probe.style.color = `var(--color-${c})`
    palette.add(css(probe).color)
  }
  probe.remove()
  for (const e of own) {
    const s = css(e)
    if (e.closest('svg') && !e.matches('svg.lucide')) continue // the logo's and the calendar's drawn paths
    if (!palette.has(s.color)) add('§7 colour', e, s.color)
    if (!palette.has(s.backgroundColor)) add('§7 fill', e, s.backgroundColor)
    if (s.boxShadow !== 'none' || s.filter !== 'none' || (s.backdropFilter ?? 'none') !== 'none' || /gradient/.test(s.backgroundImage)) add('§7 shadow, blur or gradient', e, `${s.boxShadow} ${s.filter} ${s.backgroundImage}`.slice(0, 80))
    if ([s.borderTopLeftRadius, s.borderBottomRightRadius].some((r) => !['0px', '10px', '12px', '16px', '22px', '9999px'].includes(r))) add('§7 corner', e, s.borderTopLeftRadius)
    if (bordered(e) && !e.matches('input,.size-7.rounded-control,.size-10.rounded-control')) add('§7 border', e, `${s.borderTopWidth} ${s.borderTopColor}`)
    if (s.transitionDuration !== '0s' && /all|transform|translate|scale|rotate|width|height|opacity|top|left|margin/.test(s.transitionProperty)) add('§7 movement', e, s.transitionProperty.slice(0, 60))
    if (e.matches('.rounded-tile.bg-surface') && e.parentElement.closest('.rounded-tile.bg-surface')) add('§7 tile in a tile', e, '')
  }
  if (/\bweek/i.test(root.innerText)) add('§7 nothing weekly', 'the page', root.innerText.match(/.{0,20}\bweek.{0,10}/i)[0])

  // 12. Gaps by piece, compared across screens by the script
  const gap = (key, value, e) => gaps.push({ key, value: round(value), what: name(e) })
  const header = root.querySelector('header.safe-top')
  if (header && seen(header)) {
    const arrow = header.querySelector('[aria-label=Back] svg')
    const title = header.querySelector('h1,h2')
    if (!title.closest('.sr-only') && seen(title)) gap(`title line, from the bar's top`, middle(line(title)) - header.getBoundingClientRect().top - parseFloat(css(header).paddingTop), title)
    if (arrow) gap('back arrow to title', textRect(title).left - arrow.getBoundingClientRect().right, title)
    const body = dialog ? header.nextElementSibling : root.querySelector('main')
    const first = body && [...body.querySelectorAll('*')].find((e) => seen(e) && (painted(e) || e.matches('img')) && !wide(e) && !e.closest('[role=radiogroup]'))
    const text = body && [...body.querySelectorAll('h2,p,label')].find(seen)
    if (first && phone && scrollY === 0 && !(text && text.getBoundingClientRect().top < first.getBoundingClientRect().top)) gap('top bar to the first tile', first.getBoundingClientRect().top - header.getBoundingClientRect().bottom, first)
  }
  const next = (e) => {
    let p = e
    while (p && p !== root && !p.nextElementSibling) p = p.parentElement
    return p?.nextElementSibling
  }
  for (const h of root.querySelectorAll('h2,h3')) {
    if (!seen(h) || !h.matches('.text-small')) continue
    const n = next(h)
    if (!n || !seen(n) || n.getBoundingClientRect().top < h.getBoundingClientRect().bottom - 1) continue // beside it, not under
    const kind = n.matches('[role=radiogroup]') ? 'a control' : n.matches('ul') && n.querySelector(':scope > li > .rounded-tile, :scope > li.rounded-tile') ? 'rows' : n.matches('p') ? 'text' : null
    if (kind) gap(`small heading to ${kind}`, n.getBoundingClientRect().top - h.getBoundingClientRect().bottom, h)
  }
  const tileOf = (li) => (li.matches('.rounded-tile') ? li : li.firstElementChild?.matches('.rounded-tile') ? li.firstElementChild : null)
  for (const list of root.querySelectorAll('ul,ol')) {
    const tiles = [...list.children].map(tileOf).filter((t) => t && seen(t)).map((t) => ({ t, r: t.getBoundingClientRect() }))
    for (let i = 1; i < tiles.length; i++) {
      const below = tiles.slice(0, i).filter((x) => Math.abs(x.r.left - tiles[i].r.left) < 1).at(-1)
      if (below) { gap('row to row, down', tiles[i].r.top - below.r.bottom, tiles[i].t); break }
    }
    const beside = tiles.length > 1 && Math.abs(tiles[1].r.top - tiles[0].r.top) < 1
    if (beside) gap('row to row, across', tiles[1].r.left - tiles[0].r.right, tiles[1].t)
  }
  for (const t of tiles) {
    let n = t.nextElementSibling
    while (n && !seen(n)) n = n.nextElementSibling
    if (!n?.matches('.rounded-tile') || t.matches('li')) continue
    const [a, b] = [t.getBoundingClientRect(), n.getBoundingClientRect()]
    if (Math.abs(a.left - b.left) < 1) gap('tile to tile, down', b.top - a.bottom, n)
    else if (Math.abs(a.top - b.top) < 1) gap('tile to tile, across', b.left - a.right, n)
  }
  for (const b of root.querySelectorAll('p > span + span')) {
    const at = b.firstChild?.nodeType === 3 ? b.textContent.indexOf('·') : -1
    if (at < 0 || at > 1 || !seen(b) || b.previousElementSibling.querySelector('select')) continue
    const g = document.createRange()
    g.setStart(b.firstChild, at)
    g.setEnd(b.firstChild, at + 1)
    gap('dot in a small line', g.getBoundingClientRect().left - b.previousElementSibling.getBoundingClientRect().right, b)
  }
  if (dialog && !header) {
    const title = dialog.querySelector('h2')
    const under = next(title)
    if (under?.matches('p')) gap(`sheet title to ${under.matches('.text-stat') || under.querySelector('.text-stat') ? 'its number' : 'its line'}`, under.getBoundingClientRect().top - title.getBoundingClientRect().bottom, under)
    if (under?.matches('p') && !under.matches('.text-stat') && !under.querySelector('.text-stat')) gap("a sheet's line, its size", parseFloat(css(under).fontSize), under)
    const lg = [...dialog.querySelectorAll('button.h-14')].filter(seen).map((b) => b.getBoundingClientRect())
    if (lg.length > 1) gap('sheet button to button', lg[1].top - lg[0].bottom, dialog.querySelector('button.h-14'))
    if (lg.length) gap('sheet button to the edge', lg.at(-1).left - dialog.getBoundingClientRect().left, title)
  }
  for (const b of root.querySelectorAll('button:has(> svg)')) {
    if (!seen(b)) continue
    const [i, t] = [b.querySelector('svg'), [...b.childNodes].find((c) => c.nodeType === 3 && c.textContent.trim())]
    if (t) gap('button icon to label', textRect(t).left - i.getBoundingClientRect().right, b)
  }
  return { flaws, gaps }
}

const all = [] // { width, state, flaws, gaps }

async function sweep({ width, height, engine, name, who, home }) {
  const phone = width < 768
  const id = await accountOf(await testUserId(who))
  await empty(id, 'keila-vesiveski')
  const browser = await engine.launch()
  const ctx = await browser.newContext({
    viewport: { width, height }, reducedMotion: 'reduce', ...(phone ? { isMobile: true, hasTouch: true, deviceScaleFactor: 2 } : {}),
  })
  // WebKit on Windows reads this PC's real keyboard into a tap: Ctrl held by whoever is typing makes a link's tap "open
  // in a new window", which goes nowhere (8 of 8, 23 Dec 2026). Such a click is made again without the key
  await ctx.addInitScript(() => addEventListener('click', (e) => {
    if (!e.isTrusted || !(e.ctrlKey || e.metaKey || e.shiftKey || e.altKey)) return
    e.preventDefault()
    e.stopImmediatePropagation()
    e.target.dispatchEvent(new MouseEvent('click', { bubbles: true, cancelable: true, composed: true, view: window, detail: e.detail, clientX: e.clientX, clientY: e.clientY }))
  }, true))
  const page = await ctx.newPage()
  page.setDefaultTimeout(15000)
  const today = todayIn()
  const tap = (loc) => (phone ? loc.first().tap() : loc.first().click())
  const button = (n, exact = true) => page.getByRole('button', { name: n, exact })
  const seg = (group, label) => page.getByRole('radiogroup', { name: group }).filter({ visible: true }).locator('label').filter({ hasText: label })
  const tab = (n) => page.getByRole('navigation', { name: 'Main' }).getByRole('link', { name: n, exact: true }).filter({ visible: true })
  const goto = async (path) => { await page.goto(`${base}${path}`); await page.waitForLoadState('load') }

  /** Runs the step, then judges and shoots what is on screen. A step that fails is itself a flaw: the state was not reached. */
  const state = async (label, step, { typed = false, fresh = false } = {}) => {
    let result
    try {
      await step()
      await page.evaluate(() => document.fonts.ready)
      if (!phone) await page.mouse.move(2, height - 2) // no hover fill in a shot
      await page.waitForTimeout(450)
      // Every photo loaded, the lazy ones too
      await page.evaluate(async () => {
        for (const i of document.images) i.loading = 'eager'
        await Promise.race([Promise.all([...document.images].map((i) => i.decode().catch(() => {}))), new Promise((r) => setTimeout(r, 4000))])
      })
      // Colour fades finished (the exercise photos swap for ever, so only the ones that end)
      await page.evaluate(() => Promise.all(document.getAnimations().filter((a) => a.effect.getComputedTiming().iterations !== Infinity).map((a) => a.finished.catch(() => {}))))
      if (onlyStates && !onlyStates.includes(label)) return
      result = await page.evaluate(inspect, { phone, typed, fresh, label })
      await page.screenshot({ path: join(out, `${width}-${label}.png`), animations: 'disabled', fullPage: !(await page.locator('dialog[open]').count()) })
    } catch (e) {
      result = { flaws: [{ rule: 'not reached', what: label, detail: e.message.split('\n')[0] }], gaps: [] }
      await page.screenshot({ path: join(out, `${width}-${label}.png`) }).catch(() => {})
    }
    all.push({ width, name, state: label, ...result })
  }
  const dialogGone = () => page.waitForFunction(() => !document.querySelector('dialog[open]'))

  try {
    // Signed out
    await state('sign-in', async () => { await goto('/sign-in'); await page.locator('.cl-cardBox, .cl-card').first().waitFor() })
    await state('sign-in-again', async () => { await goto('/sign-in?again=delete'); await page.locator('.cl-cardBox, .cl-card').first().waitFor() })
    await state('sign-up', async () => { await goto('/sign-up'); await page.locator('.cl-cardBox, .cl-card').first().waitFor() })
    await signIn(page, base, who)
    await state('not-found', async () => { await goto('/no-such-page'); await page.getByText('Page not found').waitFor() }, { fresh: true })

    // An empty account
    await state('train-empty', async () => { await goto('/train'); await button('Start session').waitFor() })
    await state('train-custom-empty', () => tap(seg('Workout length', 'Custom')))
    await state('progress-empty', () => tap(tab('Progress')).then(() => page.waitForURL(/progress/)), { fresh: true })
    await state('day-sheet-no-visit', () => tap(button(formatDay(today, true))))
    await goto('/progress')
    await state('summary-empty', async () => { if (phone) await tap(seg('Progress', 'Summary')); await button('Add membership').waitFor() })
    await state('vault-empty', () => tap(tab('Vault')).then(() => page.getByText('No routines yet').waitFor()), { fresh: true })
    await state('settings-empty', () => tap(tab('Settings')).then(() => button('Add membership').waitFor()), { fresh: true })
    await state('membership-sheet', () => tap(button('Add membership')))
    await state('membership-errors', async () => { await tap(button('Save')); await page.locator('[aria-invalid]').first().waitFor() }, { typed: true })
    await tap(button('Cancel'))
    await dialogGone()
    await page.route('**/api/settings', (r) => r.abort())
    await state('membership-failed', async () => {
      await tap(button('Add membership'))
      await page.getByLabel('Start date').fill(today)
      await tap(button('Save'))
      await page.getByRole('dialog').getByRole('alert').waitFor()
    }, { typed: true })
    await page.unroute('**/api/settings')
    await state('settings-after-sheet', async () => { await tap(button('Cancel')); await dialogGone() })
    await sql`UPDATE accounts SET gym_id = NULL WHERE id = ${id}`
    await state('welcome', async () => { await goto('/train'); await page.getByText('Where do you train?').waitFor() })
    await empty(id, 'keila-vesiveski')
    await fill(id, today)

    // A filled one
    await state('train', async () => { await goto('/train'); await page.getByText('Last session').waitFor() }, { fresh: true })
    await state('train-custom', () => tap(seg('Workout length', 'Custom')))
    await state('train-failed', async () => {
      await tap(seg('Workout length', '45 min'))
      await page.route('**/api/session', (r) => r.abort())
      await tap(button('Start session'))
      await page.getByRole('alert').filter({ visible: true, hasText: /\w/ }).first().waitFor()
    })
    await page.unroute('**/api/session')
    await state('progress-month', () => tap(tab('Progress')).then(() => page.waitForURL(/progress/)), { fresh: true })
    await state('day-sheet', async () => { await goto(`/progress?day=${addDays(today, -1)}`); await button('Remove visit').waitFor() })
    await state('day-sheet-remove', () => tap(button('Remove visit')))
    await page.route('**/api/visits/**', (r) => r.abort())
    await state('day-sheet-failed', async () => { await tap(button('Remove')); await page.getByRole('dialog').getByRole('alert').waitFor() })
    await page.unroute('**/api/visits/**')
    await state('progress-after-sheet', async () => { await tap(button('Cancel')); await page.keyboard.press('Escape'); await dialogGone().catch(() => {}); await goto('/progress') })
    await state('summary', async () => { if (phone) await tap(seg('Progress', 'Summary')); await page.getByText('By month').waitFor() })
    await state('exercises-upper', () => tap(tab('Exercises')).then(() => page.waitForURL(/exercises/)), { fresh: true })
    for (const t of ['Lower', 'Core', 'Cardio', 'Kettlebell']) await state(`exercises-${t.toLowerCase()}`, () => tap(seg('Body group', t)))
    await tap(seg('Body group', 'Upper'))
    await state('exercise-how-to', () => tap(page.locator('main ul button')))
    await state('exercise-info', async () => { if (phone) await tap(seg('Show', 'Info')); await page.getByText('Effort guidance').waitFor() })
    await state('exercise-guidance', () => tap(page.getByText('Effort guidance')))
    await state('exercises-after-detail', async () => { await tap(page.getByRole('dialog').getByRole('button', { name: 'Back' })); await dialogGone() })

    await state('vault', () => tap(tab('Vault')).then(() => page.getByText('Row and legs').first().waitFor()), { fresh: true })
    await state('vault-default', () => tap(button(/^Kettlebells after/, false))) // the default one selected: its Tag on the tinted row from lg
    await state('vault-open', () => tap(button(/^Row and legs/, false)))
    await state('builder-edit', () => tap(button('Edit').filter({ visible: true })))
    await state('vault-after-edit', async () => { await tap(page.getByRole('dialog').getByRole('button', { name: 'Back' })); await dialogGone() })
    await state('builder-automatic', () => tap(button('New routine')))
    // The keyboard keeps its ring: the first Tab goes to the back arrow and shows it (a phone has no Tab)
    if (!phone) {
      await page.keyboard.press('Tab')
      const ring = await page.evaluate(() => document.activeElement.getAttribute('aria-label') === 'Back' && getComputedStyle(document.activeElement).outlineStyle === 'solid')
      all.push({ width, name, state: 'builder-keyboard', flaws: ring ? [] : [{ rule: 'no ring for the keyboard', what: 'Back', detail: 'after Tab' }], gaps: [] })
    }
    await state('builder-automatic-45', () => tap(seg('Length', '45 min')))
    await state('builder-discard', () => tap(page.getByRole('dialog').getByRole('button', { name: 'Back' })))
    await state('builder-after-question', () => tap(button('Keep editing')))
    await tap(page.getByRole('dialog').getByRole('button', { name: 'Back' }))
    await tap(button('Discard'))
    await dialogGone()
    await tap(button('New routine'))
    await state('builder-manual', () => tap(seg('Mode', 'Manual')))
    await state('builder-add', async () => { if (phone) await tap(button('Add exercises')); await seg('Body group', 'Upper').first().waitFor() })
    await state('builder-add-picked', async () => {
      const row = (n) => tap(page.getByRole('region', { name: 'Library' }).getByRole('button', { name: n }))
      await row('Barbell Bench Press - Medium Grip')
      await tap(seg('Body group', 'Cardio'))
      await row('Rowing, Stationary')
    })
    await state('builder-manual-filled', async () => { if (phone) await tap(button('Done')); await page.getByLabel('Move Rowing, Stationary').first().waitFor() })
    await state('builder-name-missing', async () => { await tap(button('Save')); await page.getByText('Give it a name.').waitFor() })
    await tap(page.getByRole('dialog').getByRole('button', { name: 'Back' }))
    await tap(button('Discard'))
    await dialogGone()

    await state('settings', () => tap(tab('Settings')).then(() => button('Edit').waitFor()), { fresh: true })
    await state('settings-saved', async () => { await tap(seg('Sets per exercise', '2')); await page.getByText('Saved', { exact: true }).waitFor() })
    await state('membership-edit', () => tap(button('Edit')))
    await tap(button('Cancel'))
    await dialogGone()
    await state('delete-account', () => tap(button('Delete account')))
    await tap(button('Keep my account'))
    await dialogGone()
    await state('gyms', async () => { await tap(page.getByRole('link', { name: /^Gym\s*Keila/ }).filter({ visible: true })); await page.waitForURL(/gyms$/) }, { fresh: true })
    await state('gym-keskus', async () => { await tap(page.getByRole('link', { name: /^Keila Keskus/ })); await button('Select this gym').waitFor() }, { fresh: true })
    await state('gyms-after-back', async () => { await tap(page.getByRole('link', { name: 'Back' })); await page.waitForURL(/gyms$/) }, { fresh: true })
    await state('gym-vesiveski', async () => { await tap(page.getByRole('link', { name: /^Keila Vesiveski/ })); await page.waitForURL(/keila-vesiveski/) }, { fresh: true })
    await state('gym-other', async () => { await goto('/settings/gyms'); await tap(page.getByRole('link', { name: /^Other gym/ })); await button('Select this gym').waitFor() }, { fresh: true })

    // The running session, always the same exercises (START draws at random, and the score must compare)
    const [run] = await sql`INSERT INTO workout_sessions (account_id, duration, exercise_count, focus, started_at) VALUES (${id}, 45, 7, 'full-body', now()) RETURNING id`
    await sql`INSERT INTO workout_exercises (session_id, exercise_name, sets, reps, minutes, order_index) VALUES
      (${run.id}, 'Running, Treadmill', NULL, NULL, 5, 0), (${run.id}, 'Front Squats With Two Kettlebells', 3, 12, NULL, 1), (${run.id}, 'Barbell Bench Press - Medium Grip', 3, 12, NULL, 2),
      (${run.id}, 'Seated Cable Rows', 3, 12, NULL, 3), (${run.id}, 'Air Bike', 3, 12, NULL, 4), (${run.id}, 'Dumbbell Lunges', 3, 12, NULL, 5), (${run.id}, 'Pushups', 3, 12, NULL, 6)`
    await state('session', async () => { await goto('/workout'); await page.getByRole('checkbox').first().waitFor() }, { fresh: true })
    await state('session-ticked', async () => { await tap(page.getByRole('checkbox')); await tap(button('Save to Vault')); await button('Saved').waitFor() })
    await state('session-exercise', () => tap(page.locator('main ul button')))
    await tap(page.getByRole('dialog').getByRole('button', { name: 'Back' }))
    await dialogGone()
    await state('end-short', () => tap(button('End session').filter({ visible: true })))
    await tap(button('Keep going'))
    await sql`UPDATE workout_sessions SET started_at = now() - interval '52 minutes' WHERE account_id = ${id} AND completed_at IS NULL`
    await state('session-over', async () => { await goto('/workout'); await page.getByText('over', { exact: true }).waitFor() })
    await state('end-session', () => tap(button('End session').filter({ visible: true })))
    await page.route('**/api/session/**', (r) => r.abort())
    await state('end-failed', async () => { await tap(page.getByRole('dialog').getByRole('button', { name: 'End session' })); await page.getByRole('dialog').getByRole('alert').waitFor() })
    await page.unroute('**/api/session/**')
    await tap(button('Keep going'))
    await dialogGone()
    await sql`DELETE FROM workout_sessions WHERE account_id = ${id} AND completed_at IS NULL`

    // The reference page
    await state('system', async () => { await goto('/system'); await page.getByRole('heading', { name: 'System' }).waitFor() })
    await state('system-sheet', () => tap(button('Open sheet')))
    await tap(button('Cancel').filter({ visible: true }))
    await state('system-question', async () => { await tap(button('Open question with a line')); await tap(button('Delete account')); await page.getByText("Couldn't delete").waitFor() })
    await tap(button('Keep my account'))
    await state('system-overlay', () => tap(button('Open overlay')))
  } catch (e) {
    all.push({ width, name, state: 'between states', flaws: [{ rule: 'not reached', what: page.url(), detail: e.message.split('\n').slice(0, 3).join(' | ') }], gaps: [] })
  } finally {
    await browser.close()
    await empty(id, home)
  }
}

await Promise.all(RUNS.map(sweep))

// The same gap on two screens is the same number: the value most screens have is right, the others are flaws
const samples = all.flatMap((s) => s.gaps.map((g) => ({ ...g, s })))
for (const [key, list] of Map.groupBy(samples, (g) => `${g.s.width} ${g.key}`)) {
  const values = [...Map.groupBy(list, (g) => Math.round(g.value))].map(([v, l]) => [v, new Set(l.map((x) => x.s.state)).size]).sort((a, b) => b[1] - a[1])
  const usual = values[0][0]
  for (const g of list) if (Math.abs(g.value - usual) > 1) g.s.flaws.push({ rule: 'uneven gap', what: g.what, detail: `${key.replace(/^\d+ /, '')}: ${g.value}, elsewhere ${usual}` })
}

let total = 0
const rules = new Map()
for (const s of all) {
  // One flaw per rule and thing: ten rows with the same fault are one line with a count
  const lines = Map.groupBy(s.flaws, (f) => `${f.rule}: ${f.what} (${f.detail})`)
  s.count = lines.size
  total += s.count
  for (const [line, f] of lines) {
    console.log(`${s.width} ${s.state}  ${line}${f.length > 1 ? ` ×${f.length}` : ''}`)
    rules.set(f[0].rule, (rules.get(f[0].rule) ?? 0) + 1)
  }
}
const names = [...new Set(all.map((s) => s.state))]
console.log(`\n| State | ${RUNS.map((r) => `${r.name} ${r.width}`).join(' | ')} |\n|---|${RUNS.map(() => '---').join('|')}|`)
for (const n of names) console.log(`| ${n} | ${RUNS.map((r) => all.find((s) => s.state === n && s.width === r.width)?.count ?? '–').join(' | ')} |`)
const sections = ['§3', '§4', '§5', '§7']
console.log(`\nAgainst DESIGN.md, mismatches at both widths:\n| State | §3 frame | §4 buttons | §5 pieces | §7 don'ts |\n|---|---|---|---|---|`)
for (const n of names) console.log(`| ${n} | ${sections.map((x) => all.filter((s) => s.state === n).flatMap((s) => s.flaws).filter((f) => f.rule.startsWith(x)).length).join(' | ')} |`)
console.log(`\nBy rule: ${[...rules].sort((a, b) => b[1] - a[1]).map(([r, n]) => `${r} ${n}`).join(', ') || 'none'}`)
console.log(`Score: ${total} flaws, ${all.length} views (${names.length} states), ${base}`)
writeFileSync(join(out, 'score.json'), JSON.stringify({ base, total, states: all }, null, 1))
process.exit(total ? 1 : 0)
