-- Spec update 6 (§5.7, plan Task 2.2): EXPAND step. A session's focus: the one Train started it with, or derived from
-- a routine's exercises at start. Null for hand-added visits and sessions from before this update (read as Full body).
-- The columns the old code still writes (workout_exercises.movement_pattern, tier; accounts.default_duration) stay until
-- 0010, after the new code is live.
ALTER TABLE workout_sessions ADD COLUMN focus text
  CONSTRAINT workout_sessions_focus_check CHECK (focus IN ('full-body', 'upper', 'lower', 'kettlebell'));
