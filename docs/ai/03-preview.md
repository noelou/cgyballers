# `scripts/preview.mjs`: a short preview of an upcoming game

[← AI write-ups](./README.md)

**What it's for:** a 2–3 sentence preview of an upcoming **playoff** game:
what's at stake, who's waiting in the next round, and one player to watch
on each team.

**When to run:** before a scheduled playoff game.

**How to run:** from the project root, on your laptop, with Ollama open.

```
node scripts/preview.mjs g84            # print the preview
node scripts/preview.mjs g84 --facts    # print the facts sent to the AI first
```

| Option | Meaning |
| --- | --- |
| `--facts` | Also print the list of facts the AI was given |

**Safety:** safe. It only reads from the live site and prints text.

It refuses games that were already played (use
[`recap.mjs`](./02-recap.md) for those). It still runs for
elimination-round games, but it was written for playoffs, so there's no
series to talk about and the text will be thinner.

## What it does

Same three steps as the recap (**load → facts → ask the AI**), but there's
more to work out, so there are more small functions.

### Settings at the top (lines 15–17)

```js
const TOP_PLAYERS = 1;
const MIN_GAMES = 3;
```

- `TOP_PLAYERS`: how many top scorers to list per team. One keeps the
  preview short and gives the AI one clear "player to watch".
- `MIN_GAMES`: ignore players with fewer than 3 games. Without it, someone
  who played once and scored 30 shows up as the "top scorer".

It also imports `STAGE_LABELS` from `src/utils/playoffs.js`, the same
file the website uses, so the preview says "Semifinals" exactly like the
site does.

### `liveJson` (lines 28–32)

Fetches one `/api/...` URL from the live site and returns the JSON. At the
bottom, the script calls it five times **at the same time** with
`Promise.all`:

| URL | Used for |
| --- | --- |
| `/api/games` | This game, plus earlier games between the two teams |
| `/api/playoffs` | The bracket: series, wins, who plays whom next |
| `/api/standings` | Each team's elimination-round record and rank |
| `/api/players` | Which team each player is on |
| `/api/player-stats` | Points/rebounds/assists per game |

### `weekday` (lines 34–36)

Turns `2026-11-15` into `Sunday`. The AI often gets weekdays wrong
when it has to work them out itself.

### `scoreLine` (lines 38–46)

Turns a played game into one line, winner first:

```
2026-11-08 (Semifinals): Bulua Ballers won 85-79 over Carmen Kings
```

Forfeits get their own wording, because they have no real score.

### `seriesFacts` (lines 49–65)

Finds the playoff series this game belongs to, using the bracket that the
site's own code has already worked out (`/api/playoffs`). From it:

- which game of the series this is, and the format ("Game 2 of a best-of-3
  Semifinals series"),
- the series score ("Bulua Ballers leads the series 1-0" or "Series tied 1-1"),
- **whether it's a deciding game.** If both teams are one win away from
  winning the series, it adds: *"This is a deciding game: whoever wins
  advances, the loser is eliminated."*

### `nextRoundFacts` (lines 67–78)

Looks one step ahead in the bracket: which series does this one's winner
feed into?

- If the opponent there **isn't known yet**: "The winner advances to the Finals."
- If it **is known**: "The winner advances to the Finals to face Carmen
  Kings, who already beat Lapasan 2-0 in the other Semifinals series."

This gives the preview its "what's at stake" sentence.

### `topScorers` (lines 80–87)

For one team: players on that team with at least `MIN_GAMES` games, sorted
by points per game, keeping the top `TOP_PLAYERS`:

```
Juan Dela Cruz: 21.4 points, 7.2 rebounds, 3.1 assists per game (9 games)
```

### `buildFacts` (lines 89–124)

Puts it all together:

1. Who's playing, and when and where (with the weekday).
2. The series facts and next-round facts.
3. Both teams' season records.
4. **Earlier games in this series**, oldest first. Only games in the same
   stage (e.g. Semifinals) between these two teams, so a meeting from
   the elimination round months ago doesn't confuse things.
5. A separate **"Most recent meeting:"** line. The model kept describing
   the first game as the last one, even with the games in order, so the
   code says it outright.
6. Each team's top scorer.

### `writePreview` (lines 126–137)

The prompt. Stricter than the recap's, because a preview invites guessing:

```
You write short game previews for a local amateur basketball league in Cagayan de Oro.
Write a preview of this upcoming game in 2 to 3 short sentences.
Use only the facts below. Do not invent any names, numbers, injuries or events, and do not predict a final score.
Say what is at stake and who is waiting in the next round, and name one player to watch on each team.
Refer to players by name only, never he or she.
Reply with only the preview itself, no title or introduction.
```

[How it works](./01-how-it-works.md#why-the-prompts-have-the-rules-they-do)
explains what each rule fixes.

### Run it all (lines 139–159)

Loads the five API responses, finds the game (`Game g84 not found` if the id
is wrong), refuses played games, builds the facts, prints them with
`--facts`, then prints the preview.

## Ideas for later

- `TOP_PLAYERS = 2` for a longer preview with more names.
- Add each team's playoff record so far, not only the elimination round.
