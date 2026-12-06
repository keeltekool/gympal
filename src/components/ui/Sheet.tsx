'use client'

import { useEffect, useId, useRef, type ReactNode } from 'react'

/**
 * A bottom sheet on the phone, a centred dialog from md. Native <dialog>: showModal() traps focus, Escape closes,
 * focus returns to the opener; a tap on the backdrop closes it too. No movement, the backdrop only dims.
 * `dismissible={false}` keeps it open while an action must finish (ending a session).
 */
export function Sheet({ open, onClose, title, dismissible = true, children }: {
  open: boolean
  onClose: () => void
  title: ReactNode
  dismissible?: boolean
  children: ReactNode
}) {
  const ref = useRef<HTMLDialogElement>(null)
  const pressedBackdrop = useRef(false)
  const titleId = useId()

  useEffect(() => {
    const dialog = ref.current
    if (!dialog) return
    if (open && !dialog.open) dialog.showModal()
    if (!open && dialog.open) dialog.close()
  }, [open])

  return (
    <dialog
      ref={ref}
      aria-labelledby={titleId}
      onClose={() => open && onClose()}
      onCancel={(e) => { if (!dismissible) e.preventDefault() }}
      onPointerDown={(e) => { pressedBackdrop.current = e.target === ref.current }}
      onClick={(e) => { if (e.target === ref.current && pressedBackdrop.current && dismissible) onClose() }}
      className="on-surface mx-0 mt-auto mb-0 w-full max-w-none border-0 bg-surface p-0 text-ink backdrop:bg-backdrop rounded-t-sheet md:m-auto md:max-w-md md:rounded-sheet"
    >
      {open && (
        <div className="safe-bottom px-5 pt-2 md:p-6">
          <div className="mx-auto mb-4 h-1 w-10 rounded-control bg-sunken-pressed md:hidden" aria-hidden="true" />
          <h2 id={titleId} className="text-title font-bold">{title}</h2>
          {children}
        </div>
      )}
    </dialog>
  )
}
