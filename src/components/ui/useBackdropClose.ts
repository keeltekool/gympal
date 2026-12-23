import { useRef, type MouseEvent, type PointerEvent, type RefObject, type SyntheticEvent } from 'react'

/**
 * Opens a modal with the focus on the dialog itself, not on its first button: showModal() focuses that one, and Safari
 * then draws the keyboard ring round it though it was a tap (a red circle on the back arrow, 23 Dec 2026). The keyboard's
 * first Tab goes to the first control, ring and all.
 */
export function openModal(dialog: HTMLDialogElement) {
  dialog.tabIndex = -1
  dialog.showModal()
  dialog.focus()
}

/**
 * A press and release on a modal <dialog>'s backdrop closes it; a drag that starts inside and ends on the backdrop does
 * not. Spread the result on the <dialog> (its own box must be filled by its content, so only the backdrop targets it).
 */
export function useBackdropClose(ref: RefObject<HTMLDialogElement | null>, close: () => void) {
  const pressed = useRef(false)
  return {
    onPointerDown: (e: PointerEvent) => { pressed.current = e.target === ref.current },
    onClick: (e: MouseEvent) => { if (e.target === ref.current && pressed.current) close() },
  }
}

/**
 * React runs a dialog's close and cancel handlers up the component tree, so a Sheet inside an Overlay would close the
 * Overlay too. A dialog acts only on its own events.
 */
export const ownEvent = (e: SyntheticEvent) => e.target === e.currentTarget
