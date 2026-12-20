<script setup>
import ScrollToTop from './components/ScrollToTop.vue'
import Navbar from './components/Navbar.vue'
import Footer from './components/Footer.vue'
import { computed } from 'vue'
import { useRoute } from 'vue-router'

const route = useRoute()
const isAdmin = computed(() => route.path.startsWith('/admin') && route.path !== '/admin/login')
</script>

<template>
  <ScrollToTop />
  <router-view v-if="isAdmin" />
  <template v-else>
    <Navbar />
    <main class="page">
      <router-view />
    </main>
    <Footer />
  </template>
</template>
