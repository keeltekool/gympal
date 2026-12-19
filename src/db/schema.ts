// Mirrors the database. Schema changes are SQL files in drizzle/migrations applied by scripts/migrate.mjs;
// never drizzle-kit push (it would drop what this file does not list).
import { sql } from 'drizzle-orm'
import { pgTable, text, integer, timestamp, boolean, json, jsonb, uuid, date, index, uniqueIndex, check, type AnyPgColumn } from 'drizzle-orm/pg-core'
import type { Station } from '@/lib/gyms/stations'

/** A gym's photo: its file under public/gyms/<slug>/ and its alt text. */
export type Photo = { file: string; alt: string }

/** Every gym in the app (Spec update 5, §5.1, migration 0008): central, written only by migrations; the app reads. */
export const gyms = pgTable(
  'gyms',
  {
    id: uuid('id').primaryKey().defaultRandom(),
    slug: text('slug').notNull().unique(),
    /** generic: Other gym, a blank view with the Medium stations behind it */
    kind: text('kind', { enum: ['real', 'generic'] }).notNull(),
    brand: text('brand'),
    name: text('name').notNull(),
    rowLine: text('row_line'),
    placeLine: text('place_line'),
    about: text('about'),
    gettingIn: text('getting_in').array().notNull().default(sql`'{}'`),
    phone: text('phone'),
    phoneHours: text('phone_hours'),
    email: text('email'),
    hero: jsonb('hero').$type<Photo>(),
    areas: jsonb('areas').$type<{ heading: string; text: string; photos: Photo[] }[]>().notNull().default(sql`'[]'`),
    stations: text('stations').array().$type<Station[]>().notNull(),
    sort: integer('sort').notNull().default(0),
    createdAt: timestamp('created_at').defaultNow().notNull(),
    updatedAt: timestamp('updated_at').defaultNow().notNull(),
  },
  (t) => [check('gyms_kind_check', sql`${t.kind} IN ('real', 'generic')`)],
)

/** One row per person (Spec update 5, §5.1; was user_settings): the login's pointer and the settings. Every row of
 *  personal data links here and goes with it (on delete cascade). */
export const accounts = pgTable(
  'accounts',
  {
    id: uuid('id').primaryKey().defaultRandom(),
    clerkUserId: text('clerk_user_id').notNull().unique(),
    defaultDuration: integer('default_duration').notNull().default(45),
    membershipStart: date('membership_start', { mode: 'string' }),
    membershipMonths: integer('membership_months'),
    membershipPriceCents: integer('membership_price_cents'),
    defaultSets: integer('default_sets').notNull().default(3),
    defaultVaultId: uuid('default_vault_id').references((): AnyPgColumn => vaultWorkouts.id, { onDelete: 'set null' }),
    /** The selected gym (0008); empty → Where do you train? */
    gymId: uuid('gym_id').references(() => gyms.id, { onDelete: 'set null' }),
    createdAt: timestamp('created_at').defaultNow().notNull(),
    updatedAt: timestamp('updated_at').defaultNow().notNull(),
  },
  (t) => [
    check('accounts_membership_months_check', sql`${t.membershipMonths} BETWEEN 1 AND 24`),
    check('accounts_membership_price_check', sql`${t.membershipPriceCents} BETWEEN 0 AND 999999`),
    check('accounts_default_sets_check', sql`${t.defaultSets} BETWEEN 1 AND 3`),
    index('accounts_gym_idx').on(t.gymId),
  ],
)

const owner = () => uuid('account_id').notNull().references(() => accounts.id, { onDelete: 'cascade' })

export const workoutSessions = pgTable(
  'workout_sessions',
  {
    id: uuid('id').primaryKey().defaultRandom(),
    accountId: owner(),
    duration: integer('duration').notNull(),
    actualDuration: integer('actual_duration'),
    startedAt: timestamp('started_at', { withTimezone: true }).defaultNow().notNull(),
    completedAt: timestamp('completed_at', { withTimezone: true }),
    exerciseCount: integer('exercise_count').notNull(),
    completedCount: integer('completed_count').notNull().default(0),
    source: text('source', { enum: ['workout', 'manual'] }).notNull().default('workout'),
    title: text('title'),
    /** Spec update 6 (0009): the focus a generated session draws from, or a routine's derived one; null before it and for hand-added visits */
    focus: text('focus', { enum: ['full-body', 'upper', 'lower', 'kettlebell'] }),
  },
  (t) => [
    index('workout_sessions_account_started_idx').on(t.accountId, t.startedAt),
    uniqueIndex('workout_sessions_account_one_running_idx').on(t.accountId).where(sql`completed_at IS NULL`),
    check('workout_sessions_source_check', sql`${t.source} IN ('workout', 'manual')`),
    check('workout_sessions_focus_check', sql`${t.focus} IN ('full-body', 'upper', 'lower', 'kettlebell')`),
  ],
)

export const workoutExercises = pgTable(
  'workout_exercises',
  {
    id: uuid('id').primaryKey().defaultRandom(),
    sessionId: uuid('session_id').notNull().references(() => workoutSessions.id, { onDelete: 'cascade' }),
    exerciseName: text('exercise_name').notNull(),
    movementPattern: text('movement_pattern'),
    tier: text('tier'),
    sets: integer('sets'),
    reps: integer('reps'),
    minutes: integer('minutes'),
    orderIndex: integer('order_index').notNull(),
    completed: boolean('completed').notNull().default(false),
    completedAt: timestamp('completed_at'),
  },
  (t) => [
    index('workout_exercises_session_idx').on(t.sessionId),
    check('workout_exercises_minutes_check', sql`${t.minutes} BETWEEN 5 AND 45`),
    check('workout_exercises_amount_check', sql`(${t.minutes} IS NULL AND ${t.sets} IS NOT NULL AND ${t.reps} IS NOT NULL) OR (${t.minutes} IS NOT NULL AND ${t.sets} IS NULL AND ${t.reps} IS NULL)`),
  ],
)

export const vaultWorkouts = pgTable(
  'vault_workouts',
  {
    id: uuid('id').primaryKey().defaultRandom(),
    accountId: owner(),
    name: text('name').notNull(),
    duration: integer('duration').notNull(),
    exercises: json('exercises').notNull(),
    custom: boolean('custom').notNull().default(false),
    /** The Vault's list (Spec update 3): automatic (Create automatically, Save to Vault) or manual. Editing keeps it */
    origin: text('origin', { enum: ['manual', 'automatic'] }).notNull().default('manual'),
    createdAt: timestamp('created_at').defaultNow().notNull(),
  },
  (t) => [index('vault_workouts_account_idx').on(t.accountId), check('vault_workouts_origin_check', sql`${t.origin} IN ('manual', 'automatic')`)],
)
