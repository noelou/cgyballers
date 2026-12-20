// Writes a short preview of an upcoming game with a free AI model running on
// this laptop. It pulls the game, the playoff series, both teams' records and
// their top scorers from the live site's API, turns them into a plain list of
// facts, and asks Ollama to write the preview. Nothing is saved or posted
// anywhere: the preview is only printed.
//
// Usage:
//   node scripts/preview.mjs g84             preview game g84
//   node scripts/preview.mjs g84 --facts     also print the facts sent to the AI
//
// Needs Ollama running with the model pulled (ollama pull llama3.2).
import { askOllama, MODEL } from './ollama.mjs';
import { STAGE_LABELS } from '../src/utils/playoffs.js';

const LIVE = process.env.LIVE_URL || 'http://localhost:3001';
const TOP_PLAYERS = 1;
const MIN_GAMES = 3; // ignore players who've barely played when picking top scorers

const args = process.argv.slice(2);
const showFacts = args.includes('--facts');
const gameId = args.find((a) => !a.startsWith('--'));

if (!gameId) {
  console.error('Usage: node scripts/preview.mjs <gameId> [--facts]');
  process.exit(1);
}

async function liveJson(path) {
  const res = await fetch(LIVE + path);
  if (!res.ok) throw new Error(`Could not load ${path} from the live site (${res.status})`);
  return res.json();
}

function weekday(date) {
  return new Date(`${date}T00:00:00Z`).toLocaleDateString('en-US', { weekday: 'long', timeZone: 'UTC' });
}

function scoreLine(g) {
  if (g.status === 'forfeit') return `${g.date}: won by forfeit by ${g.winner === g.home ? g.homeName : g.awayName}`;
  const [w, l] =
    g.homeScore > g.awayScore
      ? [[g.homeName, g.homeScore], [g.awayName, g.awayScore]]
      : [[g.awayName, g.awayScore], [g.homeName, g.homeScore]];
  return `${g.date} (${STAGE_LABELS[g.stage]}): ${w[0]} won ${w[1]}-${l[1]} over ${l[0]}`;
}

// The series this game belongs to, worked out by the site's own bracket
// code, so the AI is told the series score instead of guessing it.
function seriesFacts(playoffs, game) {
  const series = playoffs.series.find((s) => s.games.some((g) => g.id === game.id));
  if (!series) return [];
  const { top, bottom } = series;
  const number = series.games.find((g) => g.id === game.id).number;
  const lead =
    top.wins === bottom.wins
      ? `Series tied ${top.wins}-${bottom.wins}`
      : `${top.wins > bottom.wins ? top.name : bottom.name} leads the series ${Math.max(top.wins, bottom.wins)}-${Math.min(top.wins, bottom.wins)}`;
  const facts = [`This is Game ${number} of a ${series.formatLabel} ${STAGE_LABELS[series.stage]} series. ${lead}.`];
  if (top.needs - top.wins === 1 && bottom.needs - bottom.wins === 1) {
    facts.push('This is a deciding game: whoever wins advances, the loser is eliminated.');
  }
  facts.push(...nextRoundFacts(playoffs, series));
  return facts;
}

// Who the winner meets next, if that team is already known.
function nextRoundFacts(playoffs, series) {
  const next = playoffs.series.find((s) => s.top.from === series.id || s.bottom.from === series.id);
  if (!next) return [];
  const waiting = next.top.from === series.id ? next.bottom : next.top;
  if (!waiting.team) return [`The winner advances to the ${STAGE_LABELS[next.stage]}.`];
  const beat = playoffs.series.find((s) => s.id === waiting.from);
  const [winner, loser] = beat.top.team === waiting.team ? [beat.top, beat.bottom] : [beat.bottom, beat.top];
  return [
    `The winner advances to the ${STAGE_LABELS[next.stage]} to face ${waiting.name}, ` +
      `who already beat ${loser.name} ${winner.wins}-${loser.wins} in the other ${STAGE_LABELS[beat.stage]} series.`,
  ];
}

function topScorers(teamId, players, stats) {
  return players
    .filter((p) => p.team === teamId && stats[p.id]?.gp >= MIN_GAMES)
    .map((p) => ({ name: p.name, ...stats[p.id] }))
    .sort((a, b) => b.ppg - a.ppg)
    .slice(0, TOP_PLAYERS)
    .map((p) => `${p.name}: ${p.ppg} points, ${p.rpg} rebounds, ${p.apg} assists per game (${p.gp} games)`);
}

function buildFacts({ game, games, playoffs, standings, players, stats }) {
  const record = (teamId) => {
    const s = standings.find((t) => t.team === teamId);
    return `${s.name}: ${s.wins}-${s.losses} in the elimination round, ranked #${s.rank}`;
  };
  // Only this round's games, so the preview stays about this series.
  const meetings = games.filter(
    (g) =>
      g.id !== game.id &&
      g.stage === game.stage &&
      [g.home, g.away].includes(game.home) &&
      [g.home, g.away].includes(game.away) &&
      (g.status === 'final' || g.status === 'forfeit')
  );

  return [
    `Upcoming game: ${game.homeName} vs ${game.awayName}`,
    `When: ${weekday(game.date)}, ${game.date} at ${game.time}, ${game.venue}`,
    ...seriesFacts(playoffs, game),
    '',
    'Season records:',
    record(game.home),
    record(game.away),
    '',
    'Earlier games in this series, oldest first:',
    ...(meetings.length ? meetings.map(scoreLine) : ['None']),
    // Small models mix up which game came last, so say it outright.
    ...(meetings.length ? [`Most recent meeting: ${scoreLine(meetings.at(-1))}`] : []),
    '',
    `${game.homeName} top scorer this season:`,
    ...topScorers(game.home, players, stats),
    '',
    `${game.awayName} top scorer this season:`,
    ...topScorers(game.away, players, stats),
  ].join('\n');
}

async function writePreview(facts) {
  const prompt = `You write short game previews for a local amateur basketball league in Cagayan de Oro.
Write a preview of this upcoming game in 2 to 3 short sentences.
Use only the facts below. Do not invent any names, numbers, injuries or events, and do not predict a final score.
Say what is at stake and who is waiting in the next round, and name one player to watch on each team.
Refer to players by name only, never he or she.
Reply with only the preview itself, no title or introduction.

${facts}`;

  return askOllama(prompt);
}

try {
  const [games, playoffs, standings, players, stats] = await Promise.all([
    liveJson('/api/games'),
    liveJson('/api/playoffs'),
    liveJson('/api/standings'),
    liveJson('/api/players'),
    liveJson('/api/player-stats'),
  ]);
  const game = games.find((g) => g.id === gameId);
  if (!game) throw new Error(`Game ${gameId} not found`);
  if (game.status !== 'scheduled') throw new Error(`Game ${gameId} was already played. Try: node scripts/recap.mjs ${gameId}`);

  const facts = buildFacts({ game, games, playoffs, standings, players, stats });
  if (showFacts) console.log(`--- Facts sent to the AI ---\n${facts}\n`);

  console.log(`Writing preview with ${MODEL}...\n`);
  console.log(await writePreview(facts));
} catch (err) {
  console.error(err.message);
  process.exit(1);
}
