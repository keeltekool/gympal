-- Addendum 1 (spec A1.5): sets per exercise and the default workout in settings, routines built by hand in the Vault,
-- cardio rows by minutes in a session. Every existing row stays valid: new columns have defaults or are null, and every
-- existing exercise row has sets and reps and no minutes.

ALTER TABLE user_settings
  ADD COLUMN default_sets integer NOT NULL DEFAULT 3 CONSTRAINT user_settings_default_sets_check CHECK (default_sets BETWEEN 1 AND 3),
  -- No foreign key: a stale id (the workout deleted) falls back to the oldest workout in the app
  ADD COLUMN default_vault_id uuid;

-- true: built or edited in the builder (its sets follow Settings, its total is computed); false: saved from a session
ALTER TABLE vault_workouts ADD COLUMN custom boolean NOT NULL DEFAULT false;

-- A cardio row carries minutes; a strength row sets and reps. An exercise outside the generator's 36 has no pattern or tier.
ALTER TABLE workout_exercises
  ADD COLUMN minutes integer CONSTRAINT workout_exercises_minutes_check CHECK (minutes BETWEEN 5 AND 45),
  ALTER COLUMN sets DROP NOT NULL,
  ALTER COLUMN reps DROP NOT NULL,
  ALTER COLUMN movement_pattern DROP NOT NULL,
  ALTER COLUMN tier DROP NOT NULL;

ALTER TABLE workout_exercises ADD CONSTRAINT workout_exercises_amount_check
  CHECK ((minutes IS NULL AND sets IS NOT NULL AND reps IS NOT NULL) OR (minutes IS NOT NULL AND sets IS NULL AND reps IS NULL));
