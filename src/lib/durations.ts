/** The workout lengths on offer (spec 4.2): they pick 5, 6 or 7 exercises. */
export const DURATIONS = [30, 45, 60] as const
export type Duration = (typeof DURATIONS)[number]
export const isDuration = (v: unknown): v is Duration => DURATIONS.includes(v as Duration)
