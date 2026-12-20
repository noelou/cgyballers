-- Separates the season number (4, 5, ...) from the division so the site can
-- offer a Category dropdown (Open Age / 40 Up) and a Season dropdown (Season 4,
-- Season 5). Every season number gets a row per division, empty ones included.
-- Safe to run more than once.
--   node scripts/run-migration.mjs db/migrations/003-season-numbers.sql
ALTER TABLE seasons ADD COLUMN IF NOT EXISTS number integer;
UPDATE seasons SET number = 4 WHERE id = 4 AND number IS NULL;
UPDATE seasons SET number = 5 WHERE id IN (5, 6) AND number IS NULL;
UPDATE seasons SET number = id WHERE number IS NULL;
ALTER TABLE seasons ALTER COLUMN number SET NOT NULL;

-- Season 4 had no 40 Up league; the row just keeps the dropdowns complete.
INSERT INTO seasons (id, name, number, division, is_current) VALUES (7, 'Season 4', 4, '40up', false)
ON CONFLICT (id) DO NOTHING;

CREATE UNIQUE INDEX IF NOT EXISTS one_season_per_division ON seasons (number, division);
