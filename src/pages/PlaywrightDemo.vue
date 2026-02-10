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
  }
})

async function runDemo() {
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
    const response = await fetch(`/api/playwright?url=${encodeURIComponent(value)}`)
    const result = await response.json()
    if (!response.ok) {
      throw new Error(result?.error || 'Playwright error')
    }
    data.value = result
  } catch (err) {
    error.value = err.message || 'Unbekannter Fehler'
  } finally {
    loading.value = false
  }
}

function goToHtml() {
  router.push('/playwright-html')
}
</script>

<template>
  <section class="panel">
    <h2>Playwright Demo (Banner‑Clicks + Screenshot)</h2>
    <p class="lead">
      Optionaler Browser‑Flow: Seite oeffnen, Consent‑Banner klicken (falls vorhanden),
      vorher/nachher Screenshot und Metadaten.
    </p>

    <div class="form-row">
      <input v-model="url" type="text" placeholder="https://example.com" />
      <button class="btn primary" @click="runDemo" :disabled="loading">
        {{ loading ? 'Lade...' : 'Start Playwright' }}
      </button>
    </div>

    <p v-if="error" class="error">{{ error }}</p>

    <div v-if="data" class="result-grid">
      <div class="result-card">
        <h3>Metadaten</h3>
        <p><strong>Title:</strong> {{ data.title || '—' }}</p>
        <p><strong>H1:</strong> {{ data.h1 || '—' }}</p>
        <p><strong>Clicked:</strong> {{ data.clickedSelector || '—' }}</p>
        <p><strong>Consent:</strong> {{ data.consentClicked ? 'yes' : 'no' }}</p>
        <p><strong>Blocked:</strong> {{ data.blocked ? 'yes' : 'no' }}</p>
        <p v-if="data.reason" class="muted">Reason: {{ data.reason }}</p>
        <button class="btn ghost" @click="goToHtml">Weiter zur HTML Ansicht →</button>
      </div>
      <div class="result-card">
        <h3>Before</h3>
        <img
          v-if="data.before"
          class="snapshot"
          :src="`data:image/png;base64,${data.before}`"
          alt="Before screenshot"
        />
      </div>
      <div class="result-card">
        <h3>After</h3>
        <img
          v-if="data.after"
          class="snapshot"
          :src="`data:image/png;base64,${data.after}`"
          alt="After screenshot"
        />
      </div>
    </div>
  </section>
</template>
