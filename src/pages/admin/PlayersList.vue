<script setup>
import { ref, computed, watch } from 'vue'
import Avatar from '../../components/Avatar.vue'
import TeamBadge from '../../components/TeamBadge.vue'
import SeasonSelect from '../../components/SeasonSelect.vue'
import { useSeasons } from '../../data/season'
import './admin.css'

const { active, title } = useSeasons()
const teams = ref([])
const players = ref([])
const allTeams = ref([]) // every team: adding a player also puts their team in the season
const allPlayers = ref([]) // every player ever added, to put one on this season's roster
const loaded = ref(false)
const search = ref('')
const teamFilter = ref('all')
const error = ref('')
const addId = ref('')
const addSearch = ref('')
const addTeam = ref('')
const addNumber = ref(null)

async function load() {
  if (!active.value) return
  const id = active.value.id
  const [teamsRes, playersRes, allRes, allTeamsRes] = await Promise.all([
    fetch(`/api/teams?season=${id}`),
    fetch(`/api/players?season=${id}`),
    fetch('/api/players?all=1'),
    fetch('/api/teams?all=1'),
  ])
  teams.value = await teamsRes.json()
  players.value = await playersRes.json()
  allPlayers.value = await allRes.json()
  allTeams.value = await allTeamsRes.json()
  if (teamFilter.value !== 'all' && !teams.value.some((t) => t.id === teamFilter.value)) teamFilter.value = 'all'
  loaded.value = true
}
watch(() => active.value?.id, load, { immediate: true })

const notInSeason = computed(() => allPlayers.value.filter((p) => !players.value.some((x) => x.id === p.id)))
const addMatches = computed(() => {
  const q = addSearch.value.trim().toLowerCase()
  // Everyone matching; people already on this season's roster are shown but can't be picked.
  return allPlayers.value
    .filter((p) => p.name.toLowerCase().includes(q))
    .map((p) => ({ ...p, already: players.value.some((x) => x.id === p.id) }))
    .sort((a, b) => a.already - b.already)
    .slice(0, 8)
})
const pickedPlayer = computed(() => allPlayers.value.find((p) => p.id === addId.value))
function pickPlayer(p) {
  addId.value = p.id
  addSearch.value = ''
}

// Picking someone suggests their latest team and number.
watch(addId, (id) => {
  const p = allPlayers.value.find((x) => x.id === id)
  addNumber.value = p?.number ?? null
  addTeam.value = allTeams.value.some((t) => t.id === p?.team) ? p.team : ''
})

async function send(url, method, body) {
  error.value = ''
  const res = await fetch(url, {
    method,
    credentials: 'include',
    headers: { 'Content-Type': 'application/json' },
    body: body ? JSON.stringify(body) : undefined,
  })
  if (!res.ok) {
    error.value = (await res.json().catch(() => ({}))).error ?? 'Something went wrong'
    return false
  }
  return true
}

async function addToSeason() {
  if (!addId.value || !addTeam.value) return
  const ok = await send(`/api/seasons/${active.value.id}/players`, 'POST', {
    playerId: addId.value,
    team: addTeam.value,
    number: addNumber.value,
  })
  if (ok) {
    addId.value = ''
    addSearch.value = ''
    await load()
  }
}

async function removeFromSeason(p) {
  if (!confirm(`Remove ${p.name} from ${title.value}? Their profile and other seasons are kept.`)) return
  if (await send(`/api/seasons/${active.value.id}/players/${p.id}`, 'DELETE')) await load()
}

// Matches name or jersey number, e.g. "jess" or "23".
function matches(p, q) {
  return p.name.toLowerCase().includes(q) || String(p.number ?? '') === q
}

const visibleTeams = computed(() => {
  const q = search.value.trim().toLowerCase()
  return teams.value
    .filter((t) => teamFilter.value === 'all' || t.id === teamFilter.value)
    .map((t) => ({
      ...t,
      players: players.value
        .filter((p) => p.team === t.id && (!q || matches(p, q)))
        .sort((a, b) => (a.number ?? 999) - (b.number ?? 999) || a.name.localeCompare(b.name)),
    }))
    // While searching, hide teams with no matches; otherwise show empty rosters too.
    .filter((t) => !q || t.players.length)
})

const shownCount = computed(() => visibleTeams.value.reduce((n, t) => n + t.players.length, 0))
const addPlayerLink = computed(() =>
  teamFilter.value === 'all' ? '/admin/players/new' : `/admin/players/new?team=${teamFilter.value}`
)
</script>

<template>
  <div class="container">
    <router-link to="/admin" class="admin-back">&larr; Back to Games</router-link>
    <div class="admin-list-head">
      <h1 class="admin-title">Players</h1>
      <router-link :to="addPlayerLink" class="btn btn-primary">+ Add Player</router-link>
    </div>

    <SeasonSelect />

    <p v-if="error" class="admin-error">{{ error }}</p>

    <div class="card add-box">
      <div class="add-title">Add a player to {{ title }}</div>

      <template v-if="!addId">
        <label class="add-label" for="add-search">1. Type the player's name</label>
        <input id="add-search" v-model="addSearch" type="search" class="admin-input" placeholder="Search players not in this season…" autocomplete="off" />
        <ul v-if="addSearch.trim()" class="add-results">
          <li v-for="p in addMatches" :key="p.id">
            <button type="button" class="add-result" :disabled="p.already" @click="pickPlayer(p)">
              <Avatar :name="p.name" :pic="p.pic" :size="28" />
              <span>{{ p.name }}</span>
              <span class="add-result-team">{{ p.already ? `Already in ${title}` : p.teamName }}</span>
            </button>
          </li>
          <li v-if="!addMatches.length" class="add-none">
            No one found in the whole player list. For a brand new player use <b>+ Add Player</b> at the top.
          </li>
        </ul>
      </template>

      <div v-else class="add-picked">
        <div class="add-picked-name">
          <Avatar :name="pickedPlayer.name" :pic="pickedPlayer.pic" :size="32" />
          <b>{{ pickedPlayer.name }}</b>
          <button type="button" class="players-clear" @click="addId = ''">Change</button>
        </div>
        <label class="add-label">
          2. Team in {{ title }}
          <select v-model="addTeam" class="admin-input">
            <option value="" disabled>Choose a team…</option>
            <option v-for="t in allTeams" :key="t.id" :value="t.id">
              {{ t.name }}{{ teams.some((x) => x.id === t.id) ? '' : ' (will be added to the season)' }}
            </option>
          </select>
        </label>
        <label class="add-label">
          3. Jersey number
          <input v-model.number="addNumber" type="number" min="0" class="admin-input" placeholder="#" />
        </label>
        <button type="button" class="btn btn-primary" :disabled="!addTeam" @click="addToSeason">Add to {{ title }}</button>
      </div>
    </div>

    <div class="admin-toolbar">
      <input
        v-model="search"
        type="search"
        class="admin-input admin-search"
        placeholder="Search by name or number…"
        aria-label="Search players"
      />
      <select v-model="teamFilter" class="admin-input" aria-label="Filter by team">
        <option value="all">All teams</option>
        <option v-for="t in teams" :key="t.id" :value="t.id">{{ t.name }}</option>
      </select>
    </div>
    <p v-if="loaded" class="players-count">
      {{ shownCount }} {{ shownCount === 1 ? 'player' : 'players' }}
      <template v-if="search.trim() || teamFilter !== 'all'">
        · <button type="button" class="players-clear" @click="(search = ''), (teamFilter = 'all')">Clear filters</button>
      </template>
    </p>

    <div v-if="!loaded" class="card empty-state">Loading&hellip;</div>
    <div v-else-if="!visibleTeams.length" class="card empty-state">No players match “{{ search }}”.</div>

    <section v-for="t in visibleTeams" :key="t.id" class="players-team">
      <div class="players-team-head">
        <div class="players-team-name">
          <TeamBadge :team="t" :size="28" />
          <h2>{{ t.name }}</h2>
          <span class="players-team-count">{{ t.players.length }}</span>
        </div>
        <router-link :to="`/admin/players/new?team=${t.id}`" class="btn btn-sm">+ Add Player</router-link>
      </div>

      <div class="card table-scroll">
        <table>
          <thead>
            <tr>
              <th style="width: 56px">#</th>
              <th>Name</th>
              <th>Position</th>
              <th></th>
            </tr>
          </thead>
          <tbody>
            <tr v-for="p in t.players" :key="p.id">
              <td class="players-num">{{ p.number ?? '–' }}</td>
              <td>
                <div class="players-name">
                  <Avatar :name="p.name" :pic="p.pic" :size="32" />
                  {{ p.name }}
                </div>
              </td>
              <td class="players-pos">{{ p.positionLabel || p.position || '–' }}</td>
              <td style="text-align: right">
                <router-link :to="`/admin/players/${p.id}/edit`" class="btn btn-sm">Edit</router-link>
                <button type="button" class="btn btn-sm" style="margin-left: 6px" @click="removeFromSeason(p)">Remove</button>
              </td>
            </tr>
            <tr v-if="!t.players.length">
              <td colspan="4" class="players-empty">No players yet.</td>
            </tr>
          </tbody>
        </table>
      </div>
    </section>
  </div>
</template>

<style scoped>
.add-box {
  display: grid;
  gap: 10px;
  padding: 16px 18px;
  margin: 16px 0;
  max-width: 520px;
}

.add-title {
  font-size: 16px;
  font-weight: 800;
}

.add-label {
  display: grid;
  gap: 6px;
  font-size: 13px;
  font-weight: 700;
  color: var(--text-muted);
}

.add-results {
  list-style: none;
  margin: 0;
  padding: 0;
  border: 1px solid var(--border);
  border-radius: var(--radius-md);
  overflow: hidden;
}

.add-result {
  display: flex;
  align-items: center;
  gap: 10px;
  width: 100%;
  padding: 8px 12px;
  border: 0;
  border-bottom: 1px solid var(--border);
  background: var(--bg-elevated);
  color: var(--text);
  font: inherit;
  font-weight: 700;
  text-align: left;
  cursor: pointer;
}

.add-result:disabled {
  opacity: 0.5;
  cursor: not-allowed;
}

.add-result:hover:not(:disabled) {
  background: var(--bg-card-hover);
}

.add-result-team {
  margin-left: auto;
  color: var(--text-dim);
  font-size: 12px;
  font-weight: 600;
}

.add-none {
  padding: 10px 12px;
  color: var(--text-muted);
  font-size: 14px;
}

.add-picked {
  display: grid;
  gap: 12px;
}

.add-picked-name {
  display: flex;
  align-items: center;
  gap: 10px;
}

.players-count {
  color: var(--text-muted);
  font-size: 13px;
  margin: 0 0 8px;
}

.players-clear {
  padding: 0;
  border: none;
  background: none;
  color: var(--accent-strong);
  font: inherit;
  font-weight: 700;
  cursor: pointer;
}

.players-team {
  margin-top: 28px;
}

.players-team-head {
  display: flex;
  justify-content: space-between;
  align-items: center;
  gap: 12px;
  margin-bottom: 12px;
}

.players-team-name {
  display: flex;
  align-items: center;
  gap: 10px;
  min-width: 0;
}

.players-team-name h2 {
  font-size: 17px;
  font-weight: 800;
  margin: 0;
}

.players-team-count {
  padding: 1px 8px;
  border-radius: var(--radius-sm);
  font-size: 12px;
  font-weight: 700;
  color: var(--text-muted);
  background: var(--bg-elevated);
  border: 1px solid var(--border);
}

.players-num {
  font-weight: 800;
  color: var(--text-muted);
  font-variant-numeric: tabular-nums;
}

.players-name {
  display: flex;
  align-items: center;
  gap: 10px;
  font-weight: 700;
}

.players-pos {
  color: var(--text-muted);
}

.players-empty {
  color: var(--text-dim);
  text-align: center;
  padding: 20px;
}

.btn-sm {
  padding: 6px 12px;
  font-size: 13px;
}
</style>
