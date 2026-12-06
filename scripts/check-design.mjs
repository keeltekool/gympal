// Design drift check (npm test). Screens and components take colour, type and shape from src/app/tokens.css through
// role utilities; this refuses literals anywhere else in src. Exempt: tokens.css itself and src/components/brand/
// (the logo and the theme-color meta). Each hit prints file:line, the rule and the match.
import { readdirSync, readFileSync, existsSync } from 'node:fs'
import { join, relative } from 'node:path'

const root = join(import.meta.dirname, '..')
const EXEMPT = ['src/app/tokens.css', 'src/components/brand/']
// Old files the Phase 1 rebuild replaces (Tasks 1.7, 1.8). Must be empty at Gate 1; an entry that is gone or clean fails.
const LEGACY = [
  'src/app/(app)/train/page.tsx',
  'src/app/(app)/workout/page.tsx',
  'src/components/bottom-nav.tsx',
  'src/components/exercise-card.tsx',
  'src/components/exercise-detail.tsx',
  'src/components/workout-complete-modal.tsx',
  'src/components/workout-header.tsx',
]
const HUES = 'slate|gray|zinc|neutral|stone|red|orange|amber|yellow|lime|green|emerald|teal|cyan|sky|blue|indigo|violet|purple|fuchsia|pink|rose'
const RULES = [
  ['colour literal (use a token)', /#[0-9a-fA-F]{3,8}\b/],
  ['colour function (use a token)', /\b(?:rgba?|hsla?|oklch|oklab|lch|lab|hwb)\(/],
  ['palette class (use a role: bg-surface, text-muted …)', new RegExp(`\\b(?:bg|text|border|ring|fill|stroke|outline|decoration|divide|placeholder|caret|accent|from|via|to)-(?:white|black|(?:${HUES})-\\d{2,3})\\b`)],
  ['shadow (tonal shifts only)', /(?:^|[\s"'`])shadow(?:-[a-z0-9]+)?(?=[\s"'`])|box-shadow\s*:/],
  ['arbitrary type, radius or tracking (use a step)', /\b(?:text|rounded|leading|tracking)-\[/],
  ['dark mode (light only)', /\bdark:/],
]

const files = []
const walk = (dir) => {
  for (const e of readdirSync(dir, { withFileTypes: true })) {
    const p = join(dir, e.name)
    if (e.isDirectory()) walk(p)
    else if (/\.(tsx?|css)$/.test(e.name)) files.push(relative(root, p).replaceAll('\\', '/'))
  }
}
walk(join(root, 'src'))

let hits = 0
const legacyHits = new Map(LEGACY.map((f) => [f, 0]))
for (const file of files) {
  if (EXEMPT.some((e) => file === e || file.startsWith(e))) continue
  readFileSync(join(root, file), 'utf8').split('\n').forEach((line, i) => {
    for (const [rule, re] of RULES) {
      const m = line.match(re)
      if (!m) continue
      if (legacyHits.has(file)) legacyHits.set(file, legacyHits.get(file) + 1)
      else {
        hits++
        console.log(`${file}:${i + 1} ${rule}: ${m[0].trim()}`)
      }
    }
  })
}
for (const [file, n] of legacyHits) {
  if (!existsSync(join(root, file)) || n === 0) {
    hits++
    console.log(`scripts/check-design.mjs LEGACY: ${file} is ${existsSync(join(root, file)) ? 'clean' : 'gone'}; take it off the list`)
  }
}
console.log(hits ? `\ndesign check: ${hits} problem(s)` : `design check: clean (${files.length} files, ${LEGACY.length} legacy)`)
process.exit(hits ? 1 : 0)
