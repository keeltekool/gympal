// Applies drizzle/migrations/*.sql in name order, each once and inside one transaction (never drizzle-kit
// push on data: global STACK.md). Applied files are listed in schema_migrations.
// Usage: node scripts/migrate.mjs   (the owner role: DATABASE_OWNER_URL from the environment or .env.local; the app's
// DATABASE_URL is gympal_app, which row-level security binds and which may not change the schema)
import { readdirSync, readFileSync } from 'node:fs'
import { join } from 'node:path'
import { Pool } from '@neondatabase/serverless'

process.loadEnvFile(join(import.meta.dirname, '../.env.local'))
if (!process.env.DATABASE_OWNER_URL) throw new Error('DATABASE_OWNER_URL is not set')
const dir = join(import.meta.dirname, '../drizzle/migrations')
const pool = new Pool({ connectionString: process.env.DATABASE_OWNER_URL })
const client = await pool.connect()
try {
  await client.query('CREATE TABLE IF NOT EXISTS schema_migrations (name text PRIMARY KEY, applied_at timestamptz NOT NULL DEFAULT now())')
  const applied = new Set((await client.query('SELECT name FROM schema_migrations')).rows.map((r) => r.name))
  for (const name of readdirSync(dir).filter((f) => f.endsWith('.sql')).sort()) {
    if (applied.has(name)) continue
    await client.query('BEGIN')
    try {
      await client.query(readFileSync(join(dir, name), 'utf8'))
      await client.query('INSERT INTO schema_migrations (name) VALUES ($1)', [name])
      await client.query('COMMIT')
      console.log(`applied ${name}`)
    } catch (e) {
      await client.query('ROLLBACK')
      throw new Error(`${name}: ${e.message}`)
    }
  }
} finally {
  client.release()
  await pool.end()
}
