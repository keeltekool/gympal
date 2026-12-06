-- Ticks, shuffles, the exercise list and the cascade on delete all find a session's exercises by session_id;
-- Postgres does not index a foreign key by itself.
CREATE INDEX workout_exercises_session_idx ON workout_exercises (session_id);
