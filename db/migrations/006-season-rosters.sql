-- Teams and players per season. Which teams are in a season, and which players
-- are on which team (with which jersey number) that season. Safe to run more than once.
--   node scripts/run-migration.mjs db/migrations/006-season-rosters.sql
CREATE TABLE IF NOT EXISTS season_teams (
  season_id integer NOT NULL REFERENCES seasons(id) ON DELETE CASCADE,
  team_id   text    NOT NULL REFERENCES teams(id)   ON DELETE CASCADE,
  PRIMARY KEY (season_id, team_id)
);

CREATE TABLE IF NOT EXISTS season_players (
  season_id integer NOT NULL REFERENCES seasons(id) ON DELETE CASCADE,
  player_id text    NOT NULL REFERENCES players(id) ON DELETE CASCADE,
  team_id   text    NOT NULL REFERENCES teams(id)   ON DELETE CASCADE,
  number    integer,
  PRIMARY KEY (season_id, player_id)
);
CREATE INDEX IF NOT EXISTS idx_season_players_team ON season_players(season_id, team_id);

-- Everyone who exists today played in Season 4 (Open Age).
INSERT INTO season_teams (season_id, team_id)
SELECT 4, id FROM teams
ON CONFLICT DO NOTHING;

INSERT INTO season_players (season_id, player_id, team_id, number)
SELECT 4, id, team_id, number FROM players
ON CONFLICT DO NOTHING;
