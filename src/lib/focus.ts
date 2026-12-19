// The workout focuses (Spec update 6, §5.4, D2, D11): which tabs each draws from and its order of slots. No catalog
// here, so Train, the day sheet and the API route read focuses without loading the library; generator.ts draws them.
import type { Pattern, Tab } from './exercises.ts'
import type { Station } from './gyms/stations.ts'

export type Focus = 'full-body' | 'upper' | 'lower' | 'kettlebell'

const UPPER_ROUND: Pattern[] = ['horizontal-push', 'horizontal-pull', 'vertical-push', 'vertical-pull']
const LOWER_ROUND: Pattern[] = ['squat', 'hinge', 'lunge', 'core']

/** Each focus: its label, the tabs it draws from and its order of slots (spec §5.4, D11). */
export const FOCUSES: Record<Focus, { label: string; tabs: Tab[]; order: Pattern[] }> = {
  'full-body': {
    label: 'Full body',
    tabs: ['upper', 'lower', 'core', 'kettlebell'],
    order: [
      'squat', 'hinge', 'horizontal-push', 'horizontal-pull', 'vertical-push', 'core',
      'lunge', 'vertical-pull', 'horizontal-push', 'hinge', 'horizontal-pull', 'squat',
      'horizontal-push', 'hinge', 'vertical-pull', 'lunge', 'vertical-push', 'core',
      'horizontal-pull',
    ],
  },
  upper: {
    label: 'Upper',
    tabs: ['upper', 'kettlebell'],
    order: [...UPPER_ROUND, ...UPPER_ROUND, ...UPPER_ROUND, ...UPPER_ROUND, 'horizontal-push', 'horizontal-pull', 'horizontal-push'],
  },
  lower: {
    label: 'Lower',
    tabs: ['lower', 'core', 'kettlebell'],
    order: [...LOWER_ROUND, ...LOWER_ROUND, ...LOWER_ROUND, 'squat', 'hinge', 'lunge', 'hinge', 'squat', 'hinge', 'lunge'],
  },
  kettlebell: {
    label: 'Kettlebell',
    tabs: ['kettlebell'],
    order: [
      'hinge', 'squat', 'vertical-push', 'horizontal-pull', 'combination',
      'hinge', 'combination', 'squat', 'vertical-push', 'horizontal-pull', 'combination',
      'hinge', 'combination', 'combination',
    ],
  },
}
export const FOCUS_IDS = Object.keys(FOCUSES) as Focus[]
export const isFocus = (v: unknown): v is Focus => FOCUS_IDS.includes(v as Focus)
/** The focus row's options (Train, the builder): Full body, Upper, Lower, Kettlebell. */
export const FOCUS_OPTIONS = FOCUS_IDS.map((value) => ({ value, label: FOCUSES[value].label }))

/** The focuses a gym can start: Kettlebell only where it has kettlebells (spec §4.1). */
export const focusesAt = (stations: readonly Station[]) => FOCUS_IDS.filter((f) => f !== 'kettlebell' || stations.includes('kettlebells'))

/** A generated session's or routine's name: `Kettlebell · 45 min`; a session from before Spec update 6 is Full body. */
export const titleOf = (focus: Focus | null, length: number) => `${FOCUSES[focus ?? 'full-body'].label} · ${length} min`
