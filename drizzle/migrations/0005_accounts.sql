-- Spec update 5 (§5.1): one account per person, everything hangs off it. EXPAND step: the live code keeps working
-- until the new code is deployed. It reads and writes user_settings (now a view over accounts) and clerk_user_id on
-- sessions and the vault (kept, now nullable, so the new code can stop writing it). 0007 contracts: it backfills
-- account_id for rows the old code wrote in between, makes it NOT NULL, drops clerk_user_id and the view.

-- One row per person: the settings row becomes the account
ALTER TABLE user_settings RENAME TO accounts;
ALTER TABLE accounts RENAME CONSTRAINT user_settings_pkey TO accounts_pkey;
ALTER TABLE accounts RENAME CONSTRAINT user_settings_clerk_user_id_unique TO accounts_clerk_user_id_unique;
ALTER TABLE accounts RENAME CONSTRAINT user_settings_default_sets_check TO accounts_default_sets_check;
ALTER TABLE accounts RENAME CONSTRAINT user_settings_membership_months_check TO accounts_membership_months_check;
ALTER TABLE accounts RENAME CONSTRAINT user_settings_membership_price_check TO accounts_membership_price_check;

-- Every person with visits or routines but no settings row gets an account
INSERT INTO accounts (clerk_user_id)
SELECT clerk_user_id FROM workout_sessions UNION SELECT clerk_user_id FROM vault_workouts
ON CONFLICT (clerk_user_id) DO NOTHING;

-- Visits and routines link to their account and go with it
ALTER TABLE workout_sessions ADD COLUMN account_id uuid REFERENCES accounts(id) ON DELETE CASCADE;
ALTER TABLE vault_workouts ADD COLUMN account_id uuid REFERENCES accounts(id) ON DELETE CASCADE;
UPDATE workout_sessions s SET account_id = a.id FROM accounts a WHERE a.clerk_user_id = s.clerk_user_id;
UPDATE vault_workouts v SET account_id = a.id FROM accounts a WHERE a.clerk_user_id = v.clerk_user_id;
ALTER TABLE workout_sessions ALTER COLUMN clerk_user_id DROP NOT NULL;
ALTER TABLE vault_workouts ALTER COLUMN clerk_user_id DROP NOT NULL;

CREATE INDEX workout_sessions_account_started_idx ON workout_sessions (account_id, started_at);
CREATE UNIQUE INDEX workout_sessions_account_one_running_idx ON workout_sessions (account_id) WHERE completed_at IS NULL;
CREATE INDEX vault_workouts_account_idx ON vault_workouts (account_id);

-- The default routine is a link it never had: a deleted routine clears it. A default whose routine is already gone
-- (the old code never cleared it; the Vault's rule fell back to the oldest) is cleared first, or the link would refuse
UPDATE accounts a SET default_vault_id = NULL
WHERE default_vault_id IS NOT NULL AND NOT EXISTS (SELECT 1 FROM vault_workouts v WHERE v.id = a.default_vault_id);
ALTER TABLE accounts ADD CONSTRAINT accounts_default_vault_id_fk FOREIGN KEY (default_vault_id) REFERENCES vault_workouts(id) ON DELETE SET NULL;

-- The old code's name for the table, until 0007 (a simple view: Postgres updates it, ON CONFLICT included)
CREATE VIEW user_settings AS
SELECT id, clerk_user_id, default_duration, membership_start, membership_months, membership_price_cents, default_sets,
       default_vault_id, created_at, updated_at
FROM accounts;
