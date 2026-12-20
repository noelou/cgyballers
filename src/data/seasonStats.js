// Player stats for the selected season: every game counts, elimination round
// and playoffs together (in this league they are one season of stats).
// Follows the selected season (see season.js); { current: true } always uses
// the current one, for the home page.
import { seasonJson } from './season'

export function useSeasonStats(options) {
  const entry = seasonJson('/api/player-stats', {}, options)
  return { stats: entry.data, loaded: entry.loaded }
}
