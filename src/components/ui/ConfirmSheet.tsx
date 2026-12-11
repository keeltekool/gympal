'use client'

import { Button } from './Button'
import { ErrorLine } from './ErrorLine'
import { Sheet } from './Sheet'

/**
 * A question before something that cannot be undone (Discard this routine?, Delete your account?). The one shape for
 * every question in the app: the Sheet, the question as its title, an optional line saying what goes, then the two
 * 56 px buttons stacked, the answer that goes ahead on top. `working` is the top button's label while the answer runs:
 * both buttons are off and the sheet cannot be closed until it ends. `error` is the failed answer's line, under them.
 */
export function ConfirmSheet({ open, title, line, confirm, cancel, working, error, onConfirm, onCancel }: {
  open: boolean
  title: string
  line?: string
  confirm: string
  cancel: string
  working?: string
  error?: string
  onConfirm: () => void
  onCancel: () => void
}) {
  return (
    <Sheet open={open} onClose={onCancel} title={title} dismissible={!working}>
      {line && <p className="mt-2 text-body text-muted">{line}</p>}
      <div className="mt-6 grid gap-2">
        <Button size="lg" full disabled={Boolean(working)} onClick={onConfirm}>{working ?? confirm}</Button>
        <Button variant="secondary" size="lg" full disabled={Boolean(working)} onClick={onCancel}>{cancel}</Button>
      </div>
      {error && <ErrorLine className="mt-3">{error}</ErrorLine>}
    </Sheet>
  )
}
