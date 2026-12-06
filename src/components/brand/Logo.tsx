import { LOGO } from './logo-paths'

/**
 * GymPal 24/7: red "24" block, "7" block, "GymPal" wordmark, drawn from Lato Black Italic outlines
 * (scripts/make-icons.mjs), so it never waits for a web font. On navy the 7 block turns white with a navy 7.
 * Size it with a height class (h-8); the width follows.
 */
export function Logo({ variant = 'light', blocksOnly = false, className }: {
  variant?: 'light' | 'onNavy'
  blocksOnly?: boolean
  className?: string
}) {
  const onNavy = variant === 'onNavy'
  return (
    <svg
      viewBox={`0 0 ${blocksOnly ? LOGO.markWidth : LOGO.width} ${LOGO.height}`}
      role="img"
      aria-label="GymPal 24/7"
      className={className}
    >
      <path d={LOGO.block24} className="fill-brand" />
      <path d={LOGO.digits24} className="fill-on-brand" />
      <path d={LOGO.block7} className={onNavy ? 'fill-on-navy' : 'fill-navy'} />
      <path d={LOGO.digit7} className={onNavy ? 'fill-navy' : 'fill-on-navy'} />
      {!blocksOnly && <path d={LOGO.wordmark} className={onNavy ? 'fill-on-navy' : 'fill-navy'} />}
    </svg>
  )
}
