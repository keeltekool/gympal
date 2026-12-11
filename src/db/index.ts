// The app's one way into the database (Spec update 5, tenets 24 and 25; plan Task 2.1). It connects as gympal_app,
// which row-level security binds to one account per transaction: every call here runs its statements in one
// transaction (a neon-http batch) whose first statement sets the verified account. A statement awaited on its own,
// outside these helpers, runs with no account set and sees nothing. Scripts and the suite use the owner role instead.
import { neon } from '@neondatabase/serverless'
import { sql } from 'drizzle-orm'
import type { BatchItem, BatchResponse } from 'drizzle-orm/batch'
import { drizzle } from 'drizzle-orm/neon-http'
import * as schema from './schema'

export const db = drizzle(neon(process.env.DATABASE_URL!), { schema })

type Statements = readonly [BatchItem<'pg'>, ...BatchItem<'pg'>[]]

async function run<T extends Statements>(setting: 'app.account_id' | 'app.clerk_user_id', value: string, statements: T) {
  const [, ...results] = await db.batch([db.execute(sql`SELECT set_config(${setting}, ${value}, true)`), ...statements])
  return results as unknown as BatchResponse<T>
}

/** The statements, in order, in one transaction as this account. */
export const asAccount = <T extends Statements>(accountId: string, statements: T) => run('app.account_id', accountId, statements)

/** One statement as this account. */
export const oneAs = async <T extends BatchItem<'pg'>>(accountId: string, statement: T) => (await asAccount(accountId, [statement]))[0]

/** Serialises one account's writes until its transaction ends (two saves or adds at once make one row): a statement for a batch. */
export const lockAccount = (accountId: string) => db.execute(sql`SELECT pg_advisory_xact_lock(hashtext(${accountId}))`)

/** Only for resolving a signed-in Clerk user to their account (src/lib/account.ts): the accounts row by its login. */
export const asLogin = <T extends Statements>(clerkUserId: string, statements: T) => run('app.clerk_user_id', clerkUserId, statements)
