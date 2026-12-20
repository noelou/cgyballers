# Docs: start here

Think of this folder like a binder with tabs. Each folder is one tab.

## New here? Read in this order

| Step | Folder | Why this order |
|---|---|---|
| 1 | [`learn/`](./learn/README.md) | The **why**. Short pages: the big picture, then Node, Nginx, pm2, the API, the database and security. Everything else assumes you've read this. |
| 2 | [`backend-setup/`](./backend-setup/README.md) | The **how**, with real code, in the order the backend was built: Postgres → tables → API server → login. Page 5 traces one request through every file. |
| 3 | [`architecture/`](./architecture/README.md) | The **map of the code**: which folder is which, and what runs first. Most useful once you start changing code yourself. |

You don't need to read the rest from start to end. Open them when you need
them:

| Folder | Open it when you want to… |
|---|---|
| [`scripts/`](./scripts/README.md) | understand one script or `npm` command, line by line. |
| [`deploy/`](./deploy/README.md) | get a change onto the **live site**, or fix the server. |
| [`ai/`](./ai/README.md) | write a game **recap** or **preview** with the free AI model on your laptop. |
| [`FUTURE-IMPROVEMENTS.md`](./FUTURE-IMPROVEMENTS.md) | see the to-do list: things that can wait, and why. |

## Common questions

- **"What is Node, and what does it do here?"** →
  [`learn/02-what-is-node.md`](./learn/02-what-is-node.md)
- **"I changed something. How do I put it online?"** →
  [`deploy/02-deploying-changes.md`](./deploy/02-deploying-changes.md)
- **"Where is the file for X?"** →
  [`architecture/app-structure.md`](./architecture/app-structure.md)
- **"What happens when someone opens the site?"** →
  [`deploy/01-how-the-live-site-works.md`](./deploy/01-how-the-live-site-works.md),
  then [`architecture/server-flow.md`](./architecture/server-flow.md)
- **"How do I get the AI to write a game recap or preview?"** →
  [`ai/README.md`](./ai/README.md)
- **"A page shows 403 or 404 after a refresh"** →
  [`deploy/05-bug-static-asset-routes.md`](./deploy/05-bug-static-asset-routes.md)
