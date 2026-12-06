-- GymPal 24/7 (spec §5): membership in settings, time zone aware session times, session source and title.
-- Existing started_at / completed_at values were written as UTC, so they convert as UTC.

ALTER TABLE user_settings
  ADD COLUMN membership_start date,
  ADD COLUMN membership_months integer CONSTRAINT user_settings_membership_months_check CHECK (membership_months BETWEEN 1 AND 24),
  ADD COLUMN membership_price_cents integer CONSTRAINT user_settings_membership_price_check CHECK (membership_price_cents BETWEEN 0 AND 999999);

ALTER TABLE workout_sessions
  ALTER COLUMN started_at TYPE timestamptz USING started_at AT TIME ZONE 'UTC',
  ALTER COLUMN completed_at TYPE timestamptz USING completed_at AT TIME ZONE 'UTC',
  ADD COLUMN source text NOT NULL DEFAULT 'workout' CONSTRAINT workout_sessions_source_check CHECK (source IN ('workout', 'manual')),
  ADD COLUMN title text;

-- Visit and month queries read by user and start time.
CREATE INDEX workout_sessions_user_started_idx ON workout_sessions (clerk_user_id, started_at);

-- At most one running session per user: a double tap on START or a second device gets the running one.
CREATE UNIQUE INDEX workout_sessions_one_running_idx ON workout_sessions (clerk_user_id) WHERE completed_at IS NULL;
