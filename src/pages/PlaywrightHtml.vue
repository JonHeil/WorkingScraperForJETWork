<script setup>
import { onMounted, ref } from 'vue'
import { useRouter } from 'vue-router'

const url = ref('')
const loading = ref(false)
const error = ref('')
const data = ref(null)
const router = useRouter()

onMounted(() => {
  const stored = sessionStorage.getItem('selectedUrl')
  if (stored && !url.value) {
    url.value = stored
    loadHtml()
  }
})

async function loadHtml() {
  const value = url.value.trim()
  if (!value) {
    error.value = 'Bitte eine URL eingeben.'
    return
  }
  error.value = ''
  data.value = null
  loading.value = true
  try {
    sessionStorage.setItem('selectedUrl', value)
    const response = await fetch(`/api/playwright-html?url=${encodeURIComponent(value)}`)
    const result = await response.json()
    if (!response.ok) {
      throw new Error(result?.error || 'Playwright HTML error')
    }
    data.value = result
  } catch (err) {
    error.value = err.message || 'Unbekannter Fehler'
  } finally {
    loading.value = false
  }
}

function goToFieldSearch() {
  router.push('/field-search')
}
</script>

<template>
  <section class="panel">
    <h2>Playwright HTML Ansicht</h2>
    <p class="lead">
      Die Seite wird im Headless-Browser geladen. Wir zeigen den HTML-Output (gekuerzt),
      damit du gezielt nach Elementen suchen kannst.
    </p>

    <div class="form-row">
      <input v-model="url" type="text" placeholder="https://example.com" />
      <button class="btn primary" @click="loadHtml" :disabled="loading">
        {{ loading ? 'Lade...' : 'HTML laden' }}
      </button>
    </div>

    <p v-if="error" class="error">{{ error }}</p>

    <div v-if="data" class="result-grid">
      <div class="result-card">
        <h3>Metadaten</h3>
        <p><strong>Status:</strong> {{ data.status }}</p>
        <p><strong>Title:</strong> {{ data.title || '—' }}</p>
        <p><strong>H1:</strong> {{ data.h1 || '—' }}</p>
        <p><strong>Consent:</strong> {{ data.consentClicked ? 'yes' : 'no' }}</p>
        <p><strong>Blocked:</strong> {{ data.blocked ? 'yes' : 'no' }}</p>
        <p v-if="data.reason" class="muted">Reason: {{ data.reason }}</p>
        <p class="muted">
          Laenge: {{ data.totalLength }} Zeichen
          <span v-if="data.truncated">(gekuerzt)</span>
        </p>
        <button class="btn ghost" @click="goToFieldSearch">Weiter zur Feldsuche →</button>
      </div>
      <div class="result-card">
        <h3>HTML (Preview)</h3>
        <pre class="code-block">{{ data.html }}</pre>
        <p v-if="data.truncated" class="hint">
          Hinweis: HTML gekuerzt. Verwende Strg+F fuer die schnelle Suche.
        </p>
      </div>
    </div>
  </section>
</template>
