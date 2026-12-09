'use client'

import { Button } from './Button'
import { Sheet } from './Sheet'

/**
 * A question before something that cannot be undone (Discard this routine?). The one shape for every question in the
 * app: the Sheet, the question as its title, then the two 56 px buttons stacked, the answer that goes ahead on top.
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
