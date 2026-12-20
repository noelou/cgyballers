<script setup>
import { computed } from 'vue'
import PlayoffBracket from '../components/PlayoffBracket.vue'
import { seasonJson, useSeasons } from '../data/season'
import SeasonSelect from '../components/SeasonSelect.vue'
import ComingSoon from '../components/ComingSoon.vue'

const { title, comingSoon } = useSeasons()
const bracketEntry = seasonJson('/api/playoffs', { projected: true, ready: false, series: [] })
const bracket = bracketEntry.data
const loading = computed(() => !bracketEntry.loaded.value)
</script>

<template>
  <div class="container">
    <h1 class="section-title" style="font-size: 34px">Playoffs</h1>
    <p class="section-sub">{{ title }}.</p>
    <SeasonSelect />

    <ComingSoon v-if="comingSoon" />
    <div v-else-if="loading" class="empty-state card">Loading&hellip;</div>
    <div v-else-if="!bracket.ready" class="empty-state card">The bracket needs all 12 teams in the standings.</div>

    <template v-else>
      <p v-if="bracket.projected" class="badge" style="margin-bottom: 20px">
        Projected — seeds follow the current standings until the elimination round ends
      </p>
      <PlayoffBracket :series="bracket.series" />
    </template>
  </div>
</template>
