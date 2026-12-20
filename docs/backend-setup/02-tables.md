# 2. Building the tables

[← Postgres and the connection](./01-postgres-and-connection.md) · Next: [The API server →](./03-api-server.md)

> [!IMPORTANT]
> **Key points**
> - **`db/schema.sql` is the blueprint for every table.** *Why:* writing the structure down in one file means any new database (a new laptop, a rebuilt server) can be created identically with one command, instead of clicking tables together by hand in pgAdmin.
> - **Run `run-schema.mjs` only once, on an empty database.** *Why:* it creates the tables from nothing. On a database that already has them, it stops with an error and changes nothing, so running it by accident is harmless.
> - **Ids are readable slugs (`grit`, `g12`), not numbers.** *Why:* they're easy to recognize in URLs and in the database (`/teams/grit` instead of `/teams/7`), and they were already unique in the old JSON files.
> - **Foreign keys stop broken links.** *Why:* the database itself refuses a player whose team doesn't exist, so a bug or typo can't create "orphan" rows that crash a page later.
> - **Some deletes cascade. See the warning below before deleting anything by hand.**

## The schema

The table structure is written once as plain SQL in [`db/schema.sql`](../../db/schema.sql). Seven tables:

| Table | What it holds | Notes |
| --- | --- | --- |
| `teams` | id, name, color, logo, venue, featured photo, `ranked_last` | id is a readable slug, e.g. `jacque-jons`. `ranked_last` sorts a team to the bottom of the standings after a league ruling |
| `players` | id, team, name, number, position, height, weight, age, experience, photo | id is `team-lastname`, e.g. `grit-dela-cruz` |
| `games` | id, date, time, venue, home/away teams, status, scores, winner, `stage` | id is `g1`, `g2`, ... `stage` is `elimination` (counts toward standings) or a playoff round: `playin`, `qf`, `sf`, `final` |
| `boxscore_lines` | one row per player per game: pts, reb, ast, blk, stl, 3PA/3PM, FTA/FTM | replaces the old per-game JSON files |
| `users` | id, username, password hash | admin logins (see [4. Login](./04-login-and-admin.md)) |
| `sessions` | token hash, user, expiry | one row per logged-in device |
| `news` | id, title, date, excerpt, body, tag | not used yet: the News page still reads `src/data/news.json` |

A key idea for a beginner: most ids here are **natural keys** — readable slugs like `grit` or `g1` — rather than random database-generated numbers, because they're already unique, stable, and used as references elsewhere (a player's `team_id` points at a team's id). The exception is `users`, which gets a plain auto-incrementing `id`, since a username isn't guaranteed to stay the same the way a slug is.

Tables also reference each other with **foreign keys** — e.g. every `players.team_id` value must match a real row in `teams`. This is what stops a player from ever pointing at a team that doesn't exist.

> [!WARNING]
> **⚠️ Deleting rows can delete other rows too (`ON DELETE CASCADE`).** When a row is deleted, the database also deletes the rows that depend on it:
>
> | If you delete... | ...the database also deletes |
> | --- | --- |
> | a game | its box score (every `boxscore_lines` row for that game) |
> | a player | every box score line that player ever had, so their stats disappear from every game and from the league leaders |
> | a team | all of its players, and through them all their box score lines |
> | a user | all of their sessions (they're logged out everywhere) |
>
> *Why it's set up this way:* a box score line with no game, or a player with no team, would be meaningless and would break the pages that show them. Cascading keeps the data consistent automatically.
>
> *What protects you:* the dashboard can only delete **games**. Teams and players can only be deleted by hand in SQL. Also, a team that still appears in any game **can't** be deleted: `games` has no cascade, so Postgres refuses with an error rather than deleting the schedule. If you ever do delete by hand, do it on your local database first and check the result.

## Creating the tables

[`scripts/run-schema.mjs`](../../scripts/run-schema.mjs) reads `db/schema.sql` and runs it against whatever database `DATABASE_URL` points at:

```
node scripts/run-schema.mjs
```

Run it once, on an **empty** database. It's safe to run by accident on a full one: it fails because the tables already exist, and changes nothing. Details: [`scripts/run-schema.md`](../scripts/run-schema.md).

> [!WARNING]
> **⚠️ Changing a table later means three steps, not one.** To add a column or table (e.g. `stage` on `games`):
> 1. Run an `ALTER TABLE` by hand on your **local** database.
> 2. Run the same `ALTER TABLE` by hand on the **live** database (via `psql` on the droplet).
> 3. Add the change to `schema.sql`.
>
> *Why:* you can't rerun the schema, because the tables already exist and are full of data. Deploying code doesn't change the database either. If you skip step 2, the new code is deployed but the live database doesn't have the column, so the API errors. If you skip step 3, the next new database won't have it. See [`../deploy/02-deploying-changes.md`](../deploy/02-deploying-changes.md) → "Database schema changes".

## Importing the existing JSON into Postgres (history)

Once the empty tables existed, a script called `scripts/import-data.mjs` moved the real data in:

1. Read every existing JSON file (`teams.json`, `players.json`, `schedule.json`, every file in `boxscores/`, `news.json`)
2. Inserted them in dependency order — `teams` first, then `players` (which reference a team), then `games`, then `boxscore_lines` (which reference both a game and a player)
3. Used `INSERT ... ON CONFLICT DO UPDATE` (an **upsert**) for every row, so the script was safe to run again — it updated existing rows instead of creating duplicates
4. Ran everything inside one database **transaction**, so if anything failed partway through, nothing got partially saved — all-or-nothing

Final result after import: 12 teams, 149 players, 49 games, 777 individual box-score stat lines, and 6 news items.

*This was a one-time move. `import-data.mjs` and the JSON files it read (`players.json`, `schedule.json`, `boxscores/`) have since been deleted: the database is the only source of truth now. To set up a new database, run the schema and then restore a nightly backup (see [`scripts/copy-live-data.md`](../scripts/copy-live-data.md)).*
