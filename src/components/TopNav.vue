<script setup>
import { computed } from 'vue'
import { useRoute } from 'vue-router'
import { routeItems } from '../routes'

const route = useRoute()
const currentPath = computed(() => route.path)
</script>

<template>
  <header class="top-nav">
    <div class="brand">
      <span class="brand-tag">Hypershift</span>
      <h1>Cipher Scraping Ops</h1>
      <p>Webscraping in der Praxis — API, HTML, Search Flow</p>
    </div>
    <nav class="nav-links">
      <RouterLink
        v-for="item in routeItems"
        :key="item.path"
        :to="item.path"
        :class="['nav-link', { active: currentPath === item.path }]"
      >
        {{ item.name }}
      </RouterLink>
    </nav>
  </header>
</template>
