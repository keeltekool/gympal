// The one generator (Spec update 6, §5.4, tenet 32): Train's START SESSION, Session's Shuffle, the Vault's Automatic and
// ROLL AGAIN all build here from a focus. 5 min of cardio, then one compound exercise per slot of the focus's order, as
// many as the length holds at Settings' sets; only from the focus's tabs and what the gym's stations allow. A slot with
// nothing left is left out. Pure.
import type { Duration } from './durations.ts'
import { exercises, getExerciseByName, isCardio, TAB_OF, type Exercise } from './exercises.ts'
import { FOCUSES, type Focus } from './focus.ts'
import { canDo, type Station } from './gyms/stations.ts'
import { MIN_PER_SET, type Item, type Sets } from './routine.ts'

/** The cardio that opens every generated workout. */
const OPENER_MINUTES = 5

/** How many strength exercises a length holds at these sets (spec §5.4 rule 1). */
export const strengthCount = (focus: Focus, length: Duration, sets: Sets) =>
  Math.min(FOCUSES[focus].order.length, Math.floor((length - OPENER_MINUTES) / (MIN_PER_SET * sets)))

/**
 * A workout of this focus and length as builder items for a gym with these stations: cardio at 5 min, then one
 * compound exercise per slot, none twice. `avoid`: each slot draws outside it while its pool has another (Train's last
 * two workouts; ROLL AGAIN's current list). No strength exercise drawn: `[]`, never the opener alone (finish review R2).
 */
export function generate(focus: Focus, length: Duration, sets: Sets, stations: readonly Station[], avoid: readonly string[] = [], random = Math.random): Item[] {
  const { tabs, order } = FOCUSES[focus]
  const used = new Set<string>()
  const draw = (fits: (x: Exercise) => boolean): string | undefined => {
    const open = exercises.filter((x) => fits(x) && canDo(stations, x.name) && !used.has(x.name))
    const fresh = open.filter((x) => !avoid.includes(x.name))
    const from = fresh.length ? fresh : open
    if (!from.length) return undefined
    const name = from[Math.floor(random() * from.length)].name
    used.add(name)
    return name
  }
  const items: Item[] = []
  const cardio = draw(isCardio)
  if (cardio) items.push({ name: cardio, minutes: OPENER_MINUTES })
  let strength = 0
  for (const pattern of order.slice(0, strengthCount(focus, length, sets))) {
    const name = draw((x) => x.pattern === pattern && x.mechanic === 'compound' && tabs.includes(x.tab))
    if (name) {
      items.push({ name })
      strength++
    }
  }
  return strength ? items : []
}

/**
 * The exercises one could swap in (spec §5.6): the same pattern inside the session's focus's tabs (cardio: the other
 * cardio), that the gym can do and the session does not hold. A session without a focus (before Spec update 6) is
 * Full body.
 */
export function swapCandidates(name: string, sessionNames: readonly string[], focus: Focus | null, stations: readonly Station[]): Exercise[] {
  const current = getExerciseByName(name)
  if (!current) return []
  const tabs = FOCUSES[focus ?? 'full-body'].tabs
  return exercises.filter((x) => x.name !== name && !sessionNames.includes(x.name) && canDo(stations, x.name)
    && (isCardio(current) ? isCardio(x) : x.pattern === current.pattern && tabs.includes(x.tab)))
}

/** A replacement picked at random from swapCandidates; the row keeps its own sets × reps or minutes (spec 4.3). */
export function pickSwapExercise(name: string, sessionNames: readonly string[], focus: Focus | null, stations: readonly Station[], random = Math.random): Exercise | null {
  const candidates = swapCandidates(name, sessionNames, focus, stations)
  return candidates.length ? candidates[Math.floor(random() * candidates.length)] : null
}

/**
 * A routine's session focus (spec §5.5, D12): Kettlebell when every strength exercise is a kettlebell one; else Upper
 * when every one has an Upper pattern; else Lower when every one has a Lower or core pattern; else Full body (also with
 * no strength exercise).
 */
export function focusOf(names: readonly string[]): Focus {
  const strength = names.flatMap((n) => getExerciseByName(n) ?? []).filter((x) => !isCardio(x))
  if (!strength.length) return 'full-body'
  if (strength.every((x) => x.tab === 'kettlebell')) return 'kettlebell'
  if (strength.every((x) => TAB_OF[x.pattern] === 'upper')) return 'upper'
  if (strength.every((x) => TAB_OF[x.pattern] === 'lower' || x.pattern === 'core')) return 'lower'
  return 'full-body'
}

