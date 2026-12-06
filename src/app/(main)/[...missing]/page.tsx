import { notFound } from 'next/navigation'

/** Any address that is no page of the app answers 404 with the app's own not-found page (in this root layout). */
export default function Missing() {
  notFound()
}
