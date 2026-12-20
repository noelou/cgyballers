<script setup>
// Category tabs (Open Age / 40 Up) and, beside them, a Season dropdown for
// that category. Seasons with no games yet are marked "coming soon".
import { DIVISIONS, useSeasons } from '../data/season'
import './SeasonSelect.css'
import './PhaseToggle.css'

const { active, activeDivision, divisionSeasons, select, selectDivision } = useSeasons()
</script>

<template>
  <div class="season-bar">
    <div class="season-bar-group">
      <span class="season-bar-label">Category</span>
      <div class="phase-toggle" role="tablist" aria-label="Category">
        <button
          v-for="d in DIVISIONS"
          :key="d.key"
          type="button"
          role="tab"
          :aria-selected="activeDivision === d.key"
          :class="['phase-tab', { active: activeDivision === d.key }]"
          @click="selectDivision(d.key)"
        >
          {{ d.label }}
        </button>
      </div>
    </div>
    <label class="season-bar-pick">
      <span class="season-bar-label">Season</span>
      <select :value="active?.id" @change="select($event.target.value)">
        <option v-for="s in divisionSeasons" :key="s.id" :value="s.id">
          {{ s.name }}{{ s.gameCount === 0 ? ' (coming soon)' : '' }}
        </option>
      </select>
    </label>
  </div>
</template>
