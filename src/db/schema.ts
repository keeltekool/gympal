// Mirrors the database. Schema changes are SQL files in drizzle/migrations applied by scripts/migrate.mjs;
// never drizzle-kit push (it would drop what this file does not list).
import { sql } from 'drizzle-orm'
import { pgTable, text, integer, timestamp, boolean, json, uuid, date, index, uniqueIndex, check } from 'drizzle-orm/pg-core'

export const userSettings = pgTable(
  'user_settings',
  {
    id: uuid('id').primaryKey().defaultRandom(),
    clerkUserId: text('clerk_user_id').notNull().unique(),
    defaultDuration: integer('default_duration').notNull().default(45),
    membershipStart: date('membership_start', { mode: 'string' }),
    membershipMonths: integer('membership_months'),
    membershipPriceCents: integer('membership_price_cents'),
    createdAt: timestamp('created_at').defaultNow().notNull(),
    updatedAt: timestamp('updated_at').defaultNow().notNull(),
  },
  (t) => [
    check('user_settings_membership_months_check', sql`${t.membershipMonths} BETWEEN 1 AND 24`),
    check('user_settings_membership_price_check', sql`${t.membershipPriceCents} BETWEEN 0 AND 999999`),
  ],
)

export const workoutSessions = pgTable(
  'workout_sessions',
  {
    id: uuid('id').primaryKey().defaultRandom(),
    clerkUserId: text('clerk_user_id').notNull(),
    duration: integer('duration').notNull(),
    actualDuration: integer('actual_duration'),
    startedAt: timestamp('started_at', { withTimezone: true }).defaultNow().notNull(),
    completedAt: timestamp('completed_at', { withTimezone: true }),
    exerciseCount: integer('exercise_count').notNull(),
    completedCount: integer('completed_count').notNull().default(0),
    source: text('source', { enum: ['workout', 'manual'] }).notNull().default('workout'),
    title: text('title'),
  },
  (t) => [
    index('workout_sessions_user_started_idx').on(t.clerkUserId, t.startedAt),
    uniqueIndex('workout_sessions_one_running_idx').on(t.clerkUserId).where(sql`completed_at IS NULL`),
    check('workout_sessions_source_check', sql`${t.source} IN ('workout', 'manual')`),
  ],
)

export const workoutExercises = pgTable(
  'workout_exercises',
  {
    id: uuid('id').primaryKey().defaultRandom(),
    sessionId: uuid('session_id').notNull().references(() => workoutSessions.id, { onDelete: 'cascade' }),
    exerciseName: text('exercise_name').notNull(),
    movementPattern: text('movement_pattern').notNull(),
    tier: text('tier').notNull(),
    sets: integer('sets').notNull(),
    reps: integer('reps').notNull(),
    orderIndex: integer('order_index').notNull(),
    completed: boolean('completed').notNull().default(false),
    completedAt: timestamp('completed_at'),
  },
  (t) => [index('workout_exercises_session_idx').on(t.sessionId)],
)

export const vaultWorkouts = pgTable('vault_workouts', {
  id: uuid('id').primaryKey().defaultRandom(),
  clerkUserId: text('clerk_user_id').notNull(),
  name: text('name').notNull(),
  duration: integer('duration').notNull(),
  exercises: json('exercises').notNull(),
  createdAt: timestamp('created_at').defaultNow().notNull(),
})
