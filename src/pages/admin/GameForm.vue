<script setup>
import { ref, computed, watch, onMounted } from 'vue'
import { useRoute, useRouter } from 'vue-router'
import { STAGE_LABELS } from '../../utils/playoffs'
import { DIVISIONS, useSeasons } from '../../data/season'
import './admin.css'

const route = useRoute()
const router = useRouter()
// undefined when adding a new game.
const gameId = route.params.gameId
const isEdit = !!gameId
// A new game goes into the season chosen here; it starts on the one shown on the Games page.
const { seasons, active } = useSeasons()
const seasonId = ref(null)
const seasonChoices = computed(() => {
  const label = (d) => DIVISIONS.find((x) => x.key === d)?.label ?? d
  return [...seasons.value]
    .sort((a, b) => a.division.localeCompare(b.division) || b.number - a.number)
    .map((s) => ({ id: s.id, label: `${label(s.division)} · ${s.name}` }))
})
watch(active, (a) => { if (seasonId.value === null && a) seasonId.value = a.id }, { immediate: true })
const teams = ref([])
// Teams can't change once a box score exists (the server rejects it too).
const hasBoxscore = ref(false)

const date = ref('')
const time = ref('')
const venue = ref('I.S. Covered Court')
const home = ref('')
const away = ref('')
const stage = ref('elimination')
const saving = ref(false)
const error = ref('')

async function loadSeasonTeams() {
  if (seasonId.value === null) return
  teams.value = await (await fetch(`/api/teams?season=${seasonId.value}`)).json()
  if (!teams.value.some((t) => t.id === home.value)) home.value = ''
  if (!teams.value.some((t) => t.id === away.value)) away.value = ''
}

onMounted(async () => {
  if (isEdit) {
    teams.value = await (await fetch('/api/teams?all=1')).json()
  } else {
    // Only the teams in the chosen season can be picked.
    watch(seasonId, loadSeasonTeams, { immediate: true })
    return
  }
  const gamesRes = await fetch('/api/games')

  const g = (await gamesRes.json()).find((game) => game.id === gameId)
  if (!g) {
    error.value = 'Game not found'
    return
  }
  date.value = g.date
  time.value = g.time?.slice(0, 5) ?? ''
  venue.value = g.venue ?? ''
  home.value = g.home
  away.value = g.away
  stage.value = g.stage ?? 'elimination'
  hasBoxscore.value = g.hasBoxscore
})

async function submit() {
  saving.value = true
  error.value = ''
  try {
    const res = await fetch(isEdit ? `/api/games/${gameId}` : '/api/games', {
      method: isEdit ? 'PUT' : 'POST',
      headers: { 'Content-Type': 'application/json' },
      credentials: 'include',
      body: JSON.stringify({
        date: date.value,
        time: time.value,
        venue: venue.value,
        home: home.value,
        away: away.value,
        stage: stage.value,
        season: seasonId.value,
      }),
    })
    if (!res.ok) {
      error.value = (await res.json()).error ?? 'Failed to save'
      return
    }
    router.push('/admin')
  } finally {
    saving.value = false
  }
}
</script>

<template>
  <div class="container" style="max-width: 420px">
    <router-link to="/admin" class="admin-back">&larr; Back to Games</router-link>
    <h1 class="admin-title">{{ isEdit ? 'Edit Game' : 'Add Game' }}</h1>

    <form @submit.prevent="submit" class="card admin-form">
      <label v-if="!isEdit">
        Category and season
        <select v-model="seasonId" required>
          <option v-for="s in seasonChoices" :key="s.id" :value="s.id">{{ s.label }}</option>
        </select>
      </label>
      <label>
        Stage
        <select v-model="stage">
          <option v-for="(label, key) in STAGE_LABELS" :key="key" :value="key">{{ label }}</option>
        </select>
      </label>
      <label>
        Date
        <input type="date" v-model="date" required />
      </label>
      <label>
        Time
        <input type="time" v-model="time" required />
      </label>
      <label>
        Venue
        <input type="text" v-model="venue" />
      </label>
      <label>
        Home team
        <select v-model="home" required :disabled="hasBoxscore">
          <option value="" disabled>{{ teams.length ? 'Select team...' : 'No teams in this season yet' }}</option>
          <option v-for="t in teams" :key="t.id" :value="t.id">{{ t.name }}</option>
        </select>
      </label>
      <label>
        Away team
        <select v-model="away" required :disabled="hasBoxscore">
          <option value="" disabled>Select team...</option>
          <option v-for="t in teams" :key="t.id" :value="t.id">{{ t.name }}</option>
        </select>
      </label>
      <p v-if="hasBoxscore" class="admin-hint">Teams are locked because this game already has a box score.</p>

      <p v-if="error" class="admin-error">{{ error }}</p>
      <button type="submit" class="btn btn-primary" :disabled="saving">
        {{ saving ? 'Saving...' : isEdit ? 'Save Changes' : 'Add Game' }}
      </button>
    </form>
  </div>
</template>
