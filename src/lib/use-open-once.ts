import { useSearchParams } from 'next/navigation'

/** The tab's one-time flag from a delete to the sign-in page's line (spec 4.7). */
export const DELETED = 'gympal.deleted'

/**
 * A sheet a link opens once through the address (`/vault?open=new`, `/progress?day=…`): whether the address asks for
 * it (any value when `value` is left out), `done`, which takes the parameter out of the address when it closes, and
 * the parameter's value (null when absent).
 * Read from the address, never from a server prop: Back to the page later restores the server render made with the
 * parameter, but the address `done` rewrote, so the sheet stays closed (finish review, 7 Dec 2026).
 */
export function useOpenOnce(param: string, value?: string) {
  const got = useSearchParams().get(param)
  const open = value === undefined ? got !== null : got === value
  const done = () => {
    if (location.search) history.replaceState(null, '', location.pathname)
  }
  return [open, done, got] as const
}
