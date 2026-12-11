// The owner's rows (his account's sessions, exercises, ticked rows, routines and settings) and the totals, read as the
// owner role: recorded before and after every production migration (plan, Global constraints). Prints one JSON line.
// Usage: node scripts/owner-counts.mjs   (DATABASE_OWNER_URL and CLERK_SECRET_KEY from .env.local)
import { join } from 'node:path'
import { Pool } from '@neondatabase/serverless'
process.loadEnvFile(join(import.meta.dirname, '../.env.local'))
const r = await fetch('https://api.clerk.com/v1/users?email_address=egertv@gmail.com', { headers: { authorization: `Bearer ${process.env.CLERK_SECRET_KEY}` } })
const [owner] = await r.json()
const p = new Pool({ connectionString: process.env.DATABASE_OWNER_URL })
const q = async (t, v) => (await p.query(t, v)).rows
const has = async (table, col) => (await q(`SELECT 1 FROM information_schema.columns WHERE table_name = $1 AND column_name = $2`, [table, col])).length > 0
const settingsTable = (await q(`SELECT 1 FROM information_schema.tables WHERE table_name = 'accounts' AND table_type = 'BASE TABLE'`)).length ? 'accounts' : 'user_settings'
// Rows by the owner's login before 0005, by his account after 0007, both in between (they must agree)
const byLogin = await has('workout_sessions', 'clerk_user_id')
const acct = settingsTable === 'accounts' ? (await q(`SELECT id FROM accounts WHERE clerk_user_id = $1`, [owner.id]))[0]?.id : null
const own = byLogin ? { col: 'clerk_user_id', val: owner.id } : { col: 'account_id', val: acct }
const [c] = await q(`SELECT
  (SELECT count(*)::int FROM workout_sessions WHERE ${own.col} = $1) AS sessions,
  (SELECT count(*)::int FROM workout_exercises e JOIN workout_sessions s ON s.id = e.session_id WHERE s.${own.col} = $1) AS exercises,
  (SELECT count(*)::int FROM workout_exercises e JOIN workout_sessions s ON s.id = e.session_id WHERE s.${own.col} = $1 AND e.completed) AS ticked,
  (SELECT count(*)::int FROM vault_workouts WHERE ${own.col} = $1) AS routines`, [own.val])
const [st] = await q(`SELECT default_duration, default_sets, default_vault_id IS NOT NULL AS has_default, membership_start::text, membership_months, membership_price_cents FROM ${settingsTable} WHERE clerk_user_id = $1`, [owner.id])
const linked = acct ? (await q(`SELECT (SELECT count(*)::int FROM workout_sessions WHERE account_id = $1) AS sessions, (SELECT count(*)::int FROM vault_workouts WHERE account_id = $1) AS routines`, [acct]))[0] : null
// The selected gym, from 0008 on (Spec update 5: the owner's move puts him on Keila Vesiveski)
const gym = acct && (await has('accounts', 'gym_id')) ? (await q(`SELECT g.slug FROM accounts a LEFT JOIN gyms g ON g.id = a.gym_id WHERE a.id = $1`, [acct]))[0].slug : undefined
const [tot] = await q(`SELECT (SELECT count(*)::int FROM workout_sessions) s, (SELECT count(*)::int FROM workout_exercises) e, (SELECT count(*)::int FROM vault_workouts) v, (SELECT count(*)::int FROM ${settingsTable}) a`)
console.log(JSON.stringify({ at: new Date().toISOString(), table: settingsTable, by: own.col, owner: c, settings: st, gym, linkedToAccount: linked, totals: tot }))
await p.end()
