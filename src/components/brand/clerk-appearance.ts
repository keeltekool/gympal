import type { ComponentProps } from 'react'
import type { ClerkProvider } from '@clerk/nextjs'

/**
 * Clerk's sign-in card in the app's colours, font and corners (spec 4.1), set once on ClerkProvider. The card is
 * flush (no border, shadow or padding of its own) because the auth layout puts it in a white tile under the app's
 * logo; the development instance stays (spec §7), so its badge is switched off.
 */
export const clerkAppearance: ComponentProps<typeof ClerkProvider>['appearance'] = {
  options: {
    unsafe_disableDevelopmentModeWarnings: true,
    elevation: 'flush',
    logoPlacement: 'none',
    socialButtonsVariant: 'blockButton',
  },
  variables: {
    colorPrimary: 'var(--color-brand)',
    colorPrimaryForeground: 'var(--color-on-brand)',
    colorDanger: 'var(--color-danger)',
    colorForeground: 'var(--color-ink)',
    colorMutedForeground: 'var(--color-muted)',
    colorBackground: 'var(--color-surface)',
    colorInput: 'var(--color-surface)',
    colorInputForeground: 'var(--color-ink)',
    colorBorder: 'var(--color-line)',
    fontFamily: 'var(--font-sans)',
    fontFamilyButtons: 'var(--font-sans)',
    fontSize: 'var(--text-body)',
    fontWeight: { normal: 400, medium: 700, semibold: 700, bold: 700 },
    borderRadius: 'var(--radius-field)',
  },
  elements: {
    // The card takes the tile's width (Clerk's own is a fixed 25rem, wider than a phone's tile)
    rootBox: { width: '100%' },
    cardBox: { width: '100%', maxWidth: '100%' },
    // The app's secondary control on a tile: round, 44 px tall, a sunken fill, no shadow (Clerk's own shadow rule for
    // the button is more specific than this one, hence !important)
    socialButtonsBlockButton: {
      height: '2.75rem',
      borderRadius: 'var(--radius-control)',
      color: 'var(--color-navy)',
      backgroundColor: 'var(--color-sunken)',
      boxShadow: 'none !important',
      '&:hover': { backgroundColor: 'var(--color-sunken-pressed)' },
    },
  },
}

/** The sign-in card on the way to delete: no Sign up link (finish review R3). An element style, as Clerk's own rules
 *  outrank a Tailwind class. */
export const clerkTripAppearance: ComponentProps<typeof ClerkProvider>['appearance'] = {
  elements: { footerAction: { display: 'none' } },
}
