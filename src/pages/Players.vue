<script setup>
import { computed, ref } from 'vue'
import { teams } from '../data/teams'
import PlayerCard from '../components/PlayerCard.vue'
import { useSeasonStats } from '../data/seasonStats'
import SeasonSelect from '../components/SeasonSelect.vue'
import ComingSoon from '../components/ComingSoon.vue'
import { seasonJson, useSeasons } from '../data/season'
import { getStats } from '../utils/playerStats'
import { MIN_GP, REBOUND_MIN_GP } from '../utils/leaders'
import './Players.css'

const SORTS = {
  ppg: { label: 'Points', short: 'PPG', desc: 'points per game' },
  rpg: { label: 'Rebounds', short: 'RPG', desc: 'rebounds per game', minGp: REBOUND_MIN_GP },
  apg: { label: 'Assists', short: 'APG', desc: 'assists per game' },
  spg: { label: 'Steals', short: 'SPG', desc: 'steals per game' },
  bpg: { label: 'Blocks', short: 'BPG', desc: 'blocks per game' },
  tpm: { label: '3-Pointers Made', short: '3PM', desc: 'three-pointers made (total)', total: true },
}

const playersEntry = seasonJson('/api/players', [])
const { stats: playerStats, loaded: statsLoaded } = useSeasonStats()
const players = playersEntry.data
const loading = computed(() => !playersEntry.loaded.value || !statsLoaded.value)

const query = ref('')
const teamFilter = ref('all')
const sortKey = ref('ppg')

const sort = computed(() => SORTS[sortKey.value])
const minGp = computed(() => sort.value.minGp ?? MIN_GP)

const filtered = computed(() => {
  const q = query.value.trim().toLowerCase()
  const bySort = (a, b) => {
    const sa = getStats(playerStats.value, a.id)
    const sb = getStats(playerStats.value, b.id)
    return sb[sortKey.value] - sa[sortKey.value] || sb.ppg - sa.ppg
  }
  const matches = players.value
    .filter((p) => (q ? p.name.toLowerCase().includes(q) : true))
    .filter((p) => (teamFilter.value === 'all' ? true : p.team === teamFilter.value))

  return {
    qualified: matches.filter((p) => getStats(playerStats.value, p.id).gp >= minGp.value).sort(bySort),
    unqualified: matches.filter((p) => getStats(playerStats.value, p.id).gp < minGp.value).sort(bySort),
  }
})

const { rosterSoon: comingSoon } = useSeasons()
const total = computed(() => filtered.value.qualified.length + filtered.value.unqualified.length)
</script>

<template>
  <div class="container">
    <h1 class="section-title" style="font-size: 34px">Players</h1>
    <p v-if="!comingSoon" class="section-sub">
      {{ players.length }} players across {{ new Set(players.map((p) => p.team)).size }} teams. Leaders ranked by {{ sort.desc }} &middot;
      min. {{ minGp }} {{ minGp === 1 ? 'game' : 'games' }} played.
    </p>

    <SeasonSelect />

    <ComingSoon v-if="comingSoon" />

    <div v-if="!comingSoon" class="players-filters">
      <input type="text" placeholder="Search player name..." v-model="query" />
      <select v-model="teamFilter">
        <option value="all">All Teams</option>
        <option v-for="t in teams" :key="t.id" :value="t.id">{{ t.name }}</option>
      </select>
      <select v-model="sortKey">
        <option v-for="(s, key) in SORTS" :key="key" :value="key">Sort: {{ s.label }}</option>
      </select>
    </div>

    <div v-if="comingSoon" />
    <div v-else-if="loading" class="empty-state card">Loading&hellip;</div>
    <div v-else-if="total === 0" class="empty-state card">No players match your filters.</div>
    <template v-else>
      <div v-if="filtered.qualified.length > 0" class="grid players-grid">
        <PlayerCard
          v-for="p in filtered.qualified"
          :key="p.id"
          :player="p"
          :stats="getStats(playerStats, p.id)"
          :statKey="sortKey"
          :statLabel="sort.short"
        />
      </div>

      <template v-if="filtered.unqualified.length > 0">
        <div class="players-section-label">
          Not yet qualified &middot; under {{ minGp }} {{ minGp === 1 ? 'game' : 'games' }}
        </div>
        <div class="grid players-grid players-grid-dim">
          <PlayerCard
            v-for="p in filtered.unqualified"
            :key="p.id"
            :player="p"
            :stats="getStats(playerStats, p.id)"
            :statKey="sortKey"
            :statLabel="sort.short"
          />
        </div>
      </template>
    </template>
  </div>
</template>
