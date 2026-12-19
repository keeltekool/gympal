-- Spec update 6 (§5.7, plan Task 4.1): CONTRACT step, after 0009 and the code that stopped reading these went live
-- (ba96411, cd72378). Tiers and the stored movement pattern are gone (one generator, patterns from the catalog);
-- Settings' Default length is gone (Train opens on the last start).
ALTER TABLE workout_exercises DROP COLUMN movement_pattern, DROP COLUMN tier;
ALTER TABLE accounts DROP COLUMN default_duration;
