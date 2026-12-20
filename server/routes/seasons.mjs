// Seasons: the list (public), plus creating one and switching the current
// one (login required). Games belong to a season; teams and players don't.
import express from 'express';
import { pool } from '../../scripts/db.mjs';
import { requireAuth } from '../auth.mjs';

const router = express.Router();

// Which season a request is about: ?season=5 if that season exists,
// otherwise the current one, otherwise the newest. null if there are none.
export async function resolveSeasonId(req) {
  const { category, season } = req.query;
  const asked = Number(season);
  if (Number.isInteger(asked)) {
    // ?category=open&season=5 is the season numbered 5 in that category;
    // a bare ?season=6 (older links) is the season's id.
    const found = category
      ? await pool.query('SELECT id FROM seasons WHERE division = $1 AND number = $2', [category, asked])
      : await pool.query('SELECT id FROM seasons WHERE id = $1', [asked]);
    if (found.rows.length) return found.rows[0].id;
  }
  const result = await pool.query('SELECT id FROM seasons ORDER BY is_current DESC, id DESC LIMIT 1');
  return result.rows[0]?.id ?? null;
}

export const DIVISIONS = ['open', '40up'];

// gameCount of 0 means the season hasn't started: the site shows "coming soon".
router.get('/api/seasons', async (req, res) => {
  const result = await pool.query(`
    SELECT s.id, s.number, s.name, s.division, s.is_current AS "isCurrent",
           (SELECT COUNT(*) FROM games g WHERE g.season_id = s.id)::int AS "gameCount",
           (SELECT COUNT(*) FROM season_teams st WHERE st.season_id = s.id)::int AS "teamCount"
    FROM seasons s ORDER BY s.number DESC, s.division
  `);
  res.json(result.rows);
});

// Starts a new season and makes it the current one (new games, the home
// page and the default view all follow the current season).
router.post('/api/seasons', requireAuth, async (req, res) => {
  const name = String(req.body.name ?? '').trim();
  const division = req.body.division ?? 'open';
  const number = Number(req.body.number);
  const copyFrom = Number(req.body.copyFrom);
  if (!Number.isInteger(number) || number < 1) {
    return res.status(400).json({ error: 'number must be a positive whole number' });
  }
  if (!name) return res.status(400).json({ error: 'name is required' });
  if (!DIVISIONS.includes(division)) {
    return res.status(400).json({ error: `division must be one of: ${DIVISIONS.join(', ')}` });
  }

  const client = await pool.connect();
  try {
    await client.query('BEGIN');
    const next = await client.query('SELECT COALESCE(MAX(id), 0) + 1 AS next FROM seasons');
    const id = next.rows[0].next;
    await client.query('UPDATE seasons SET is_current = false WHERE is_current');
    await client.query('INSERT INTO seasons (id, number, name, division, is_current) VALUES ($1, $2, $3, $4, true)',
      [id, number, name, division]);
    // Start from another season's teams and players; the admin then adjusts the differences.
    if (Number.isInteger(copyFrom)) {
      await client.query('INSERT INTO season_teams (season_id, team_id) SELECT $1, team_id FROM season_teams WHERE season_id = $2', [id, copyFrom]);
      await client.query('INSERT INTO season_players (season_id, player_id, team_id, number) SELECT $1, player_id, team_id, number FROM season_players WHERE season_id = $2', [id, copyFrom]);
    }
    await client.query('COMMIT');
    res.status(201).json({ id });
  } catch (err) {
    await client.query('ROLLBACK');
    if (err.code === '23505') return res.status(400).json({ error: 'That season already exists for this division' });
    throw err;
  } finally {
    client.release();
  }
});

// Rosters, edited from the admin. Teams in a season:
router.post('/api/seasons/:id/teams', requireAuth, async (req, res) => {
  const seasonId = Number(req.params.id);
  const { teamId } = req.body;
  try {
    await pool.query('INSERT INTO season_teams (season_id, team_id) VALUES ($1, $2) ON CONFLICT DO NOTHING', [seasonId, teamId]);
  } catch (err) {
    if (err.code === '23503') return res.status(400).json({ error: 'Unknown season or team' });
    throw err;
  }
  res.status(201).json({ ok: true });
});

router.delete('/api/seasons/:id/teams/:teamId', requireAuth, async (req, res) => {
  const seasonId = Number(req.params.id);
  const { teamId } = req.params;
  const played = await pool.query(
    'SELECT 1 FROM games WHERE season_id = $1 AND (home_team_id = $2 OR away_team_id = $2) LIMIT 1', [seasonId, teamId]);
  if (played.rows.length) return res.status(400).json({ error: 'This team has games in the season. Delete those first.' });
  await pool.query('DELETE FROM season_players WHERE season_id = $1 AND team_id = $2', [seasonId, teamId]);
  await pool.query('DELETE FROM season_teams WHERE season_id = $1 AND team_id = $2', [seasonId, teamId]);
  res.json({ ok: true });
});

// Players in a season (adds them, or changes their team / number).
router.post('/api/seasons/:id/players', requireAuth, async (req, res) => {
  const seasonId = Number(req.params.id);
  const { playerId, team, number } = req.body;
  if (!playerId || !team) return res.status(400).json({ error: 'playerId and team are required' });
  try {
    await pool.query('INSERT INTO season_teams (season_id, team_id) VALUES ($1, $2) ON CONFLICT DO NOTHING', [seasonId, team]);
    await pool.query(
      `INSERT INTO season_players (season_id, player_id, team_id, number) VALUES ($1, $2, $3, $4)
       ON CONFLICT (season_id, player_id) DO UPDATE SET team_id = EXCLUDED.team_id, number = EXCLUDED.number`,
      [seasonId, playerId, team, number || null]);
  } catch (err) {
    if (err.code === '23503') return res.status(400).json({ error: 'Unknown season, team or player' });
    throw err;
  }
  res.status(201).json({ ok: true });
});

router.delete('/api/seasons/:id/players/:playerId', requireAuth, async (req, res) => {
  const seasonId = Number(req.params.id);
  const { playerId } = req.params;
  const played = await pool.query(
    `SELECT 1 FROM boxscore_lines bl JOIN games g ON g.id = bl.game_id
     WHERE g.season_id = $1 AND bl.player_id = $2 LIMIT 1`, [seasonId, playerId]);
  if (played.rows.length) return res.status(400).json({ error: 'This player has box scores in the season, so they stay on its roster.' });
  await pool.query('DELETE FROM season_players WHERE season_id = $1 AND player_id = $2', [seasonId, playerId]);
  res.json({ ok: true });
});

router.put('/api/seasons/:id/current', requireAuth, async (req, res) => {
  const id = Number(req.params.id);
  const client = await pool.connect();
  try {
    await client.query('BEGIN');
    await client.query('UPDATE seasons SET is_current = false WHERE is_current');
    const result = await client.query('UPDATE seasons SET is_current = true WHERE id = $1 RETURNING id', [id]);
    if (result.rows.length === 0) {
      await client.query('ROLLBACK');
      return res.status(404).json({ error: 'Season not found' });
    }
    await client.query('COMMIT');
    res.json({ ok: true });
  } catch (err) {
    await client.query('ROLLBACK');
    throw err;
  } finally {
    client.release();
  }
});

export default router;
