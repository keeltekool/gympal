/** Joins class names, dropping empty ones. Components take a className for layout (margin, width, grid) only; one class per property. */
export const cn = (...classes: (string | false | null | undefined)[]) => classes.filter(Boolean).join(' ')
