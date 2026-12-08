-- Spec update 3 (U3.5): which of the Vault's two lists a workout sits in. automatic: made by the app (Create
-- automatically, or Save to Vault from a session); manual: built by hand in the builder. Editing never changes it.
ALTER TABLE vault_workouts ADD COLUMN origin text NOT NULL DEFAULT 'manual'
  CONSTRAINT vault_workouts_origin_check CHECK (origin IN ('manual', 'automatic'));
-- Workouts saved from a session were made by the app
UPDATE vault_workouts SET origin = 'automatic' WHERE custom = false;
