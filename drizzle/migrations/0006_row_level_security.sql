-- Spec update 5, tenet 25 (spike S1, plan Task 2.1): the database guards the border too. The app connects as
-- gympal_app (no BYPASSRLS; made once per database by scripts/app-role.mjs, its password never in git) and every
-- transaction first sets the verified account (src/db/index.ts): app.account_id, or app.clerk_user_id while it
-- resolves the account. A statement without the setting sees and writes nothing. The owner role (migrations, the
-- suite's setup) bypasses this as table owner.
-- nullif: once a pooled connection has seen the setting, an unset value reads '' rather than NULL, and ''::uuid fails.

GRANT USAGE ON SCHEMA public TO gympal_app;
GRANT SELECT, INSERT, UPDATE, DELETE ON accounts, workout_sessions, workout_exercises, vault_workouts TO gympal_app;

ALTER TABLE accounts ENABLE ROW LEVEL SECURITY;
ALTER TABLE workout_sessions ENABLE ROW LEVEL SECURITY;
ALTER TABLE workout_exercises ENABLE ROW LEVEL SECURITY;
ALTER TABLE vault_workouts ENABLE ROW LEVEL SECURITY;

CREATE POLICY accounts_own ON accounts TO gympal_app
  USING (id = nullif(current_setting('app.account_id', true), '')::uuid
         OR clerk_user_id = nullif(current_setting('app.clerk_user_id', true), ''))
  WITH CHECK (id = nullif(current_setting('app.account_id', true), '')::uuid
              OR clerk_user_id = nullif(current_setting('app.clerk_user_id', true), ''));

CREATE POLICY workout_sessions_own ON workout_sessions TO gympal_app
  USING (account_id = nullif(current_setting('app.account_id', true), '')::uuid)
  WITH CHECK (account_id = nullif(current_setting('app.account_id', true), '')::uuid);

-- Through its session: the subquery itself sees only the account's own sessions
CREATE POLICY workout_exercises_own ON workout_exercises TO gympal_app
  USING (EXISTS (SELECT 1 FROM workout_sessions s WHERE s.id = session_id))
  WITH CHECK (EXISTS (SELECT 1 FROM workout_sessions s WHERE s.id = session_id));

CREATE POLICY vault_workouts_own ON vault_workouts TO gympal_app
  USING (account_id = nullif(current_setting('app.account_id', true), '')::uuid)
  WITH CHECK (account_id = nullif(current_setting('app.account_id', true), '')::uuid);
