'use client'

import type { ReactNode } from 'react'
import { Button } from './Button'
import { ErrorLine } from './ErrorLine'
import { Sheet } from './Sheet'

/**
 * A question before something that cannot be undone (Discard this routine?). The one shape for every question in the
 * app: the Sheet, the question as its title, an optional line, then the two 56 px buttons stacked, the answer that
 * goes ahead on top. `busy` keeps it open and disables both while the action runs.
 */
export function ConfirmSheet({ open, title, text, confirm, cancel, busy = false, error, onConfirm, onCancel }: {
  open: boolean
  title: string
  text?: ReactNode
  confirm: string
  cancel: string
  busy?: boolean
  error?: ReactNode
  onConfirm: () => void
  onCancel: () => void
}) {
  return (
    <Sheet open={open} onClose={onCancel} dismissible={!busy} title={title}>
      {text && <p className="mt-2 text-body text-muted">{text}</p>}
      {error && <ErrorLine className="mt-3">{error}</ErrorLine>}
      <div className="mt-6 grid gap-2">
        <Button size="lg" full disabled={busy} onClick={onConfirm}>{confirm}</Button>
        <Button variant="secondary" size="lg" full disabled={busy} onClick={onCancel}>{cancel}</Button>
      </div>
    </Sheet>
  )
}
