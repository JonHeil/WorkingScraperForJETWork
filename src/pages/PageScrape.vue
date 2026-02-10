<script setup>
import { onMounted, ref, watch } from 'vue'
import { useRoute } from 'vue-router'

const route = useRoute()
const url = ref('https://www.globus.de/')
const logEnabled = ref(true)
const loading = ref(false)
const error = ref('')
const data = ref(null)

async function runScrape(targetUrl) {
  const value = (targetUrl || url.value).trim()
  if (!value) {
    error.value = 'Bitte eine URL eingeben.'
    return
  }
  error.value = ''
  data.value = null
  loading.value = true
  try {
    const logParam = logEnabled.value ? '&log=1' : ''
    const response = await fetch(
      `/api/scrape-page?url=${encodeURIComponent(value)}${logParam}`
    )
    const result = await response.json()
    if (!response.ok) {
      const details = result?.status ? ` (Status ${result.status})` : ''
      throw new Error(`${result?.error || 'Scrape error'}${details}`)
    }
    data.value = result
  } catch (err) {
    error.value = err.message || 'Unbekannter Fehler'
  } finally {
    loading.value = false
  }
}

onMounted(() => {
  const fromQuery = route.query.url
  if (route.query.log === '0') {
    logEnabled.value = false
  }
  if (fromQuery) {
    url.value = fromQuery
    runScrape(fromQuery)
  }
})

watch(
  () => route.query.url,
  (next) => {
    if (next) {
      url.value = next
      runScrape(next)
    }
  }
)
</script>

<template>
  <section class="panel">
    <h2>2) Direktes Seiten-Scraping</h2>
    <p class="lead">
      HTML laden, selektieren, extrahieren. Schnell und flexibel —
      aber abhaengig von Struktur, robots.txt und Blockern.
    </p>

    <div class="form-row">
      <input v-model="url" type="text" placeholder="https://example.com" />
      <button class="btn primary" @click="runScrape()" :disabled="loading">
        {{ loading ? 'Scraping...' : 'Scrape' }}
      </button>
    </div>

    <p v-if="error" class="error">{{ error }}</p>

    <div v-if="data" class="result-grid">
      <div class="result-card">
        <h3>Title</h3>
        <p>{{ data.title || '—' }}</p>
      </div>
      <div class="result-card">
        <h3>Description</h3>
        <p>{{ data.description || '—' }}</p>
      </div>
      <div class="result-card">
        <h3>H1</h3>
        <ul>
          <li v-for="item in data.h1" :key="item">{{ item }}</li>
        </ul>
      </div>
      <div class="result-card">
        <h3>Links (Top 5)</h3>
        <ul>
          <li v-for="link in data.links" :key="link">{{ link }}</li>
        </ul>
      </div>
      <div class="result-card">
        <h3>Status / Hinweis</h3>
        <p>Status: {{ data.status ?? '—' }}</p>
        <p class="muted">{{ data.note }}</p>
        <p>Blocked: {{ data.blocked ? 'yes' : 'no' }}</p>
        <p v-if="data.reason" class="muted">Reason: {{ data.reason }}</p>
        <p v-if="data.logFile" class="muted">Logfile: {{ data.logFile }}</p>
      </div>
    </div>
  </section>
</template>
