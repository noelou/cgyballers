# Deploying changes to production

The one-time setup (`03-first-time-setup.md`) is already done — the site is live
at `https://cgyballers.gacs.me`. This doc is the routine you follow
**every time** you have new changes to ship, from now on.

New to all this? Start with
[`01-how-the-live-site-works.md`](./01-how-the-live-site-works.md): a plain-language
tour of how the server fits together (Nginx, API, database, firewall,
backups), with what changed on 2026-09-29.

## The big picture

Three separate things exist, and none of them update each other
automatically:

1. **Your local code** (this repo, on your own machine)
2. **GitHub** (`https://github.com/noelou/cgyballers`, branch `vue3-migration`)
3. **The droplet** (`159.223.81.97`, running the live site)

Shipping a change means moving it through all three, in order:
local → GitHub → droplet. There's no auto-deploy set up — every step
below is manual, on purpose (no surprises).

Also important: **the local dev database and the production database are
two completely separate Postgres databases.** Anything you enter through
the admin panel at `localhost:5173/admin` (a new game, a box score, a
forfeit) only affects your local copy. Anything you enter at
`https://cgyballers.gacs.me/admin` only affects production. They don't
sync. Do real season data entry (schedule, scores, box scores) directly
on the **live** site once it's up — treat local as just a place to test
code changes before shipping them.

## Step 1 — Make and test your changes locally

Usual local dev loop:

```bash
npm run dev       # frontend, http://localhost:5173
npm run server    # API, http://localhost:3001
```

Test whatever you changed here first.

## Step 2 — Commit and push

```bash
git add <files>
git commit -m "describe the change"
git push origin vue3-migration
```

## Step 3 — SSH into the droplet

```bash
ssh root@159.223.81.97
cd /opt/cgyballers
```

## Step 4 — Pull the new code

```bash
git pull origin vue3-migration
```

## Step 5 — Do the right follow-up steps for what actually changed

Not every change needs every step below — pick based on what you
touched:

| What changed | What to run on the droplet |
|---|---|
| Anything in `src/`, `public/`, or `index.html` (frontend) | `npm run build` — rebuilds `dist/`, which Nginx serves. **Nothing shows up live without this.** |
| `server/index.mjs` or anything it imports (e.g. `src/utils/*.js`) | `pm2 restart cgyballers-api` |
| `package.json` / `package-lock.json` (a package added, removed or updated) | `npm ci` (before building/restarting). See "Why `npm ci`" below |
| `.env` (new/changed environment variable) | Don't just `pm2 restart` — it doesn't reliably pick up env changes. Instead: `pm2 kill && pm2 start server/index.mjs --name cgyballers-api && pm2 save` |
| `db/schema.sql` (new table/column) | No automatic step — see "Database schema changes" below, this needs care |
| `src/data/teams.json` or `news.json` | Some pages import these at build time, so `npm run build`. They don't change the database; data in the database is edited through the admin panel |

When in doubt, it's always safe to run all three:
```bash
npm ci && npm run build && pm2 restart cgyballers-api
```

### Why `npm ci`, not `npm install`, on the droplet

`package-lock.json` records the **exact** version of every package your
laptop used. The droplet should get exactly the same ones.

| | `npm install` | `npm ci` |
|---|---|---|
| Follows the lockfile | Loosely; may pick newer versions | **Exactly** |
| Changes `package-lock.json` | Sometimes | **Never** |
| `node_modules/` | Updates what's there | Deletes it and installs fresh (a bit slower) |
| Use it | On your **laptop**, to add or update a package | On the **droplet**, every deploy |

Like a recipe: `npm install` is cooking from memory, `npm ci` is following
the written recipe exactly. On the live site you want the recipe.

**Adding a package** (e.g. `npm install some-package`) always happens on
your laptop. That updates both `package.json` and `package-lock.json`.
Commit **both**, push, then `npm ci` on the droplet.

**If `npm ci` stops with "package.json and package-lock.json are not in
sync":** someone edited `package.json` without updating the lockfile. On
your laptop run `npm install`, commit the updated `package-lock.json`,
push, then pull and `npm ci` again on the droplet. Nothing on the live
site has changed at that point. `npm ci` checks this before it deletes
anything.

**If `git pull` says `package-lock.json` "would be overwritten":** an
older `npm install` on the droplet changed it. The copy in git is the
right one, so throw away the droplet's change, then pull again:
```bash
git checkout -- package-lock.json
git pull origin vue3-migration
```

## Step 6 — Verify

```bash
pm2 status                                   # "online", no crash loop
curl -I http://localhost:3001/api/games      # 200, API responding
curl -I https://cgyballers.gacs.me/          # 200, site responding
```

Then actually open `https://cgyballers.gacs.me` in a browser and click
through whatever you changed. For anything involving direct-URL loads
(not just in-app navigation), also try a hard refresh on a couple of
pages — see `05-bug-static-asset-routes.md` for why that specifically
matters here.

## Database schema changes — handle with care

`scripts/run-schema.mjs` only creates tables in an **empty** database; on
production it just fails with "already exists". Changing the tables of a
database that already holds the season's data is a separate, careful job.
(The old `import-data.mjs` that seeded the database from JSON files has
been deleted; the database is the only source of truth.)

If you need to add a new column/table:
1. Write the schema change (`ALTER TABLE ...` etc.) as a one-off SQL
   command.
2. Test it against your local database first.
3. Run the *exact same* SQL directly against production via `psql`.
   Example pattern used for a one-off fix:

   ```bash
   DB_URL=$(grep '^DATABASE_URL=' .env | cut -d= -f2-)
   psql "$DB_URL" -c "ALTER TABLE players ADD COLUMN nickname text;"
   ```

## Quick troubleshooting

- **Changes not showing up on the live site** — did you run `npm run
  build` on the droplet after pulling? The site serves `dist/`, a
  pre-built snapshot, not your source files directly.
- **API changes not showing up / old behavior persists** — did you `pm2
  restart cgyballers-api`? Check with `pm2 logs cgyballers-api --lines 30
  --nostream` for errors.
- **A page 403s or 404s only when loaded directly / refreshed, but works
  via in-app navigation** — check for a folder under `public/` that
  shares a name with a route. See `05-bug-static-asset-routes.md`.
- **Data you entered isn't showing up** — check you entered it on the
  right site (local vs. production — they're separate databases, see
  above).

## Player & featured photos (uploads)

Player photos (Edit Player → Choose photo → Save) and team featured
photos for the home page matchup cards (Edit Team → Featured player
photo → Save) uploaded through the admin panel are saved on the droplet in `/opt/cgyballers/uploads/`,
not in git — `git pull` and `npm run build` never touch them. They're
included in the nightly backup (see "Backups" below).

Photos added the old way (files committed under `public/player-photos/`)
keep working unchanged, as do the original featured photos in
`public/featured/`.

## Backups

Every night at 03:00 Philippine time (19:00 UTC — the droplet's clock is
UTC), `scripts/backup.sh` saves:

- the whole database → `/root/backups/cgyballers/db-<date>.dump`
- the uploaded photos → `/root/backups/cgyballers/uploads-<date>.tar.gz`

and deletes copies older than 14 days. It's scheduled in
`/etc/cron.d/cgyballers-backup`; each run appends one line to
`/var/log/cgyballers-backup.log`.

These backups live **on the droplet**, so they cover mistakes (a deleted
game, an overwritten box score) but not losing the droplet itself. Copy
the latest ones to your computer now and then (PowerShell, on your own
computer):

```bash
scp "root@159.223.81.97:/root/backups/cgyballers/*" ./cgyballers-backups/
```

**Check it's running:**

```bash
tail -5 /var/log/cgyballers-backup.log
ls -lh /root/backups/cgyballers/
```

**Take one right now** (e.g. before a risky change): `/opt/cgyballers/scripts/backup.sh`

The first backup was test-restored into a scratch database on 2026-09-29
and matched the live data row for row.

### Restoring

Take a fresh backup first, so the restore itself can be undone. Then, on
the droplet:

```bash
cd /opt/cgyballers
/opt/cgyballers/scripts/backup.sh          # safety copy of the current state
DB_URL=$(grep '^DATABASE_URL=' .env | cut -d= -f2-)
pm2 stop cgyballers-api
pg_restore --clean --if-exists --no-owner -d "$DB_URL" /root/backups/cgyballers/db-YYYY-MM-DD_HHMM.dump
pm2 start cgyballers-api
```

Photos: `tar -xzf /root/backups/cgyballers/uploads-YYYY-MM-DD_HHMM.tar.gz -C /opt/cgyballers`
(restores the whole `uploads/` folder as it was).

To pull back just one game or team without rolling everything back, restore
the dump into a scratch database instead and copy the rows you need:

```bash
sudo -u postgres createdb cgyballers_restore
# "<" so root reads the file — the postgres user can't open files in /root
sudo -u postgres pg_restore --no-owner -d cgyballers_restore < /root/backups/cgyballers/db-YYYY-MM-DD_HHMM.dump
sudo -u postgres psql cgyballers_restore     # look around, copy what you need
sudo -u postgres dropdb cgyballers_restore   # when done
```
