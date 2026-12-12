// After a delete, the sign-in page says so once (spec 4.7). A flag in the tab, not the address: Clerk puts its own
// sign-in address back after a sign-out, so a parameter came back on a reload (measured at Gate 6).
const KEY = 'gympal.deleted'

/** Set just before the sign-out that follows a delete. No storage: sign-in shows no line. */
export function markDeleted() {
  try {
    sessionStorage.setItem(KEY, '1')
  } catch {}
}

let deleted: boolean | undefined
/** Whether this page load follows a delete: read and removed on the first call, the same answer for the page's life. */
export function takeDeleted() {
  if (deleted === undefined) {
    try {
      deleted = sessionStorage.getItem(KEY) === '1'
      sessionStorage.removeItem(KEY)
    } catch {
      deleted = false
    }
  }
  return deleted
}
