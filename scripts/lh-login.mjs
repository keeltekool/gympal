// Signs the Clerk test user in for the Lighthouse check (CLAUDE.md §10 Finish), never the owner:
// node ~/.claude/scripts/lighthouse-check.mjs <base> --login scripts/lh-login.mjs /train /progress /exercises /vault /settings
import { join } from 'node:path'
import { signIn } from './test-user.mjs'

process.loadEnvFile(join(import.meta.dirname, '../.env.local'))

export default async function login(page, base) {
  await signIn(page, base)
  await page.goto(`${base}/train`)
  await page.getByRole('button', { name: 'Start session' }).waitFor()
}
