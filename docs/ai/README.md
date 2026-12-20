# AI write-ups: start here

Two scripts use a **free AI model running on your laptop** to write short
texts about league games:

| Script | Writes | For |
| --- | --- | --- |
| [`scripts/recap.mjs`](./02-recap.md) | A 3–4 sentence **recap** | A game that's already been played (it needs a box score) |
| [`scripts/preview.mjs`](./03-preview.md) | A 2–3 sentence **preview** | An upcoming **playoff** game |

Both use the same helper, `scripts/ollama.mjs`, to talk to the AI.

> **Read first if the code looks confusing:**
> [Node basics](../scripts/node-basics.md) explains `import`, `await`,
> `fetch` and the other JavaScript words used here, and
> [The API (REST)](../learn/05-the-api-rest.md) explains what the
> `/api/...` URLs are and what a "POST request" or "JSON" means.

```
node scripts/recap.mjs g1            # recap game g1
node scripts/preview.mjs g84         # preview game g84
node scripts/preview.mjs g84 --facts # also show what the AI was given
```

## Read in this order

| Step | Page | What's in it |
| --- | --- | --- |
| 1 | [How it works](./01-how-it-works.md) | Installing Ollama, the one idea both scripts are built on, and `ollama.mjs` line by line |
| 2 | [The recap script](./02-recap.md) | What `recap.mjs` does, function by function, with an example of the facts it builds |
| 3 | [The preview script](./03-preview.md) | Same for `preview.mjs`, which has more to work out (series score, who's next) |

## Good to know

- **Nothing is saved or posted.** Both scripts only print the text in your
  terminal. You read it, fix it if needed, and post it yourself.
- **Read-only.** They only *read* from the live site's public API
  (`https://cgyballers.gacs.me/api/...`). They never touch any database and
  don't need a login.
- **Laptop only.** The AI runs on your computer through Ollama, not on the
  droplet. The live site doesn't know these scripts exist.
- **Free.** No API key, no account, no cost per use.
- **Always read it before you post it.** The scripts make mistakes much
  less likely, but a small model can still get a detail wrong.
  `--facts` shows you exactly what it was told, so you can check it.

## Settings

Both scripts read two optional environment variables (PowerShell syntax):

| Variable | Default | Example |
| --- | --- | --- |
| `OLLAMA_MODEL` | `llama3.2` | `$env:OLLAMA_MODEL = "llama3.1:8b"` to try a bigger model |
| `LIVE_URL` | `https://cgyballers.gacs.me` | `$env:LIVE_URL = "http://localhost:3001"` to use your local API instead |

## See also

- [`../scripts/`](../scripts/README.md): every other script, explained the same way
- [`../learn/05-the-api-rest.md`](../learn/05-the-api-rest.md): what the
  `/api/...` URLs these scripts read actually are
