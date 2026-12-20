<script setup>
// Wraps every admin page: sidebar on the left (top bar on phones), page on the right.
import { ref, onMounted } from 'vue'
import { useRouter } from 'vue-router'
import './AdminLayout.css'

const router = useRouter()
const username = ref('')

const LINKS = [
  { to: '/admin', label: 'Games', exact: true },
  { to: '/admin/teams', label: 'Teams' },
  { to: '/admin/players', label: 'Players' },
  { to: '/admin/seasons', label: 'Seasons' },
]

onMounted(async () => {
  const res = await fetch('/api/me', { credentials: 'include' })
  if (!res.ok) {
    router.push('/admin/login')
    return
  }
  username.value = (await res.json()).username
})

async function logout() {
  await fetch('/api/logout', { method: 'POST', credentials: 'include' })
  router.push('/admin/login')
}
</script>

<template>
  <div class="admin-shell">
    <aside class="admin-side">
      <router-link to="/admin" class="admin-brand">
        <span class="admin-brand-name">CGYBallers</span>
        <span class="admin-brand-tag">Admin</span>
      </router-link>

      <nav class="admin-nav" aria-label="Admin">
        <router-link
          v-for="l in LINKS"
          :key="l.to"
          :to="l.to"
          :class="['admin-nav-link', { 'is-active': l.exact ? $route.path === l.to || $route.path.startsWith('/admin/games') : $route.path.startsWith(l.to) }]"
        >
          {{ l.label }}
        </router-link>
      </nav>

      <div class="admin-side-foot">
        <router-link to="/" class="admin-nav-link">View site &nearr;</router-link>
        <div v-if="username" class="admin-user">Signed in as <b>{{ username }}</b></div>
        <button class="btn btn-sm" @click="logout">Log out</button>
      </div>
    </aside>

    <section class="admin-main">
      <router-view />
    </section>
  </div>
</template>
