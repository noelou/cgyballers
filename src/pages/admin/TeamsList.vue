<script setup>
import { ref, computed, watch } from 'vue'
import TeamBadge from '../../components/TeamBadge.vue'
import SeasonSelect from '../../components/SeasonSelect.vue'
import { useSeasons } from '../../data/season'
import './admin.css'

const { active, title } = useSeasons()
const teams = ref([]) // the teams in the selected season
const allTeams = ref([]) // every team, to add one to the season
const loaded = ref(false)
const error = ref('')

async function load() {
  if (!active.value) return
  const [inSeason, all] = await Promise.all([
    fetch(`/api/teams?season=${active.value.id}`),
    fetch('/api/teams?all=1'),
  ])
  teams.value = await inSeason.json()
  allTeams.value = await all.json()
  loaded.value = true
}
watch(() => active.value?.id, load, { immediate: true })

const notInSeason = computed(() => allTeams.value.filter((t) => !teams.value.some((x) => x.id === t.id)))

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

async function addToSeason(teamId) {
  if (await send(`/api/seasons/${active.value.id}/teams`, 'POST', { teamId })) await load()
}

async function removeFromSeason(t) {
  if (!confirm(`Remove ${t.name} (and its players) from ${title.value}? Their profiles are kept.`)) return
  if (await send(`/api/seasons/${active.value.id}/teams/${t.id}`, 'DELETE')) await load()
}
</script>

<template>
  <div class="container">
    <router-link to="/admin" class="admin-back">&larr; Back to Games</router-link>
    <div class="admin-list-head">
      <h1 class="admin-title">Teams</h1>
      <router-link to="/admin/teams/new" class="btn btn-primary">+ Add Team</router-link>
    </div>

    <SeasonSelect />

    <p v-if="error" class="admin-error">{{ error }}</p>

    <h2 class="teams-step">Teams in {{ title }} <span class="teams-step-count">{{ teams.length }}</span></h2>

    <div v-if="loaded && !teams.length" class="card empty-state">No teams in {{ title }} yet. Add them from the list below.</div>
    <div v-else class="card table-scroll" style="margin-top: 16px">
      <table>
        <thead>
          <tr>
            <th>Team</th>
            <th>Venue</th>
            <th>Players</th>
            <th></th>
          </tr>
        </thead>
        <tbody>
          <tr v-for="t in teams" :key="t.id">
            <td>
              <div style="display: flex; align-items: center; gap: 10px; font-weight: 700">
                <TeamBadge :team="t" :size="28" />
                {{ t.name }}
                <span :style="{ background: t.color, width: '10px', height: '10px', borderRadius: '50%' }" :title="t.color" />
              </div>
            </td>
            <td>{{ t.venue }}</td>
            <td>{{ t.playerIds.length }}</td>
            <td style="text-align: right">
              <router-link to="/admin/players" class="btn btn-primary" style="padding: 6px 12px; font-size: 13px">Add / edit players</router-link>
              <router-link :to="`/admin/teams/${t.id}/edit`" class="btn" style="padding: 6px 12px; font-size: 13px; margin-left: 6px">Edit team</router-link>
              <button type="button" class="btn" style="padding: 6px 12px; font-size: 13px; margin-left: 6px" @click="removeFromSeason(t)">Remove</button>
            </td>
          </tr>
        </tbody>
      </table>
    </div>

    <h2 v-if="notInSeason.length" class="teams-step" style="margin-top: 32px">
      Not in {{ title }} yet <span class="teams-step-count">{{ notInSeason.length }}</span>
    </h2>
    <p v-if="notInSeason.length" class="admin-hint">Click <b>+ Add to {{ title }}</b> next to a team to put it in this season. Then use <b>Add / edit players</b> to choose its players.</p>
    <div v-if="notInSeason.length" class="card table-scroll">
      <table>
        <tbody>
          <tr v-for="t in notInSeason" :key="t.id">
            <td>
              <div style="display: flex; align-items: center; gap: 10px; font-weight: 700">
                <TeamBadge :team="t" :size="28" />
                {{ t.name }}
              </div>
            </td>
            <td style="text-align: right">
              <button type="button" class="btn btn-primary" style="padding: 6px 12px; font-size: 13px" @click="addToSeason(t.id)">
                + Add to {{ title }}
              </button>
            </td>
          </tr>
        </tbody>
      </table>
    </div>
  </div>
</template>

<style scoped>
.teams-step {
  display: flex;
  align-items: center;
  gap: 10px;
  font-size: 17px;
  font-weight: 800;
  margin: 24px 0 12px;
}

.teams-step-count {
  padding: 1px 8px;
  border-radius: var(--radius-sm);
  font-size: 12px;
  font-weight: 700;
  color: var(--text-muted);
  background: var(--bg-elevated);
  border: 1px solid var(--border);
}
</style>
