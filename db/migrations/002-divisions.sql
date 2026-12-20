-- Adds divisions (Open Age / 40 Up) to seasons and sets up Season 5 for both.
-- Safe to run more than once.
--   node scripts/run-migration.mjs db/migrations/002-divisions.sql
-- Season 5 starts as "coming soon" (no games yet). It becomes live as soon as
-- games are added; use admin > Seasons > Make current when it kicks off.
ALTER TABLE seasons ADD COLUMN IF NOT EXISTS division text NOT NULL DEFAULT 'open';

INSERT INTO seasons (id, name, division, is_current) VALUES (5, 'Season 5', '40up', false)
ON CONFLICT (id) DO NOTHING;
INSERT INTO seasons (id, name, division, is_current) VALUES (6, 'Season 5', 'open', false)
ON CONFLICT (id) DO NOTHING;
