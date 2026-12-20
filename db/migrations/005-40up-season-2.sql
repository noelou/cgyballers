-- 40 Up's current season is Season 2. (Season 1 has no data, so it is not listed;
-- add it from admin > Seasons if the data turns up.) Safe to run more than once.
--   node scripts/run-migration.mjs db/migrations/005-40up-season-2.sql
UPDATE seasons SET number = 2, name = 'Season 2' WHERE id = 5 AND division = '40up' AND number = 1;
