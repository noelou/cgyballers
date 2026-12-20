// Every team (name, color, logo), shared by all pages. Starts from the bundled
// list so the first paint has the original teams, then is replaced by the full
// list from the API, which includes teams added later in the admin.
import { reactive, ref } from 'vue'
import seed from './teams.json'

export const teams = reactive(seed.map((t) => ({ ...t })))
export const teamById = reactive(Object.fromEntries(teams.map((t) => [t.id, t])))
export const teamsLoaded = ref(false)

fetch('/api/teams?all=1')
  .then((res) => res.json())
  .then((list) => {
    teams.splice(0, teams.length, ...list)
    for (const key of Object.keys(teamById)) delete teamById[key]
    for (const t of teams) teamById[t.id] = t
    teamsLoaded.value = true
  })
  .catch(() => {
    teamsLoaded.value = true
  })
