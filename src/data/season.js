// Which season the site is showing. One choice shared by every page for the
// rest of the visit (and kept in the URL as ?category=open&season=5 so a link
// to an old season can be shared). Until someone picks, the server's current season is used.
import { computed, ref } from 'vue'
import { cachedJson } from './apiCache'

// The choice is a category plus that category's season number, e.g.
// { category: 'open', number: 5 }. An old link with only ?season=<id> still works.
function fromUrl() {
  const q = new URLSearchParams(window.location.search)
  const season = q.get('season')
  if (!season) return null
  const category = q.get('category')
  return category ? { category, number: Number(season) } : { id: Number(season) }
}
const selected = ref(fromUrl())

// The query string the API understands for the current choice.
export function seasonQuery(sel = selected.value) {
  if (!sel) return ''
  if (sel.id !== undefined) return `season=${encodeURIComponent(sel.id)}`
  return `category=${encodeURIComponent(sel.category)}&season=${encodeURIComponent(sel.number)}`
}

function withSeason(path) {
  const q = seasonQuery()
  return q ? `${path}${path.includes('?') ? '&' : '?'}${q}` : path
}

// Like cachedJson, but follows the selected season: picking another season
// swaps the data (from cache if that season was already loaded).
// Pass { current: true } for pages that always show the current season (Home).
export function seasonJson(path, fallback, { current = false } = {}) {
  if (current) return cachedJson(path, fallback)
  const entry = computed(() => cachedJson(withSeason(path), fallback))
  return {
    data: computed(() => entry.value.data.value),
    loaded: computed(() => entry.value.loaded.value),
  }
}

export const DIVISIONS = [
  { key: 'open', label: 'Open Age' },
  { key: '40up', label: '40 Up' },
]

export function useSeasons() {
  const seasonsEntry = cachedJson('/api/seasons', [])
  const seasons = seasonsEntry.data
  const current = computed(() => seasons.value.find((s) => s.isCurrent) ?? seasons.value[0])
  const active = computed(() => {
    const sel = selected.value
    const found = sel && seasons.value.find((s) => (sel.id !== undefined ? s.id === sel.id : s.division === sel.category && s.number === sel.number))
    return found ?? current.value
  })

  const activeDivision = computed(() => active.value?.division ?? 'open')
  // The seasons of the selected category, newest first (each category numbers its own).
  const divisionSeasons = computed(() =>
    seasons.value.filter((s) => s.division === activeDivision.value).sort((x, y) => y.number - x.number)
  )
  // Like "Season 1 · 40 Up", for page subtitles.
  const title = computed(() => {
    if (!active.value) return ''
    return `${active.value.name} · ${DIVISIONS.find((d) => d.key === active.value.division)?.label ?? ''}`
  })
  // A season with no games yet: pages say "coming soon" instead of showing empty tables.
  const comingSoon = computed(() => !!active.value && active.value.gameCount === 0)
  // Teams and Players only need a roster, not games: coming soon until a team is added.
  const rosterSoon = computed(() => !!active.value && active.value.teamCount === 0)

  // Switch category: open its newest season that has games, else its newest season.
  function selectDivision(key) {
    const inDivision = seasons.value.filter((s) => s.division === key).sort((x, y) => y.number - x.number)
    const target = inDivision.find((s) => s.gameCount > 0) ?? inDivision[0]
    if (target) select(target.id)
  }

  function select(id) {
    const season = seasons.value.find((s) => String(s.id) === String(id))
    if (!season) return
    selected.value = { category: season.division, number: season.number }
    // Admin pages keep a plain URL; the choice only lives in memory there.
    if (window.location.pathname.startsWith('/admin')) return
    const url = new URL(window.location.href)
    url.searchParams.set('category', season.division)
    url.searchParams.set('season', season.number)
    window.history.replaceState(window.history.state, '', url)
  }

  return { seasons, current, active, activeDivision, divisionSeasons, title, comingSoon, rosterSoon, select, selectDivision, loaded: seasonsEntry.loaded }
}
