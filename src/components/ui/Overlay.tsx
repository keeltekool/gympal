'use client'

import { useEffect, useId, useImperativeHandle, useRef, type ReactNode, type Ref } from 'react'
import { ActionBar } from '@/components/shell/ActionBar'
import { TopBar } from '@/components/shell/TopBar'
import { cn } from '@/lib/cn'
import { useBackdropClose } from './useBackdropClose'

export type OverlayHandle = { close: () => void }

/**
 * A full-screen view over a page (the routine builder, the exercise detail): the frame of a screen (TopBar, content,
 * ActionBar) drawn as a modal dialog, so the page under it is locked (globals.css) and cannot move. From lg a centred
 * dialog. Back, Escape, the phone's gesture and a tap beside the dialog all call `onBack`, which decides (an unsaved
 * draft asks first); `onClosed` fires once the dialog has closed and focus is back on the opener. `ref.close()` closes it.
 * `children` are placed in a column; put scrolling content in an OverlayBody.
 */
export function Overlay({ ref, title, back, action, bar, footer, wide = false, onBack, onClosed, children }: {
  ref?: Ref<OverlayHandle>
  title: string
  /** Shown when there is somewhere to go back to (always, so far) */
  back?: boolean
  action?: ReactNode
  bar?: ReactNode
  footer?: ReactNode
  /** lg: the builder's two columns */
  wide?: boolean
  onBack: () => void
  onClosed: () => void
  children: ReactNode
}) {
  const dialog = useRef<HTMLDialogElement>(null)
  const titleId = useId()
  const backdrop = useBackdropClose(dialog, onBack)
  useImperativeHandle(ref, () => ({ close: () => dialog.current?.close() }), [])

  useEffect(() => {
    if (!dialog.current?.open) dialog.current?.showModal()
  }, [])

  return (
    <dialog
      ref={dialog}
      onClose={onClosed}
      onCancel={(e) => {
        e.preventDefault() // Escape (and Android's Back) is Back
        onBack()
      }}
      aria-labelledby={titleId}
      {...backdrop}
      className={cn(
        'm-0 h-dvh max-h-none w-full max-w-none border-0 bg-ground p-0 text-ink backdrop:bg-backdrop lg:m-auto lg:rounded-sheet',
        wide ? 'lg:h-[min(90dvh,48rem)] lg:max-w-5xl' : 'lg:h-[min(90dvh,46rem)] lg:max-w-5xl',
      )}
    >
      <div className="flex h-full flex-col">
        <TopBar heading="h2" title={title} titleId={titleId} back={back === false ? undefined : { onClick: onBack }} action={action}>{bar}</TopBar>
        {children}
        {footer && <ActionBar>{footer}</ActionBar>}
      </div>
    </dialog>
  )
}

/** The scrolling part of an Overlay. Two side by side from lg (the builder) each scroll on their own. */
export function OverlayBody({ className, children, ...props }: { className?: string; children: ReactNode; 'aria-label'?: string; role?: string }) {
  return (
    <div className={cn('min-h-0 flex-1 overflow-y-auto overscroll-contain', className)} {...props}>
      {children}
    </div>
  )
}
