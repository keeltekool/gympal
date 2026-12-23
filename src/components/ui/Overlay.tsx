'use client'

import { useEffect, useId, useImperativeHandle, useRef, type ReactNode, type Ref } from 'react'
import { ActionBar } from '@/components/shell/ActionBar'
import { TopBar } from '@/components/shell/TopBar'
import { cn } from '@/lib/cn'
import { openModal, ownEvent, useBackdropClose } from './useBackdropClose'

export type OverlayHandle = { close: () => void }

/**
 * A full-screen view over a page (the routine builder, the exercise detail): the frame of a screen (TopBar, content,
 * ActionBar) drawn as a modal dialog, so the page under it is locked (globals.css) and cannot move. From lg a centred
 * dialog. Back, Escape, the phone's gesture and a tap beside the dialog all call `onBack`, which by default closes;
 * a view with a draft passes its own (it asks first) and closes through `ref.close()`. `onClosed` fires once the
 * dialog has closed and focus is back on the opener. The title may be long (an exercise's name): it wraps.
 * `children` are placed in a column; put scrolling content in an OverlayBody.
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
    if (dialog.current && !dialog.current.open) openModal(dialog.current)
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
 * The scrolling part of an Overlay. Two side by side from lg (the builder) each scroll on their own. `head` stays above
 * the scroller (the library's tabs from lg), so it never scrolls away with the content; the list's own room above and
 * under it is inside the scroller, so its rows go all the way to the bars.
 */
export function OverlayBody({ head, className, children, ...props }: { head?: ReactNode; className?: string; children: ReactNode; 'aria-label'?: string; role?: string }) {
  const scroller = 'min-h-0 flex-1 overflow-y-auto overscroll-contain'
  if (!head) return <div className={cn(scroller, className)} {...props}>{children}</div>
  return (
    <div className={cn('flex min-h-0 flex-1 flex-col', className)} {...props}>
      {head}
      <div className={cn(scroller, 'pb-3 max-lg:pt-3')}>{children}</div>
    </div>
  )
}
