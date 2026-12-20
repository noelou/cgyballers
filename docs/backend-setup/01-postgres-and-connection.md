# 1. Postgres and the connection

[← Backend setup](./README.md) · Next: [Building the tables →](./02-tables.md)

> [!IMPORTANT]
> **Key points**
> - **The database password lives in `.env`, and `.env` is never committed.** *Why:* the GitHub repo can be seen by others. A password in the code would end up in git history forever, even if you deleted it later.
> - **`scripts/db.mjs` is the only place a database connection is made.** *Why:* if every file built its own connection, a password or host change would mean editing many files, and missing one would break part of the app. With one file, you change it once.
> - **It uses a *pool* of connections, not one connection.** *Why:* opening a connection to Postgres is slow. A pool opens a few and reuses them, so many visitors can be served at the same time without waiting.
> - **When anything database-related breaks, run `node scripts/test-db.mjs` first.** *Why:* it tests only the connection, with nothing else involved. If it passes, the problem is in the server code, not in Postgres or `.env`.

## Setting up PostgreSQL

1. Installed PostgreSQL locally on Windows (via the official installer), which includes **pgAdmin**, a graphical tool for browsing databases without writing commands by hand.
2. During install, set a password for the default `postgres` user — this is the same password later used in the connection string.
3. In pgAdmin, created a new, empty database named `cgyballers`. At this point it had no tables yet — just an empty container.

## Connecting Node.js to Postgres

To let JavaScript code talk to Postgres, we added two packages:

- **`pg`** — the actual database driver, the code that knows how to speak Postgres's protocol
- **`dotenv`** — loads settings from a `.env` file into the running program

```
npm install pg dotenv
```

The connection details (username, password, host, port, database name) live in a `.env` file, **not** in the code itself — that file is listed in `.gitignore` so it's never committed or shared:

```
DATABASE_URL=postgres://postgres:YOUR_PASSWORD@localhost:5432/cgyballers
```

> [!WARNING]
> **⚠️ Each machine has its own `.env`.** Your laptop's `.env` points at your local Postgres; the droplet's `.env` points at the live one. *Why it matters:* the same code connects to a **different database** depending on where it runs. Before running any script that changes data, check which machine you're on.
>
> On the droplet, editing `.env` needs a full pm2 restart (`pm2 kill && pm2 start ...`), not just `pm2 restart`. *Why:* pm2 remembers the old environment values. See [`../deploy/02-deploying-changes.md`](../deploy/02-deploying-changes.md).

A small reusable module, [`scripts/db.mjs`](../../scripts/db.mjs), reads that URL and creates a connection pool:

```js
import pg from 'pg';
import dotenv from 'dotenv';

dotenv.config();

export const pool = new pg.Pool({
  connectionString: process.env.DATABASE_URL,
});
```

This is the first code file in the backend, because everything after it imports it. Every file that touches the database does `import { pool } from '.../scripts/db.mjs'`, so the connection logic only exists in one place:

- the API server's route files and `server/auth.mjs` (see [3. The API server](./03-api-server.md))
- the one-off scripts in `scripts/`: `test-db.mjs`, `run-schema.mjs`, `create-user.mjs`, `push-boxscores.mjs`

Creating the pool doesn't connect yet. The first `pool.query(...)` does, so a wrong password shows up as an error on that first query, not when `db.mjs` loads. Line-by-line notes: [`scripts/db.md`](../scripts/db.md).

## Checking the connection works

Before building anything on top, prove Node can actually reach the database:

```
node scripts/test-db.mjs
```

It runs one harmless query and prints the result. If it fails, fix `.env` or Postgres now — it's much easier to debug here than later, inside the server. Details: [`scripts/test-db.md`](../scripts/test-db.md).
