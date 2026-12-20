# 4. Login and the admin dashboard

[← The API server](./03-api-server.md) · Next: [How it all fits together →](./05-how-it-fits-together.md)

> [!IMPORTANT]
> **Key points**
> - **There's no sign-up page; accounts come from `node scripts/create-user.mjs <username> <password>`.** *Why:* only a few organizers need access. A public sign-up form would let anyone create an account and edit scores.
> - **Passwords are stored as hashes, so nobody can look up a forgotten password, not even you.** *Why:* if the database or a backup ever leaked, the attacker still wouldn't have anyone's real password, which people often reuse on other sites. To reset one, run `create-user.mjs` again with the same username and a new password; it replaces the old hash.
> - **A login lasts 7 days, then you have to log in again.** *Why:* if someone forgets to log out on a shared computer, the session doesn't stay open forever.
> - **The login cookie is `httpOnly`.** *Why:* JavaScript on the page can't read it, so even if a bad script ever got onto the site, it couldn't steal the login.
> - **Box score saves are all-or-nothing.** *Why:* saving one box score writes many rows (one per player, plus the game's score). The save runs inside a database *transaction*, so if anything fails partway through, none of it is saved, instead of leaving a half-entered game.

## How login works

The public site (Teams, Players, Schedule, Standings, Playoffs) needs no login — anyone can read it. Only *changing* data (entering a score, adding a player) requires being logged in. All of this lives in [`server/auth.mjs`](../../server/auth.mjs).

In order:

1. **`users` table** — holds a username and a password hash. There's no public sign-up form; accounts are created directly with `node scripts/create-user.mjs <username> <password>` (see [`scripts/create-user.md`](../scripts/create-user.md)). This is the first thing to do after creating the tables, so you can log in at all.
2. **Password hashing (`bcryptjs`)** — the real password is never stored. `bcrypt.hash()` turns it into a one-way scrambled value; even with full database access, the original password can't be recovered from it.
3. **Logging in** (`POST /api/login`) — checks the submitted password against the stored hash with `bcrypt.compare()`. If it matches, the server makes a long **random session token**, saves a SHA-256 hash of it in the `sessions` table ("this token belongs to user X for the next 7 days"), and sends the token back as an **httpOnly cookie** — a cookie JavaScript in the browser can't read, but that the browser automatically resends on every request.
4. **Checking who's logged in** — any protected endpoint runs the `requireAuth` middleware first: it reads that cookie, looks the token up in `sessions`, and only lets the request through if it's there and not expired. No valid cookie means an automatic `401 Unauthorized`. Logging out (`POST /api/logout`) deletes the row.
> [!WARNING]
> **⚠️ A new endpoint is public unless you add `requireAuth` to it.** Express doesn't protect anything by default. *Why it matters:* if you add, say, `router.put('/api/games/:gameId/score', async ...)` and forget `requireAuth`, anyone who finds the URL can change scores, even though the dashboard page itself asks for a login. Hiding a button in the admin UI doesn't protect anything; only `requireAuth` on the server does. Every endpoint that changes data should look like this:
>
> ```js
> router.put('/api/games/:gameId', requireAuth, async (req, res) => { ... })
> ```

5. **The dashboard itself** lives at `/admin` in the same Vue app ([`src/pages/admin/`](../../src/pages/admin/)), just behind a login check — no separate project, so it shares all the same styling and tooling, while its code is lazy-loaded so visitors browsing the public site never download any of it.

## What the dashboard can do

Everything below replaces a manual JSON edit with a login-protected form:

| Action | Dashboard page | What happens |
| --- | --- | --- |
| Enter/edit a box score | `/admin/games/:id/boxscore` | Saves every player's stat line; the game's final score is auto-calculated by summing each team's points, and the game is marked "final" |
| Update game status | `/admin/games/:id/status` | Directly set scheduled / final / forfeit / cancelled, with only the fields that make sense for that status |
| Add a game | `/admin/games/new` | Creates a new scheduled matchup, auto-numbered (`g50`, `g51`, ...) |
| Edit a game | `/admin/games/:id/edit` | Change date, time, venue, teams or stage |
| Delete a game | `/admin` (dashboard list) | Removes the game and its box score |
| Add/edit a player | `/admin/players` | New players get an auto-generated id like `grit-dela-cruz`; picking a position auto-fills its full label. Upload or remove a player photo |
| Add/edit a team | `/admin/teams` | New teams get an id from their name, e.g. "River Kings" → `river-kings`. Upload or remove the featured photo |

Everything the public pages show — Players' averages, the Home page's league leaders, standings, playoffs, the Game Detail box-score view — is computed live from this same data, so a change made in the dashboard shows up immediately across the whole site.
