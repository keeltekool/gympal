'use client'

import { useSyncExternalStore } from 'react'
import { StatusLine } from '@/components/shell/StatusLine'
import { takeDeleted } from '@/lib/deleted-once'
import { useOpenOnce } from '@/lib/use-open-once'

const unchanging = () => () => {}

/**
 * The one line above the sign-in card. After a delete (spec 4.7): `Your account is deleted.`, once. On the way to sign
 * in again before a delete (`?again=delete`, plan Task 2.2): for as long as the address says so, as Clerk needs that
 * address's `redirect_url` to send the person back to the sheet.
 */
export function SignInStatus() {
  const [again] = useOpenOnce('again', 'delete')
  const deleted = useSyncExternalStore(unchanging, takeDeleted, () => false) // no storage on the server
  if (deleted) return <StatusLine>Your account is deleted.</StatusLine>
  if (again) return <StatusLine>Sign in again to delete your account.</StatusLine>
  return null
}
