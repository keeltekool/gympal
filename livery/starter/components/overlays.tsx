'use client'

import { useEffect, useId, useImperativeHandle, useRef, type MouseEvent, type PointerEvent, type ReactNode, type Ref, type RefObject, type SyntheticEvent } from 'react'
import { Button } from './actions'
import { cn } from './cn'
import { ActionBar, TopBar } from './frame'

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

// ── Sheet ─────────────────────────────────────────────────────────────────────

/**
 * A bottom sheet on the phone, a centred dialog from md. Native <dialog>: showModal() traps focus, Escape closes, focus
 * returns to the opener; a tap on the backdrop closes it too. No movement, the backdrop only dims. `dismissible={false}`
 * keeps it open while an action must finish.
 */
export function Sheet({ open, onClose, title, dismissible = true, children }: {
  open: boolean
  onClose: () => void
  title: ReactNode
  dismissible?: boolean
  children: ReactNode
}) {
  const ref = useRef<HTMLDialogElement>(null)
  const backdrop = useBackdropClose(ref, () => { if (dismissible) onClose() })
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
      onClose={(e) => { if (ownEvent(e) && open) onClose() }}
      onCancel={(e) => { if (ownEvent(e) && !dismissible) e.preventDefault() }}
      {...backdrop}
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

/**
 * A question before something that cannot be undone. The one shape for every question: the Sheet, the question as its
 * title, then the two 56 px buttons stacked, the answer that goes ahead on top.
 */
export function ConfirmSheet({ open, title, confirm, cancel, onConfirm, onCancel }: {
  open: boolean
  title: string
  confirm: string
  cancel: string
  onConfirm: () => void
  onCancel: () => void
}) {
  return (
    <Sheet open={open} onClose={onCancel} title={title}>
      <div className="mt-6 grid gap-2">
        <Button size="lg" full onClick={onConfirm}>{confirm}</Button>
        <Button variant="secondary" size="lg" full onClick={onCancel}>{cancel}</Button>
      </div>
    </Sheet>
  )
}

// ── Overlay ───────────────────────────────────────────────────────────────────

export type OverlayHandle = { close: () => void }

/**
 * A full-screen view over a page: the frame of a screen (TopBar, content, ActionBar) drawn as a modal dialog, so the page
 * under it is locked (`body:has(dialog[open])` in the tokens file) and cannot move. From lg a centred dialog. Back,
 * Escape, the phone's gesture and a tap beside the dialog all call `onBack`, which by default closes; a view with a draft
 * passes its own (it asks first) and closes through `ref.close()`. `onClosed` fires once the dialog has closed and focus
 * is back on the opener. The title may be long: it wraps. Put scrolling content in an OverlayBody.
 */
export function Overlay({ ref, title, bar, barOn, footer, onBack, onClosed, children }: {
  ref?: Ref<OverlayHandle>
  title: string
  bar?: ReactNode
  barOn?: 'phone' | 'all'
  footer?: ReactNode
  onBack?: () => void
  onClosed: () => void
  children: ReactNode
}) {
  const dialog = useRef<HTMLDialogElement>(null)
  const titleId = useId()
  /** A nested dialog (a ConfirmSheet) closes first, so focus walks back through it to the opener instead of falling to <body>. */
  const close = () => {
    dialog.current?.querySelectorAll<HTMLDialogElement>('dialog[open]').forEach((d) => d.close())
    dialog.current?.close()
  }
  const back = onBack ?? close
  const backdrop = useBackdropClose(dialog, back)
  useImperativeHandle(ref, () => ({ close }), [])

  useEffect(() => {
    if (!dialog.current?.open) dialog.current?.showModal()
  }, [])

  return (
    <dialog
      ref={dialog}
      onClose={(e) => { if (ownEvent(e)) onClosed() }}
      onCancel={(e) => {
        if (!ownEvent(e)) return
        e.preventDefault() // Escape (and Android's Back) is Back
        back()
      }}
      aria-labelledby={titleId}
      {...backdrop}
      className="m-0 h-dvh max-h-none w-full max-w-none border-0 bg-ground p-0 text-ink backdrop:bg-backdrop lg:m-auto lg:h-[min(90dvh,48rem)] lg:max-w-5xl lg:rounded-sheet"
    >
      <div className="flex h-full flex-col">
        <TopBar heading="h2" wrapTitle title={title} titleId={titleId} back={{ onClick: back }} barOn={barOn}>{bar}</TopBar>
        {children}
        {footer && <ActionBar>{footer}</ActionBar>}
      </div>
    </dialog>
  )
}

/**
 * The scrolling part of an Overlay. Two side by side from lg each scroll on their own. `head` stays above the scroller
 * (a library's tabs from lg), so it never scrolls away with the content.
 */
export function OverlayBody({ head, className, children, ...props }: { head?: ReactNode; className?: string; children: ReactNode; 'aria-label'?: string; role?: string }) {
  const scroller = 'min-h-0 flex-1 overflow-y-auto overscroll-contain'
  if (!head) return <div className={cn(scroller, className)} {...props}>{children}</div>
  return (
    <div className={cn('flex min-h-0 flex-1 flex-col', className)} {...props}>
      {head}
      <div className={scroller}>{children}</div>
    </div>
  )
}
