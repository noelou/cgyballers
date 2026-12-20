# CGYBallers backend setup — start here

A beginner-friendly walkthrough of how CGYBallers moved from static JSON files to a real Postgres database, a Node.js/Express API, and an admin dashboard with login. Written for someone new to backend development. First written September 20, 2026; updated November 2, 2026 to match the current code.

Each file is one step. Read them in order: it's the same order you'd build the backend in from scratch.

> [!IMPORTANT]
> **Key points: the three ideas everything else builds on**
> - **The league data lives in Postgres, not in the project files.** *Why:* a database can be changed through forms while the site is running. A JSON file can only be changed by editing code and redeploying, and one typo breaks the whole site.
> - **The browser never talks to the database directly; it always goes through the API server.** *Why:* talking to Postgres needs the database password. Anything sent to the browser can be read by every visitor, so the password has to stay on the server.
> - **Your laptop and the live site have two separate databases.** *Why:* each machine's `.env` says which database to use, and `localhost` means "this machine". This lets you try things locally without touching live data, but it also means nothing you add locally appears on the live site. See [5. How it all fits together](./05-how-it-fits-together.md).

Each file starts with a **Key points** box like the one above: the short version, with the reason for each point. **⚠️ Watch out** boxes mark the places where a mistake can break the site or lose data.

| # | File | You'll learn |
| --- | --- | --- |
| 1 | [Postgres and the connection](./01-postgres-and-connection.md) | Installing Postgres, `.env`, `scripts/db.mjs`, and checking the connection works |
| 2 | [Building the tables](./02-tables.md) | `db/schema.sql`, the seven tables, and how the old JSON got imported |
| 3 | [The API server](./03-api-server.md) | `server/index.mjs`, the route files, every endpoint, and photo uploads |
| 4 | [Login and the admin dashboard](./04-login-and-admin.md) | Password hashing, sessions, `requireAuth`, and what the dashboard can do |
| 5 | [How it all fits together](./05-how-it-fits-together.md) | One request traced through every file, plus a cheat-sheet of common questions |

## Why we moved off JSON files

CGYBallers used to store everything as static JSON files inside the project (`teams.json`, `players.json`, `schedule.json`, one file per box score). Every update — a new score, a new player, a roster change — meant hand-editing those files directly, which is slow and easy to get wrong (one misplaced comma breaks the whole file).

We moved that data into **PostgreSQL**, a real database, and built a small **API server** in between it and the website. Now the site reads live data from the database instead of bundled files, and there's an admin dashboard where scores and rosters can be entered through forms instead of by hand.

|  | Before (JSON files) | Now (Postgres + API) |
| --- | --- | --- |
| Where data lives | Files inside the project | A database, separate from the website code |
| How you update it | Edit a file's text directly | Fill out a form in the admin dashboard |
| Who can update it | Only someone editing code | Anyone given a login |
| Risk of a typo breaking the site | High (one bad character breaks the file) | Low (forms validate input) |

## Backend terms, explained plainly

A quick glossary for the words used throughout these docs.

| Term | What it means here |
| --- | --- |
| **Database** | Where the actual data lives, organized into tables (like spreadsheets). We use PostgreSQL. |
| **Table** | One kind of record, e.g. `teams`, `players`, `games`. Each row is one team, one player, one game. |
| **Server** | A program that stays running and answers requests. Ours starts at `server/index.mjs`, built with Node.js. |
| **API** | "Application Programming Interface" — the set of URLs the server exposes so other code (the website) can ask it for data or tell it to change something. |
| **Endpoint** | One specific URL the API responds to, e.g. `/api/teams`. Each endpoint does one job. |
| **Route file** | A file that groups related endpoints, e.g. `server/routes/teams.mjs` holds every `/api/teams...` endpoint. |
| **Middleware** | A function that runs before an endpoint, e.g. `requireAuth` checks you're logged in before letting the request through. |
| **`fetch`** | A built-in browser function for calling a URL and getting a response back. This is how the Vue app talks to the API. |
| **Query** | A command sent to the database asking it to read or change data, written in SQL (e.g. `SELECT * FROM teams`). |
| **Schema** | The blueprint of a database — which tables exist and what columns each one has. |
| **Environment variable / `.env`** | A private settings file (passwords, secret keys) that's never committed to code, so secrets don't leak. |

The shape of the whole system:

```mermaid
flowchart LR
  A[Vue app in the browser] -->|fetch| B[Express API server]
  B -->|SQL query| C[(PostgreSQL database)]
  C -->|rows| B
  B -->|JSON| A
```

## Build order at a glance

If you were building this backend from nothing, this is the order. Each step needs the one before it.

| Step | What | Covered in |
| --- | --- | --- |
| 1 | Install Postgres, create an empty `cgyballers` database | [01](./01-postgres-and-connection.md) |
| 2 | `npm install pg dotenv`, create `.env` with `DATABASE_URL` | [01](./01-postgres-and-connection.md) |
| 3 | Write `scripts/db.mjs` (the shared `pool`) | [01](./01-postgres-and-connection.md) |
| 4 | Run `scripts/test-db.mjs` to prove the connection works | [01](./01-postgres-and-connection.md) |
| 5 | Write `db/schema.sql`, run `scripts/run-schema.mjs` | [02](./02-tables.md) |
| 6 | Create the first admin with `scripts/create-user.mjs` | [04](./04-login-and-admin.md) |
| 7 | `server/index.mjs`, `server/auth.mjs`, `server/routes/*.mjs` | [03](./03-api-server.md), [04](./04-login-and-admin.md) |
| 8 | Point the Vue pages at the API instead of JSON files | [03](./03-api-server.md) |

## Where it runs now

The app is live in production. See [`../deploy/03-first-time-setup.md`](../deploy/03-first-time-setup.md) for the hosting setup and [`../deploy/02-deploying-changes.md`](../deploy/02-deploying-changes.md) for the routine of shipping new changes to it.

## Related docs

- [`scripts/`](../scripts/README.md): one page per script, line by line
- [`../architecture/server-flow.md`](../architecture/server-flow.md): what happens inside the server on each request
- [`../architecture/app-structure.md`](../architecture/app-structure.md): where every file in the project lives
