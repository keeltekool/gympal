/** The workout lengths on offer (spec 4.2). */
export const DURATIONS = [30, 45, 60] as const
export type Duration = (typeof DURATIONS)[number]
export const isDuration = (v: unknown): v is Duration => DURATIONS.includes(v as Duration)

/** The length picker's options (Train, the builder): "30 min", "45 min", "60 min". */
export const DURATION_OPTIONS = DURATIONS.map((value) => ({ value, label: `${value} min` }))

/** A session's length on Train's scale (a routine's total rounds up to the next; spec 4.3 Shuffle, §4.1). */
export const toDuration = (minutes: number): Duration => DURATIONS.find((d) => minutes <= d) ?? 60
