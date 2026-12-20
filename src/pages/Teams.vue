<script setup>
import { computed } from 'vue'
import TeamBadge from '../components/TeamBadge.vue'
import { seasonJson, useSeasons } from '../data/season'
import SeasonSelect from '../components/SeasonSelect.vue'
import ComingSoon from '../components/ComingSoon.vue'
import './Teams.css'

const teamsEntry = seasonJson('/api/teams', [])
const { title, rosterSoon: comingSoon } = useSeasons()
const standingsEntry = seasonJson('/api/standings', [])
const teams = teamsEntry.data
const standings = standingsEntry.data
const standingsByTeam = computed(() => Object.fromEntries(standings.value.map((s) => [s.team, s])))
const loading = computed(() => !teamsEntry.loaded.value || !standingsEntry.loaded.value)
</script>

<template>
  <div class="container">
    <h1 class="section-title" style="font-size: 34px">Teams</h1>
    <p class="section-sub">Records for {{ title }}.</p>
    <SeasonSelect />

    <ComingSoon v-if="comingSoon" />
    <div v-else-if="loading" class="empty-state card">Loading&hellip;</div>

    <div v-else class="grid teams-grid">
      <router-link
        v-for="t in teams"
        :key="t.id"
        :to="`/teams/${t.id}`"
        class="card team-card"
      >
        <TeamBadge :team="t" :size="48" />
        <div>
          <div class="team-card-name">{{ t.name }}</div>
          <div class="team-card-meta">
            {{ standingsByTeam[t.id] ? `${standingsByTeam[t.id].wins}-${standingsByTeam[t.id].losses}` : '0-0' }}
            &middot; {{ t.playerIds.length }} players
          </div>
        </div>
      </router-link>
    </div>
  </div>
</template>
