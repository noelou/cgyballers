<script setup>
import { ref, computed, onMounted, watch } from 'vue'
import './admin.css'

const seasons = ref([])
const name = ref('')
const number = ref(1)
const division = ref('open')
const copyFrom = ref('')
const showForm = ref(false)
const DIVISION_LABELS = { open: 'Open Age', '40up': '40 Up' }
const error = ref('')
const saving = ref(false)

// Suggest the next season number for the chosen category (each numbers its own).
const suggested = ref(1)
const existing = computed(() => {
  const mine = seasons.value.filter((x) => x.division === division.value).sort((a, b) => b.number - a.number)
  return mine.length ? mine.map((x) => `Season ${x.number}`).join(', ') : 'no seasons yet'
})
function suggestNumber() {
  const mine = seasons.value.filter((x) => x.division === division.value).map((x) => x.number)
  suggested.value = Math.max(0, ...mine) + 1
  number.value = suggested.value
}
watch(division, suggestNumber)

async function load() {
  seasons.value = await (await fetch('/api/seasons')).json()
  suggestNumber()
}
onMounted(load)

async function send(url, method, body) {
  error.value = ''
  saving.value = true
  const res = await fetch(url, {
    method,
    credentials: 'include',
    headers: { 'Content-Type': 'application/json' },
    body: body ? JSON.stringify(body) : undefined,
  })
  saving.value = false
  if (!res.ok) {
    error.value = (await res.json().catch(() => ({}))).error ?? 'Something went wrong'
    return false
  }
  return true
}

async function create() {
  if (!name.value.trim()) name.value = `Season ${number.value}`
  const ok = confirm(
    `Start "${name.value.trim()}" (${DIVISION_LABELS[division.value]}) and make it the current season? New games, the home page and the default view will switch to it.`
  )
  if (ok && (await send('/api/seasons', 'POST', { name: name.value.trim(), number: Number(number.value), division: division.value, copyFrom: copyFrom.value || undefined }))) {
    name.value = ''
    copyFrom.value = ''
    showForm.value = false
    await load()
  }
}

async function makeCurrent(s) {
  if (await send(`/api/seasons/${s.id}/current`, 'PUT')) await load()
}
</script>

<template>
  <div class="container">
    <router-link to="/admin" class="admin-back">&larr; Back to Games</router-link>
    <div class="admin-list-head">
      <h1 class="admin-title">Seasons</h1>
      <button v-if="!showForm" type="button" class="btn btn-primary" @click="showForm = true">+ Start a new season</button>
    </div>
    <p class="section-sub" style="margin-top: 14px">
      Old seasons keep all their games, standings, playoffs and stats. Visitors can switch between them with the
      Season dropdown. The current season is where new games go and what the home page shows.
    </p>

    <div class="card table-scroll" style="margin-top: 24px">
      <table>
        <thead>
          <tr>
            <th>No.</th>
            <th>Name</th>
            <th>Category</th>
            <th>Games</th>
            <th></th>
          </tr>
        </thead>
        <tbody>
          <tr v-for="s in seasons" :key="s.id">
            <td>{{ s.number }}</td>
            <td style="font-weight: 700">
              {{ s.name }}
              <span v-if="s.isCurrent" class="badge" style="margin-left: 8px">Current</span>
            </td>
            <td>{{ DIVISION_LABELS[s.division] }}</td>
            <td>{{ s.gameCount || 'Coming soon' }}</td>
            <td style="text-align: right">
              <button v-if="!s.isCurrent" class="btn" style="padding: 6px 12px; font-size: 13px" :disabled="saving" @click="makeCurrent(s)">
                Make current
              </button>
            </td>
          </tr>
        </tbody>
      </table>
    </div>

    <form v-if="showForm" class="card admin-form" style="max-width: 520px; margin-top: 32px" @submit.prevent="create">
      <h2 style="font-size: 18px; font-weight: 800; margin: 0">Start a new season</h2>
      <p class="admin-hint">
        {{ DIVISION_LABELS[division] }} already has: <b>{{ existing }}</b>. Those are ready to use, so only create a new
        one here when you need a season after them.
      </p>

      <label>
        Category
        <select v-model="division">
          <option value="open">Open Age</option>
          <option value="40up">40 Up</option>
        </select>
      </label>

      <label>
        Season number
        <input v-model.number="number" type="number" min="1" required />
        <small>The next new season in {{ DIVISION_LABELS[division] }} is number {{ suggested }}.</small>
      </label>

      <label>
        Season name
        <input v-model="name" type="text" :placeholder="`Season ${number || ''}`" />
        <small>Shown on the site. Leave it as "Season {{ number || 'N' }}", or add a title like "Season {{ number || 'N' }}, Amlans Cup".</small>
      </label>

      <label>
        Teams and players
        <select v-model="copyFrom">
          <option value="">Start empty (add them yourself)</option>
          <option v-for="s in seasons" :key="s.id" :value="s.id">Copy from {{ DIVISION_LABELS[s.division] }} · {{ s.name }}</option>
        </select>
        <small>Copying saves time: you then only remove the people who left and add the new ones.</small>
      </label>

      <p class="admin-hint">The new season becomes the <b>current</b> season: new games, the home page and the default view switch to it.</p>
      <p v-if="error" class="admin-error">{{ error }}</p>
      <div style="display: flex; gap: 10px">
        <button class="btn btn-primary" type="submit" :disabled="saving || !number">Create season</button>
        <button class="btn" type="button" @click="showForm = false">Cancel</button>
      </div>
    </form>
  </div>
</template>
