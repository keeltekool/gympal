// The app's database role, made once per database (Spec update 5, tenet 25; plan Task 2.1 and 3.3): LOGIN, no
// BYPASSRLS, no role memberships. Neon's console, API and CLI make roles inside neon_superuser (BYPASSRLS), so this
// one is made by SQL as the owner. The app's pooled connection string goes into the env file given, never to the
// screen. Run before migration 0006 (it grants to this role).
// Usage: node scripts/app-role.mjs <env-file> [KEY=DATABASE_URL] [--rotate]   (owner connection: DATABASE_OWNER_URL)
import { randomBytes } from 'node:crypto'
import { existsSync, readFileSync, writeFileSync } from 'node:fs'
import { join } from 'node:path'
import { Pool } from '@neondatabase/serverless'

const ROLE = 'gympal_app'
const args = process.argv.slice(2)
const rotate = args.includes('--rotate')
const [file, key = 'DATABASE_URL'] = args.filter((a) => !a.startsWith('--'))
if (!file) throw new Error('Usage: node scripts/app-role.mjs <env-file> [KEY] [--rotate]')
if (!process.env.DATABASE_OWNER_URL) process.loadEnvFile(join(import.meta.dirname, '../.env.local'))
const ownerUrl = process.env.DATABASE_OWNER_URL
if (!ownerUrl) throw new Error('DATABASE_OWNER_URL is not set')

const pool = new Pool({ connectionString: ownerUrl })
try {
  const [existing] = (await pool.query('SELECT 1 FROM pg_roles WHERE rolname = $1', [ROLE])).rows
  if (existing && !rotate) throw new Error(`${ROLE} exists: pass --rotate to set a new password (the deployed app needs the new URL at once)`)
  const password = randomBytes(24).toString('hex') // hex: nothing to escape in SQL or a URL
  await pool.query(`${existing ? 'ALTER' : 'CREATE'} ROLE ${ROLE} WITH LOGIN NOSUPERUSER NOBYPASSRLS NOCREATEDB NOCREATEROLE PASSWORD '${password}'`)
  const [role] = (await pool.query('SELECT rolsuper, rolbypassrls FROM pg_roles WHERE rolname = $1', [ROLE])).rows
  const memberOf = (await pool.query('SELECT r.rolname FROM pg_auth_members m JOIN pg_roles r ON r.oid = m.roleid JOIN pg_roles u ON u.oid = m.member WHERE u.rolname = $1', [ROLE])).rows
  if (role.rolsuper || role.rolbypassrls || memberOf.length) throw new Error(`${ROLE} can bypass row-level security: ${JSON.stringify({ role, memberOf })}`)

  const url = new URL(ownerUrl)
  url.username = ROLE
  url.password = password
  if (!url.hostname.split('.')[0].endsWith('-pooler')) url.hostname = url.hostname.replace(/^([^.]+)/, '$1-pooler')
  const lines = existsSync(file) ? readFileSync(file, 'utf8').split(/\r?\n/).filter((l) => !l.startsWith(`${key}=`)) : []
  while (lines.length && !lines.at(-1)) lines.pop()
  writeFileSync(file, [...lines, `${key}=${url}`, ''].join('\n'))
  console.log(`${existing ? 'rotated' : 'created'} ${ROLE} (no BYPASSRLS, no memberships); ${key} written to ${file}`)
} finally {
  await pool.end()
}
