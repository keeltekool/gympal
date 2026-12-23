// Design drift check (npm test). Screens and components take colour, type and shape from src/app/tokens.css through
// role utilities, and every control, bar and title from src/components/ui and src/components/shell (DESIGN.md).
// This refuses, anywhere else in src: colour literals, palette classes, shadows, arbitrary steps, dark mode, movement, and
// (since the UI repair, 9 Dec 2026) a hand-written <button>, <select>, <input>, <textarea>, <dialog> or <h1>, and a
// `fixed` or `sticky` class. Each hit prints file:line, the rule and the match.
import { readdirSync, readFileSync } from 'node:fs'
import { join, relative } from 'node:path'

const root = join(import.meta.dirname, '..')
// Exempt from every rule: the token file and the logo (drawn paths, the theme-color meta)
const EXEMPT = ['src/app/tokens.css', 'src/components/brand/']
// Where the system lives: the only files allowed to write a raw control, bar or title
const SYSTEM = ['src/components/ui/', 'src/components/shell/']
// Composites with no system equivalent, allowed a raw element for the reason given
const COMPOSITE = {
  'src/components/progress/MonthCalendar.tsx': 'the day grid: 31 round day buttons are their own control, not a Button',
  'src/app/global-error.tsx': 'Next renders it without any layout, so it carries its own <html> and <body>',
}
const HUES = 'slate|gray|zinc|neutral|stone|red|orange|amber|yellow|lime|green|emerald|teal|cyan|sky|blue|indigo|violet|purple|fuchsia|pink|rose'
const RULES = [
  ['colour literal (use a token)', /#[0-9a-fA-F]{3,8}\b/],
  ['colour function (use a token)', /\b(?:rgba?|hsla?|oklch|oklab|lch|lab|hwb)\(/],
  ['palette class (use a role: bg-surface, text-muted …)', new RegExp(`\\b(?:bg|text|border|ring|fill|stroke|outline|decoration|divide|placeholder|caret|accent|from|via|to)-(?:white|black|(?:${HUES})-\\d{2,3})\\b`)],
  ['shadow (tonal shifts only)', /(?:^|[\s"'`])shadow(?:-[a-z0-9]+)?(?=[\s"'`])|box-shadow\s*:/],
  ['arbitrary type, radius or tracking (use a step)', /\b(?:text|rounded|leading|tracking)-\[/],
  ['dark mode (light only)', /\bdark:/],
  ['movement (colour is the only motion)', /\btransition-(?:transform|all|\[)|\banimate-/],
]
// Only outside the system folders (and the composites above)
const SCREEN_RULES = [
  ['raw control in a screen (use Button, IconButton, Row, ValueChip, Field, Segmented)', /<(?:button|select|input|textarea)\b/],
  ['raw dialog in a screen (use Overlay, Sheet, ConfirmSheet)', /<dialog\b/],
  ['title outside the top bar (give Screen or Overlay a title)', /<h1\b/],
  ['fixed or sticky in a screen (bars come from TopBar and ActionBar)', /\b(?:fixed|sticky)\b/],
  ['a clickable element that is not a control (use Button, IconButton, Row, TextLink)', /role=["']button["']/],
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
for (const file of files) {
  if (EXEMPT.some((e) => file === e || file.startsWith(e))) continue
  const inSystem = SYSTEM.some((s) => file.startsWith(s)) || file in COMPOSITE
  const rules = inSystem ? RULES : [...RULES, ...SCREEN_RULES]
  readFileSync(join(root, file), 'utf8').split('\n').forEach((line, i) => {
    // A comment may name a screen rule's word (fixed, <h1>); the colour and shape rules read comments too
    const active = /^\s*(?:\/\/|\*|\/\*)/.test(line) ? RULES : rules
    for (const [rule, re] of active) {
      const m = line.match(re)
      if (!m) continue
      hits++
      console.log(`${file}:${i + 1} ${rule}: ${m[0].trim()}`)
    }
  })
}
console.log(hits ? `\ndesign check: ${hits} problem(s)` : `design check: clean (${files.length} files)`)
process.exit(hits ? 1 : 0)
