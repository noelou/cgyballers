# Plan: keeping past seasons and a season dropdown

Status: BUILT (updated 2026-12-20), not committed or deployed yet.

## What exists now
- `seasons` table + `games.season_id` (`db/schema.sql`, and the idempotent
  `db/migrations/001-seasons.sql`, which files every existing game under Season 4).
- API: `GET /api/seasons`, `POST /api/seasons` (new season, becomes current),
  `PUT /api/seasons/:id/current`. `?season=` on `/api/games`, `/api/standings`,
  `/api/playoffs`, `/api/player-stats` (default: current season).
- Site: season dropdown (`SeasonSelect.vue`, hidden while there is only one season)
  on Standings, Schedule, Playoffs, Players, Teams, Team and Player pages. The
  choice lives in `src/data/season.js` and the URL (`?category=open&season=5`; an old `?season=<id>` link still works). Admin pages keep a plain URL. Home always shows the current season.
- Admin: Dashboard > Seasons to start a new season / switch the current one.
- Teams and players ARE per season (migration `006`): `season_teams` says which
  teams are in a season, `season_players` says which players are on which team,
  with which jersey number. A player/team profile (name, photo, logo) is shared
  across seasons; team and number are per season. `GET /api/players` and
  `/api/teams` return the selected season's roster (`?all=1` = everyone, for the admin).

## Category tabs + Season dropdown and "coming soon"
- Every page has **Open Age | 40 Up** tabs and a **Season** dropdown (like the NBA standings page).
  Each category numbers its own seasons: Open Age has Season 4 (played) and Season 5 (coming);
  40 Up has only Season 2 (coming); Season 1 has no data so it is not listed.
- `seasons` rows are (number, division). Migrations `002`-`004` create them
  (ids 4 = Open S4, 6 = Open S5, 5 = 40 Up S2).
- A season with no games shows a "Coming soon" card saying the data hasn't been entered.
  It goes live automatically when games are added.
- Teams and Players pages show a season's roster as soon as it has a team; Schedule,
  Standings and Playoffs say "Coming soon" until the first game.
- Admin > Seasons: **+ Start a new season** (category, number, optional name, optional
  "copy teams and players from"); "Make current" when it kicks off.
- Admin > Games / Teams / Players all have the Category + Season filter. New games,
  teams and players go into the season being viewed. Adding a player to a season also
  puts their team in it. A team with games, or a player with box scores, can't be removed
  from that season.

## Deploying it
1. `scripts/backup.sh`
2. On the live DB, run `node scripts/run-migration.mjs db/migrations/001-seasons.sql`, then `002-divisions.sql`, `003-season-numbers.sql` and `004-per-category-seasons.sql`, `005-40up-season-2.sql` and `006-season-rosters.sql`
3. Restart the API server and deploy the new build.
4. When Season 2 40 Up kicks off, add its teams/games and use Make current. Same for Open Age in February.

## Original plan

## Problem
The database has no concept of a season. `games` has no season column, and
"Season 4, Amlans Cup" is typed directly into `Standings.vue` and
`Schedule.vue`. Once Season 5 games are added they would mix into Season 4's
standings, playoffs and player stats.

## Design: tag data with a season, filter by it
1. **`seasons` table**: `id`, `name` (e.g. "Season 4, Amlans Cup"), `is_current`.
2. **`games.season_id`**. Standings, schedule, playoffs and player stats are all
   computed from games / boxscore_lines, so they only need a season filter.
   Old seasons work without copying any data.
3. **Teams and players are not season records.** A team can return, rename or
   skip a season; a player can change teams. Add:
   - `season_teams` (season, team, optional name/color override)
   - `season_players` (season, player, team, jersey number)
   Simpler first step: only `season_teams`, leave players as they are.
4. **Season dropdown** on Standings, Schedule, Playoffs, Players, Teams.
   Defaults to the current season; stored in the URL (`?season=4`) so links
   are shareable. API gets a `?season=` param, like `?phase=` today
   (`server/routes/public.mjs`).
5. **Migration**: create Season 4, tag all existing games with it, create
   Season 5 and mark it current. Run `scripts/backup.sh` first.
6. **History page** stays as is; `src/data/champions.js` could move into the DB later.

## Build order
1. `seasons` table + `games.season_id` + migration
2. API `?season=` + dropdown on Standings, Schedule, Playoffs
3. Per-season rosters (teams, then players)

## Open question
Will Season 5 use the same teams/players, mostly the same, or different ones?
That decides whether per-season rosters are needed in the first pass.
