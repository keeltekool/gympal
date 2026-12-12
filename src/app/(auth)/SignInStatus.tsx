'use client'

import { useSyncExternalStore } from 'react'
import { StatusLine } from '@/components/shell/StatusLine'
import { DELETED, useOpenOnce } from '@/lib/use-open-once'

let deleted: boolean | undefined
/** Whether this page load follows a delete: the flag Settings left in the tab, read and removed once, so a reload does
 *  not bring the line back. Not the address: Clerk puts its sign-in address back after a sign-out (measured at Gate 6). */
function afterDelete() {
  if (deleted === undefined) {
    try {
      deleted = sessionStorage.getItem(DELETED) === '1'
      sessionStorage.removeItem(DELETED)
    } catch {
      deleted = false
    }
  }
  return deleted
}
const never = () => () => {}

/**
 * The one line above the sign-in card. After a delete (spec 4.7): `Your account is deleted.`, once. On the way to sign
 * in again before a delete (`?again=delete`, plan Task 2.2): for as long as the address says so, as Clerk needs that
 * address's `redirect_url` to send the person back to the sheet.
 */
export function SignInStatus() {
  const [again] = useOpenOnce('again', 'delete')
  if (useSyncExternalStore(never, afterDelete, () => false)) return <StatusLine>Your account is deleted.</StatusLine>
  if (again) return <StatusLine>Sign in again to delete your account.</StatusLine>
  return null
}
