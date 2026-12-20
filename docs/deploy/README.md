# Deploy: the live site

Everything about the real site at `https://cgyballers.gacs.me`, which runs
on a DigitalOcean droplet.

| # | File | When you need it |
|---|---|---|
| 1 | [`01-how-the-live-site-works.md`](./01-how-the-live-site-works.md) | Read once to understand the setup. |
| 2 | [`02-deploying-changes.md`](./02-deploying-changes.md) | **Every time** you ship a change. Also covers backups, restoring and database changes. |
| 3 | [`03-first-time-setup.md`](./03-first-time-setup.md) | Only if you build a new server. A record of how this one was set up, with the full Nginx config. |
| 4 | [`04-dns-subdomain-setup.md`](./04-dns-subdomain-setup.md) | Only if you change the domain or move to a new server. |
| 5 | [`05-bug-static-asset-routes.md`](./05-bug-static-asset-routes.md) | A bug we already fixed. Read it before you add a folder to `public/`. |

Files 1 and 2 are the ones you'll use. Files 3 to 5 are records to keep.
