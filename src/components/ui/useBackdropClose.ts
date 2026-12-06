import { useRef, type MouseEvent, type PointerEvent, type RefObject } from 'react'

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
