-- Adds seasons. Safe to run more than once.
--   node scripts/run-migration.mjs db/migrations/001-seasons.sql
-- Every existing game is filed under Season 4 (the season that just ended).
-- Season 4 stays "current" until a newer season is created in the admin.
CREATE TABLE IF NOT EXISTS seasons (
  id         integer PRIMARY KEY,      -- the season number, e.g. 4
  name       text NOT NULL,            -- e.g. 'Season 4, Amlans Cup'
  is_current boolean NOT NULL DEFAULT false
);
CREATE UNIQUE INDEX IF NOT EXISTS one_current_season ON seasons (is_current) WHERE is_current;

INSERT INTO seasons (id, name, is_current) VALUES (4, 'Season 4, Amlans Cup', true)
ON CONFLICT (id) DO NOTHING;

ALTER TABLE games ADD COLUMN IF NOT EXISTS season_id integer REFERENCES seasons(id);
UPDATE games SET season_id = 4 WHERE season_id IS NULL;
ALTER TABLE games ALTER COLUMN season_id SET NOT NULL;
CREATE INDEX IF NOT EXISTS idx_games_season_id ON games(season_id);
