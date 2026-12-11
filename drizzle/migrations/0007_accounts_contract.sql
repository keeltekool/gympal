-- Spec update 5 (§5.1): CONTRACT step of 0005, run after the new code is live and proven on production (plan Task
-- 3.6). Rows the old code wrote between 0005 and the deploy carry clerk_user_id but no account_id: they get their
-- account first, then account_id becomes NOT NULL and the old column, its indexes and the old code's view go.

-- A session the old code started in between is invisible to the new code, which may have started another for the same
-- person: close it at its planned length (as the 3-hour rule would), so one running session per account still holds
UPDATE workout_sessions SET completed_at = started_at + make_interval(mins => duration), actual_duration = duration * 60
WHERE account_id IS NULL AND completed_at IS NULL;

-- A person the old code wrote for in between, with no account yet
INSERT INTO accounts (clerk_user_id)
SELECT clerk_user_id FROM workout_sessions WHERE account_id IS NULL AND clerk_user_id IS NOT NULL
UNION SELECT clerk_user_id FROM vault_workouts WHERE account_id IS NULL AND clerk_user_id IS NOT NULL
ON CONFLICT (clerk_user_id) DO NOTHING;
UPDATE workout_sessions s SET account_id = a.id FROM accounts a WHERE s.account_id IS NULL AND a.clerk_user_id = s.clerk_user_id;
UPDATE vault_workouts v SET account_id = a.id FROM accounts a WHERE v.account_id IS NULL AND a.clerk_user_id = v.clerk_user_id;

ALTER TABLE workout_sessions ALTER COLUMN account_id SET NOT NULL;
ALTER TABLE vault_workouts ALTER COLUMN account_id SET NOT NULL;

-- The old login pointer and the two indexes built on it (dropped with the column)
ALTER TABLE workout_sessions DROP COLUMN clerk_user_id;
ALTER TABLE vault_workouts DROP COLUMN clerk_user_id;
DROP VIEW user_settings;
