# 3. The API server

[← Building the tables](./02-tables.md) · Next: [Login and the admin dashboard →](./04-login-and-admin.md)

> [!IMPORTANT]
> **Key points**
> - **`server/index.mjs` is the entry point, but it only connects the route files; it has no endpoints itself.** *Why:* when everything was in one file it grew too long to find anything. Now each topic (teams, players, games) has its own file, so you know where to look.
> - **To add an endpoint, put it in the route file for that topic** (e.g. a new game feature goes in `routes/games.mjs`). *Why:* that file already imports `pool`, `requireAuth` and its helpers, and is already plugged into `index.mjs`, so you don't have to wire up anything new.
> - **🔒 means the endpoint needs login.** *Why:* reading league data is public, but anything that changes data must be limited to admins, or anyone could edit scores.
> - **The API only listens on `127.0.0.1` (this machine).** *Why:* only Vite (locally) and Nginx (live) need to reach it, and both run on the same machine. Nobody on the internet can reach port 3001 directly; everything has to go through Nginx and its HTTPS.

## Why a server in the middle

A browser can't talk to a database directly — there's no driver for it, and the database password would be exposed to anyone visiting the site. So an API server, built with **Express** (a Node.js web framework), sits in between:

```mermaid
sequenceDiagram
  participant Vue as Vue app (browser)
  participant API as Express server
  participant DB as Postgres
  Vue->>API: fetch('/api/teams')
  API->>DB: SELECT ... FROM teams
  DB-->>API: rows
  API-->>Vue: JSON response
```

## How the server is split into files

The server started as one big `server/index.mjs` with every endpoint inside it. As it grew, it was split up:

| File | Job |
| --- | --- |
| [`server/index.mjs`](../../server/index.mjs) | The **entry point**. Creates the Express app, plugs in each route file, and starts listening on port 3001. Has no endpoints of its own and doesn't touch the database. |
| [`server/auth.mjs`](../../server/auth.mjs) | Login, logout, `/api/me`, and the `requireAuth` middleware (see [4. Login](./04-login-and-admin.md)) |
| [`server/routes/teams.mjs`](../../server/routes/teams.mjs) | Teams, plus each team's home page featured photo |
| [`server/routes/players.mjs`](../../server/routes/players.mjs) | Players, plus player photos |
| [`server/routes/games.mjs`](../../server/routes/games.mjs) | Schedule, game status, box scores |
| [`server/routes/public.mjs`](../../server/routes/public.mjs) | Read-only computed data: player stats, standings, playoffs, sitemap |
| [`server/uploads.mjs`](../../server/uploads.mjs) | Shared photo-upload setup used by the teams and players routes |
| [`server/slugify.mjs`](../../server/slugify.mjs) | Turns a name into an id, e.g. "River Kings" → `river-kings` |

`index.mjs` just wires them together:

```js
app.use(authRoutes);
app.use(teamRoutes);
app.use(playerRoutes);
app.use(gameRoutes);
app.use(publicRoutes);
```

Each route file creates an Express **router**, adds its endpoints to it, and imports `pool` from `scripts/db.mjs` itself. A simplified endpoint from `routes/teams.mjs`:

```js
import { pool } from '../../scripts/db.mjs';

const router = express.Router();

router.get('/api/teams', async (req, res) => {
  const result = await pool.query('SELECT * FROM teams ORDER BY name');
  res.json(result.rows);
});
```

(The real query also joins each team's player ids. See the file.)

## Every endpoint

🔒 = needs login (runs `requireAuth` first).

| File | Endpoints |
| --- | --- |
| `auth.mjs` | `POST /api/login`, `POST /api/logout`, `GET /api/me` 🔒 |
| `routes/teams.mjs` | `GET /api/teams`, `POST /api/teams` 🔒, `PUT /api/teams/:teamId` 🔒, `POST`/`DELETE /api/teams/:teamId/featured-photo` 🔒 |
| `routes/players.mjs` | `GET /api/players`, `POST /api/players` 🔒, `PUT /api/players/:playerId` 🔒, `POST`/`DELETE /api/players/:playerId/photo` 🔒 |
| `routes/games.mjs` | `GET /api/games`, `POST /api/games` 🔒, `PUT`/`DELETE /api/games/:gameId` 🔒, `PUT /api/games/:gameId/status` 🔒, `GET /api/games/:gameId/boxscore`, `POST /api/games/:gameId/boxscore` 🔒 |
| `routes/public.mjs` | `GET /api/player-stats` (season averages, computed live from box scores), `GET /api/standings` (computed live from game results), `GET /api/playoffs`, `GET /sitemap.xml` |

## Photo uploads

Admins can upload a photo for each player and a featured photo for each team. Two more packages handle this:

- **`multer`** reads the uploaded file out of the form. [`server/uploads.mjs`](../../server/uploads.mjs) limits it to JPEG, PNG or WebP, 5 MB max.
- **`sharp`** resizes and converts the image to WebP before saving (player photos become 400×400).

Files are saved under `uploads/` (outside `dist/` and `public/`, so a build or `git pull` never touches them) and served at `/uploads/...`.

*Why convert to WebP and resize:* phone photos are often 3–5 MB. A 400×400 WebP is usually under 50 KB, so the Players page loads quickly even with 150 photos on it.

> [!WARNING]
> **⚠️ Uploaded photos are not in git and not in the database.** The database only stores each photo's *path* (e.g. `/uploads/player-photos/grit-dela-cruz-1730000000000.webp`); the image itself is a file in `uploads/`. *Why it matters:* if the `uploads/` folder on the droplet is lost, `git pull` can't bring it back. Only the nightly backup by [`scripts/backup.sh`](../scripts/backup.md) has a copy, and it keeps only the last 14 days. Photos uploaded on your laptop also stay on your laptop: they don't appear on the live site.

## Running it locally

Two things run side by side in separate terminals:

- `npm run server` — the API, on port 3001
- `npm run dev` — the Vue app, via Vite, on port 5173

Vite is configured to forward `/api`, `/uploads` and `/sitemap.xml` to port 3001, so the browser only ever talks to one address and never hits a cross-origin (CORS) issue. In production, Nginx does the same forwarding (see [`learn/03-why-nginx.md`](../learn/03-why-nginx.md)).

> [!WARNING]
> **⚠️ Server code changes don't take effect until the server restarts.** Vite reloads the Vue pages by itself when you save, but the API doesn't. Locally, stop `npm run server` (Ctrl+C) and start it again. On the droplet, run `pm2 restart cgyballers-api`. *Why:* Node reads the server files once when it starts and keeps running that version. If an API change "isn't working", a missed restart is the first thing to check.
