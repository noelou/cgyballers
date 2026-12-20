# How the AI write-ups work

[← AI write-ups](./README.md)

## Words used here

| Word | Meaning |
| --- | --- |
| **AI model** (or just "model") | A program trained on lots of text that can write new text. You give it some text, and it writes what most likely comes next. "Llama 3.2" is the model these scripts use |
| **Parameters** | The numbers inside a model that it learned during training. More parameters (e.g. 8 billion instead of 3 billion) usually means better writing, but it needs more memory and runs slower |
| **Prompt** | The text you send to the model: instructions plus the facts. The model's answer is based only on the prompt and what it learned in training |
| **Ollama** | A free app that downloads models and runs them on your own computer, so you don't need an online service or an account |
| **localhost / port** | `localhost` means "this same computer". A port is a numbered door a program listens on: our API uses 3001, the website uses 5173, Ollama uses 11434. So `http://localhost:11434` means "the Ollama app on this laptop" |
| **Environment variable** | A setting you give a program from the terminal instead of editing its code. In PowerShell, `$env:OLLAMA_MODEL = "llama3.1:8b"` sets it until you close that terminal window |
| **Hallucination** | When a model confidently writes something that isn't true, like a made-up score or player. These scripts are built mainly to prevent this |

## The pieces

```
live site API ──► recap.mjs / preview.mjs ──► ollama.mjs ──► Ollama on your laptop
 (game data)       (work out the facts)        (send prompt)   (llama3.2 writes text)
                                                                     │
                     your terminal  ◄─────────── the text ◄──────────┘
```

- **Ollama** is a free app that runs AI models on your own computer. Once
  it's open, it waits for requests at `http://localhost:11434`, the same way
  the API waits on port 3001 when you run `npm run server`.
- **Llama 3.2** is the model: a small (3 billion parameter, about 2 GB)
  language model made by Meta. It's small enough to run on a normal laptop
  without a graphics card.

## One-time setup

1. Download Ollama from [ollama.com](https://ollama.com) and install it.
   It starts by itself and sits in the system tray.
2. Download the model (one time, about 2 GB):

   ```
   ollama pull llama3.2
   ```

3. Check it works:

   ```
   ollama run llama3.2 "Say hi in five words"
   ```

After that, Ollama just needs to be running (open it from the Start menu
if it isn't in the tray) whenever you use the scripts.

## The one idea: the code works out the facts, the AI only writes

Small models are good at turning facts into readable sentences. They're
**bad at numbers and logic**. Handed raw data, they tend to:

- say the losing team won,
- swap two players' points,
- make up a series score,
- mix up which game was played most recently,
- invent injuries or "a hard-fought fourth quarter" that never happened.

So the work is split:

| The code does (in JavaScript, always right) | The AI does |
| --- | --- |
| Pick the winner and the margin | Write sentences |
| Sort players by points and keep the top ones | Choose which facts to mention first |
| Work out the series score using the site's own bracket code | Make it sound like a game write-up |
| Say outright which game was most recent, who's waiting in the next round, if it's a deciding game | |

Each script builds a short list of plain-English **facts**, then sends
that list with a few strict rules (the **prompt**). Add `--facts` to any
run to print the list. If the text is wrong, check this first:

- **The facts are wrong** → a bug in the script (or in the data on the live site).
- **The facts are right but the text isn't** → the model made a mistake.
  Run it again (you get a different answer every time) or tighten the prompt.

### Why the prompts have the rules they do

Each rule in the prompts is there to stop a specific mistake:

| Rule in the prompt | Mistake it prevents |
| --- | --- |
| "Use only the facts below. Do not invent any names, numbers or events." | Made-up details |
| "Do not predict a final score" (preview) | Guessed scores like "expect a 78-74 thriller" |
| "Refer to players by name only, never he or she" (preview) | It guessed players' genders |
| "Reply with only the preview itself, no title or introduction" (preview) | It started with "Here is your preview:" |
| "3 to 4 sentences" / "2 to 3 short sentences" | Long, padded answers |

## `scripts/ollama.mjs` line by line

The shared helper. It's short:

```js
const OLLAMA = 'http://localhost:11434';
export const MODEL = process.env.OLLAMA_MODEL || 'llama3.2';
```

Where Ollama listens, and which model to use. `OLLAMA_MODEL` lets you try
another model without editing the file. `MODEL` is exported so the scripts
can print "Writing recap with llama3.2...".

```js
export async function askOllama(prompt) {
  let res;
  try {
    res = await fetch(`${OLLAMA}/api/generate`, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ model: MODEL, prompt, stream: false }),
    });
  } catch {
    throw new Error('Could not reach Ollama. Is it running? Open the Ollama app and try again.');
  }
```

Sends the prompt to Ollama's `/api/generate` endpoint. That's a POST
request with a JSON body, just like the admin dashboard sends to our own
API. `stream: false` means "send the whole answer at once" instead of word
by word. If `fetch` throws, nothing answered on port 11434, which almost
always means Ollama isn't open, so the message says that.

```js
  const body = await res.json();
  if (!res.ok) throw new Error(`Ollama: ${body.error} (try: ollama pull ${MODEL})`);
  return body.response.trim();
}
```

Ollama answered. If it answered with an error, the usual cause is that the
model isn't downloaded, so the message suggests the `ollama pull` command.
Otherwise the text is in `body.response`. `.trim()` removes blank lines
around it.

## Errors you might see

| Message | Fix |
| --- | --- |
| `Could not reach Ollama. Is it running?` | Open the Ollama app |
| `Ollama: model "llama3.2" not found (try: ollama pull llama3.2)` | Run `ollama pull llama3.2` |
| `Could not load ... from the live site (404)` | Wrong game id, or the live site is down |
| `Game g1 has no box score yet` | The recap needs a box score. Enter it first |
| `Game g80 was already played. Try: node scripts/recap.mjs g80` | Previews are only for upcoming games |

The first run after turning on your laptop is slow (10–30 seconds) while
the model loads into memory. Later runs are faster.

Next: [the recap script →](./02-recap.md)
