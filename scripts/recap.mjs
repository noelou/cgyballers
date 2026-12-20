// Writes a short game recap with a free AI model running on this laptop.
// It pulls the game's box score from the live site's API, turns it into a
// plain list of facts, and asks Ollama (http://localhost:11434) to write the
// recap. Nothing is saved or posted anywhere: the recap is only printed.
//
// Usage:
//   node scripts/recap.mjs g1              recap game g1
//   node scripts/recap.mjs g1 --facts      also print the facts sent to the AI
//
// Needs Ollama running with the model pulled (ollama pull llama3.2).
// Set OLLAMA_MODEL to try a different model.
import { askOllama, MODEL } from './ollama.mjs';

const LIVE = process.env.LIVE_URL || 'https://cgyballers.gacs.me';

const args = process.argv.slice(2);
const showFacts = args.includes('--facts');
const gameId = args.find((a) => !a.startsWith('--'));

if (!gameId) {
  console.error('Usage: node scripts/recap.mjs <gameId> [--facts]');
  process.exit(1);
}

async function getBoxscore(id) {
  const res = await fetch(`${LIVE}/api/games/${id}/boxscore`);
  if (!res.ok) throw new Error(`Could not load game ${id} from the live site (${res.status})`);
  return res.json();
}

// One team's players who actually played, best scorer first.
function teamLines(roster, lines) {
  return roster
    .filter((p) => lines[p.id])
    .map((p) => ({ name: p.name, ...lines[p.id] }))
    .sort((a, b) => b.pts - a.pts);
}

function statLine(p) {
  return `${p.name}: ${p.pts} pts, ${p.reb} reb, ${p.ast} ast, ${p.stl} stl, ${p.blk} blk, ${p.tpm} threes`;
}

// Small models mix up numbers easily, so the winner and the score are
// worked out here and handed over as facts instead of left to the AI.
function buildFacts({ game, homeRoster, awayRoster, lines }) {
  const home = { name: game.homeName, score: game.homeScore, players: teamLines(homeRoster, lines) };
  const away = { name: game.awayName, score: game.awayScore, players: teamLines(awayRoster, lines) };
  const [winner, loser] = home.score > away.score ? [home, away] : [away, home];

  return [
    `Date: ${game.date}, at ${game.venue}`,
    `Final score: ${winner.name} ${winner.score}, ${loser.name} ${loser.score}`,
    `Winner: ${winner.name} (by ${winner.score - loser.score} points)`,
    '',
    `${winner.name} top players:`,
    ...winner.players.slice(0, 4).map(statLine),
    '',
    `${loser.name} top players:`,
    ...loser.players.slice(0, 4).map(statLine),
  ].join('\n');
}

async function writeRecap(facts) {
  const prompt = `You write short game recaps for a local amateur basketball league in Cagayan de Oro.
Write a recap of this game in one paragraph of 3 to 4 sentences.
Use only the facts below. Do not invent any names, numbers or events.
Mention the final score and the top performers on both teams.

${facts}`;

  return askOllama(prompt);
}

try {
  const boxscore = await getBoxscore(gameId);
  if (Object.keys(boxscore.lines).length === 0) throw new Error(`Game ${gameId} has no box score yet`);

  const facts = buildFacts(boxscore);
  if (showFacts) console.log(`--- Facts sent to the AI ---\n${facts}\n`);

  console.log(`Writing recap with ${MODEL}...\n`);
  console.log(await writeRecap(facts));
} catch (err) {
  console.error(err.message);
  process.exit(1);
}
