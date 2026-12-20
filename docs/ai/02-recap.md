# `scripts/recap.mjs`: a short recap of a played game

[← AI write-ups](./README.md)

**What it's for:** a 3–4 sentence summary of a finished game (final score
and the best players on both teams) to post on Facebook or the News page.

**When to run:** after the game's box score has been entered on the live
site.

**How to run:** from the project root, on your laptop, with Ollama open.
The game id is in the game's URL (`g1`, `g52`, ...).

```
node scripts/recap.mjs g52            # print the recap
node scripts/recap.mjs g52 --facts    # print the facts sent to the AI first
```

| Option | Meaning |
| --- | --- |
| `--facts` | Also print the list of facts the AI was given. Use it to check the recap |

**Safety:** safe. It only reads from the live site and prints text.

## What it does

Three steps: **load the box score → turn it into facts → ask the AI.**

### 1. Read the command line (lines 14–23)

```js
const LIVE = process.env.LIVE_URL || 'https://cgyballers.gacs.me';
const args = process.argv.slice(2);
const showFacts = args.includes('--facts');
const gameId = args.find((a) => !a.startsWith('--'));
```

`process.argv` is everything you typed. `.slice(2)` drops `node` and the
script name, leaving e.g. `['g52', '--facts']`. The game id is the first
word that doesn't start with `--`. Without one, it prints how to use it and
stops.

### 2. Load the box score: `getBoxscore` (lines 25–30)

Fetches `/api/games/g52/boxscore` from the live site: the same data the
site's box score page shows. It contains:

- `game`: teams, final score, date, venue
- `homeRoster`, `awayRoster`: each team's players
- `lines`: each player's stats for this game, keyed by player id

### 3. Turn it into facts

**`teamLines` (lines 32–37):** for one team, keeps only players who have
a stat line (so players who didn't play are left out), adds their name, and
sorts them by points, highest first.

**`statLine` (lines 39–41):** turns one player into a line of text:

```
Juan Dela Cruz: 24 pts, 8 reb, 3 ast, 2 stl, 0 blk, 4 threes
```

**`buildFacts` (lines 45–61):** the important part. It works out **the
winner and the margin in code**, not in the AI:

```js
const [winner, loser] = home.score > away.score ? [home, away] : [away, home];
```

Then it lists the facts winner first, with the **top 4 players** on each
team. The finished list looks like this (made-up example; run with
`--facts` to see a real one):

```
Date: 2026-10-12, at Xavier Ateneo Gym
Final score: Bulua Ballers 85, Carmen Kings 79
Winner: Bulua Ballers (by 6 points)

Bulua Ballers top players:
Juan Dela Cruz: 24 pts, 8 reb, 3 ast, 2 stl, 0 blk, 4 threes
...

Carmen Kings top players:
...
```

Why the winner goes first, and why "Winner:" is spelled out even though
the score already shows it: given only "85, 79", small models sometimes
still name the wrong team as the winner.

### 4. Ask the AI: `writeRecap` (lines 63–72)

Puts the rules in front of the facts and sends it all through
[`askOllama`](./01-how-it-works.md#scriptsollamamjs-line-by-line):

```
You write short game recaps for a local amateur basketball league in Cagayan de Oro.
Write a recap of this game in one paragraph of 3 to 4 sentences.
Use only the facts below. Do not invent any names, numbers or events.
Mention the final score and the top performers on both teams.
```

The first line gives the model a role and tells it the kind of league
(amateur, local), so it doesn't write like an NBA broadcaster.

### 5. Run it all (lines 74–86)

Loads the box score, stops with `Game g52 has no box score yet` if no
stats were entered, builds the facts (prints them with `--facts`), then
prints the recap. Any error is printed as one readable line, and the script
exits with code 1.

## Ideas for later

- Add a team's record after the game ("Bulua improves to 6-2") from
  `/api/standings`, like the preview already does.
- For playoff games, add the series score using the same code as
  [`preview.mjs`](./03-preview.md#seriesfacts-lines-4965).

Next: [the preview script →](./03-preview.md)
