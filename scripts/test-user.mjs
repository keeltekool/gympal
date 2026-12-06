// The automated runs' own user in the Clerk development instance, so tests never touch the owner's visits.
// Sign-in: a one-time Backend API sign-in token redeemed in the page with the `ticket` strategy (what
// @clerk/testing does, without the package). Needs CLERK_SECRET_KEY.
// Clerk only redeems a token for a user with an email, and this instance has email switched off (Google
// only), so the user was set up once by hand: STACK.md, "Test user".
const API = 'https://api.clerk.com/v1'
const EXTERNAL_ID = 'gympal-check'

async function clerkApi(path, init = {}) {
  const res = await fetch(API + path, {
    ...init,
    headers: { authorization: `Bearer ${process.env.CLERK_SECRET_KEY}`, 'content-type': 'application/json' },
  })
  const body = await res.json()
  if (!res.ok) throw new Error(`Clerk ${init.method ?? 'GET'} ${path}: ${res.status} ${JSON.stringify(body).slice(0, 300)}`)
  return body
}

let cachedId
/** The test user's Clerk id. */
export async function testUserId() {
  if (cachedId) return cachedId
  const [user] = await clerkApi(`/users?external_id=${EXTERNAL_ID}`)
  if (!user) throw new Error(`No Clerk user with external_id ${EXTERNAL_ID}: set it up per STACK.md, "Test user"`)
  return (cachedId = user.id)
}

/** Signs the page in as the test user. */
export async function signIn(page, base) {
  const { token } = await clerkApi('/sign_in_tokens', {
    method: 'POST',
    body: JSON.stringify({ user_id: await testUserId(), expires_in_seconds: 300 }),
  })
  await page.goto(`${base}/sign-in`)
  await page.waitForFunction(() => window.Clerk?.loaded && window.Clerk.client)
  await page.evaluate(async (ticket) => {
    const res = await window.Clerk.client.signIn.create({ strategy: 'ticket', ticket })
    if (res.status !== 'complete') throw new Error(`ticket sign-in: ${res.status}`)
    await window.Clerk.setActive({ session: res.createdSessionId })
  }, token)
}
