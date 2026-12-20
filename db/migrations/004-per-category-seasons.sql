-- Each category numbers its own seasons: Open Age has Season 4 (played) and
-- Season 5 (coming); 40 Up starts at Season 1 (migration 005 then renames it to Season 2). Safe to run more than once.
--   node scripts/run-migration.mjs db/migrations/004-per-category-seasons.sql
UPDATE seasons SET number = 1, name = 'Season 1' WHERE id = 5 AND division = '40up' AND number = 5;
-- The placeholder "Season 4, 40 Up" never existed; only drop it while it is empty.
DELETE FROM seasons
WHERE id = 7 AND division = '40up'
  AND NOT EXISTS (SELECT 1 FROM games WHERE season_id = 7);
