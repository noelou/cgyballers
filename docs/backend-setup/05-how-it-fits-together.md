# 5. How it all fits together

[← Login and the admin dashboard](./04-login-and-admin.md) · [Back to start](./README.md)

> [!IMPORTANT]
> **Key points**
> - **Every request follows the same path: Vue page → `index.mjs` → route file → (`requireAuth`) → `pool` → Postgres, and back.** *Why it helps:* when something breaks, you can check each step in order instead of guessing. The diagram below shows it.
> - **Code travels through GitHub; data doesn't.** *Why:* the database isn't part of the project files, so `git push` and deploying can't move rows from your laptop to the live site, or the other way round.
> - **Adding something in your local admin doesn't add it to the live site.** *Why:* your local admin writes to the Postgres on your laptop. To change live data, use the live admin at `https://cgyballers.gacs.me/admin`.
> - **The one exception is box scores:** enter and check them locally, then copy them up with `scripts/push-boxscores.mjs`. *Why it exists:* entering a full box score takes time and is easy to get wrong, so it's safer to check it locally first.

## One request, traced through every file

The fastest way to actually *hold* this system in your head — rather than knowing the files individually — is to trace one action through every layer it touches, in order. Here's "an admin edits a box score":

```mermaid
sequenceDiagram
  participant You as Admin (browser)
  participant Vue as Vue page (src/pages/admin/)
  participant Index as server/index.mjs
  participant Route as server/routes/games.mjs
  participant Auth as requireAuth (server/auth.mjs)
  participant Pool as scripts/db.mjs (pool)
  participant DB as Postgres

  You->>Vue: fills form, clicks Save
  Vue->>Index: fetch POST /api/games/:id/boxscore (cookie attached automatically)
  Index->>Route: matches the URL to gameRoutes
  Route->>Auth: requireAuth(req, res, next)
  Auth->>Pool: look up the cookie's session
  Pool->>DB: SELECT ... FROM sessions
  Auth-->>Route: session found → next()
  Route->>Pool: pool.query('INSERT ... ON CONFLICT DO UPDATE ...')
  Pool->>DB: runs SQL over the connection from DATABASE_URL
  DB-->>Pool: rows written
  Pool-->>Route: result
  Route-->>Vue: res.json({ ok: true })
  Vue-->>You: UI updates, no page reload
```

Every "where is X called" question collapses once this chain is automatic:

- `server/index.mjs` is called by **whoever started the Node process** — `npm run server` locally, `pm2` on the droplet (see [`../deploy/02-deploying-changes.md`](../deploy/02-deploying-changes.md)). It is never `import`ed by other app code; it's the entry point. It only wires up the route files, it doesn't query the database itself.
- `scripts/db.mjs` is imported by **every file that runs a query** — `server/auth.mjs`, each file in `server/routes/`, and the one-off scripts in `scripts/` (`run-schema.mjs`, `create-user.mjs`, `test-db.mjs`, `push-boxscores.mjs`). It exports one shared `pool` so the connection logic exists in exactly one place.
- Which actual database `pool` talks to isn't decided by the code at all — it's decided by **which machine `DATABASE_URL` in `.env` points at**, which is why identical code produces different results depending on whether it's running on your PC or the droplet (see `../deploy/02-deploying-changes.md`'s "two separate databases" note).

If you can redraw that diagram from memory and explain the last bullet, you can answer almost any "how does this app work" question about the backend.

## Cheat-sheet: answers to the questions that come up most

Quick Q&A format — these are the things that actually trip people up in practice, worth being able to answer without hesitating.

**Q: If I add a schedule/game in the local admin (`localhost:5173/admin`), does it show up on the live site?**
A: No. Local and production are two completely separate Postgres databases — same table names, different machines, no sync between them. Your local admin only ever writes to the Postgres running on your own PC.

**Q: Why not? They're running the same code.**
A: Because `DATABASE_URL=postgres://postgres:...@localhost:5432/cgyballers` uses `localhost`, and `localhost` doesn't mean "Noel's computer" — it means "whatever machine this process is currently running on." The exact same line of code connects to a different database depending on where the server is running: your PC when you run `npm run server`, the droplet when `pm2` runs it there. Each machine also has its own `.env` file (`.env` is git-ignored, so it never gets pushed) with its own password.

**Q: So how do I get a schedule entry onto the live site?**
A: Add it directly in the production admin, `https://cgyballers.gacs.me/admin`. That writes straight to the droplet's Postgres, which is what the live site reads from. There's no "sync" step — you're just choosing which admin panel to type into. The one exception is box scores: you can enter them locally, check them, then copy them up with [`scripts/push-boxscores.mjs`](../scripts/push-boxscores.md).

**Q: Does deploying (`git push` → pull on droplet → rebuild) move my local data to production?**
A: No — deploying only ships *code* (component changes, new API routes, bug fixes). It has zero effect on rows already sitting in either database. Code and data travel through completely different paths: code moves through GitHub + `git pull`; data is typed directly into whichever admin panel (local or prod) you're logged into.

**Q: When would I actually need to deploy for a data-entry feature to work in prod?**
A: Only if the feature needs a **new column or table** that doesn't exist yet — e.g. the `stage` field on games, added for the playoffs. Then you'd deploy the code *and* separately run the matching `ALTER TABLE` by hand against the droplet's database via `psql` (see `../deploy/02-deploying-changes.md` → "Database schema changes"). Ordinary data entry using fields that already exist never needs a deploy.

**One-line summary to remember:** *code* travels through GitHub; *data* never does — each database only holds what was typed into its own admin panel (or pushed with `push-boxscores.mjs`).
