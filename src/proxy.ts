import { clerkMiddleware, createRouteMatcher } from '@clerk/nextjs/server'

const isPublicRoute = createRouteMatcher(['/sign-in(.*)', '/sign-up(.*)'])
// API routes answer 401 themselves (requireAccount). protect() would answer an API call 404, which the phone cannot tell
// from "that session is gone" and would drop queued ticks after Clerk's one-minute token lapsed (Gate 1 review C1).
const isApi = createRouteMatcher(['/api(.*)'])

export default clerkMiddleware(async (auth, req) => {
  if (!isPublicRoute(req) && !isApi(req)) await auth.protect()
})

export const config = {
  matcher: [
    '/((?!_next|[^?]*\\.(?:html?|css|js(?!on)|json|jpe?g|webp|png|gif|svg|ttf|woff2?|ico|csv|docx?|xlsx?|zip|webmanifest)).*)',
    '/(api|trpc)(.*)',
  ],
}
