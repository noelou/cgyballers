<script setup>
import { computed } from 'vue'
import { teams } from '../data/teams'
import TeamBadge from '../components/TeamBadge.vue'
import { seasonJson, useSeasons } from '../data/season'
import SeasonSelect from '../components/SeasonSelect.vue'
import ComingSoon from '../components/ComingSoon.vue'

const { title, comingSoon } = useSeasons()
const standingsEntry = seasonJson('/api/standings', [])
const standings = standingsEntry.data
const loading = computed(() => !standingsEntry.loaded.value)
// Teams the league ruled to the bottom (admin: Edit Team > Rank last).
const rankedLast = computed(() => standings.value.filter((r) => r.rankedLast))
</script>

<template>
  <div class="container">
    <h1 class="section-title" style="font-size: 34px">Standings</h1>
    <p class="section-sub">{{ title }}.</p>
    <SeasonSelect />

    <ComingSoon v-if="comingSoon" />
    <div v-else-if="loading" class="empty-state card">Loading&hellip;</div>

    <div v-else class="card table-scroll">
      <table>
        <thead>
          <tr>
            <th>#</th>
            <th>Team</th>
            <th>GP</th>
            <th>W</th>
            <th>L</th>
          </tr>
        </thead>
        <tbody>
          <tr v-for="row in standings" :key="row.team">
            <td>{{ row.rank }}</td>
            <td>
              <router-link
                :to="`/teams/${row.team}`"
                style="display: flex; align-items: center; gap: 8px; font-weight: 700"
              >
                <TeamBadge :team="teams.find((t) => t.id === row.team)" :size="24" />
                {{ row.name }}<span v-if="row.rankedLast" style="color: var(--text-muted)">*</span>
              </router-link>
            </td>
            <td>{{ row.gp }}</td>
            <td>{{ row.wins }}</td>
            <td>{{ row.losses }}</td>
          </tr>
        </tbody>
      </table>
    </div>

    <p v-if="!comingSoon && !loading && rankedLast.length" class="section-sub" style="margin-top: 12px">
      * {{ rankedLast.map((r) => r.name).join(', ') }}
      {{ rankedLast.length === 1 ? 'is' : 'are' }} ranked last by league ruling for backing out,
      regardless of win&ndash;loss record.
    </p>
  </div>
</template>
