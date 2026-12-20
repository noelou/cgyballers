<script setup>
// Shown instead of tables when the selected season has no games yet.
import { useSeasons } from '../data/season'

const { title } = useSeasons()
</script>

<template>
  <div class="card coming-soon">
    <div class="coming-soon-title">Coming soon</div>
    <p>{{ title }}: the data hasn't been entered yet. Check back once the games begin.</p>
  </div>
</template>

<style scoped>
.coming-soon {
  padding: 40px 20px;
  text-align: center;
}
.coming-soon-title {
  font-size: 22px;
  font-weight: 800;
  margin-bottom: 8px;
}
.coming-soon p {
  margin: 0;
  color: var(--text-muted);
}
</style>
