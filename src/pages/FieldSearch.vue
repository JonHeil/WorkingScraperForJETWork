<script setup>
import { computed, onMounted, ref } from 'vue'

const url = ref('')
const termInput = ref('')
const loading = ref(false)
const error = ref('')
const result = ref(null)

const quickTerms = [
  'Hersteller',
  'Naehrwerte',
  'Inhaltsstoffe',
  'Allergene',
  'EAN',
  'Nettofuellmenge',
]

const selectedTerms = ref([])

onMounted(() => {
  const storedUrl = sessionStorage.getItem('selectedUrl')
  if (storedUrl && !url.value) {
    url.value = storedUrl
  }
  const storedTerms = sessionStorage.getItem('fieldSearchTerms')
  if (storedTerms && !selectedTerms.value.length) {
    storedTerms
      .split(',')
      .map((term) => term.trim())
      .filter(Boolean)
      .forEach((term) => addTerm(term))
  }
})

function addTerm(value) {
  const term = value.trim()
  if (!term) return
  if (!selectedTerms.value.includes(term)) {
    selectedTerms.value.push(term)
  }
}

function addFromInput() {
  const parts = termInput.value.split(',')
  parts.forEach((part) => addTerm(part))
  termInput.value = ''
}

function removeTerm(value) {
  selectedTerms.value = selectedTerms.value.filter((term) => term !== value)
}

const termList = computed(() => selectedTerms.value.join(','))

async function runSearch() {
  error.value = ''
  result.value = null
  loading.value = true
  try {
    if (!url.value.trim()) {
      throw new Error('Bitte eine URL eingeben.')
    }
    if (termInput.value.trim()) {
      addFromInput()
    }
    if (!selectedTerms.value.length) {
      throw new Error('Bitte mindestens einen Suchbegriff hinzufügen.')
    }

    sessionStorage.setItem('selectedUrl', url.value.trim())
    sessionStorage.setItem('fieldSearchTerms', termList.value)

    const response = await fetch(
      `/api/find-fields?url=${encodeURIComponent(url.value.trim())}&terms=${encodeURIComponent(
        termList.value
      )}`
    )
    const data = await response.json()
    if (!response.ok) {
      throw new Error(data?.error || 'Analyse fehlgeschlagen')
    }
    result.value = data
  } catch (err) {
    error.value = err.message || 'Unbekannter Fehler'
  } finally {
    loading.value = false
  }
}
</script>

<template>
  <section class="panel">
    <h2>Gezielte Feldsuche (Preview)</h2>
    <p class="lead">
      Gib eine URL und Suchbegriffe ein (z. B. Hersteller, Naehrwerte, Inhaltsstoffe).
      Wir pruefen, ob die Begriffe im HTML vorkommen und liefern kurze Kontext-Snippets.
    </p>

    <div class="form-stack">
      <input v-model="url" type="text" placeholder="https://... (Produktseite)" />

      <div class="form-row">
        <input
          v-model="termInput"
          type="text"
          placeholder="Begriffe eingeben (Komma oder Enter)"
          @keydown.enter.prevent="addFromInput"
        />
        <button class="btn ghost" @click="addFromInput">Hinzufuegen</button>
      </div>

      <div class="chip-list">
        <button
          v-for="term in quickTerms"
          :key="term"
          class="chip"
          type="button"
          @click="addTerm(term)"
        >
          + {{ term }}
        </button>
      </div>

      <div class="chip-list" v-if="selectedTerms.length">
        <span v-for="term in selectedTerms" :key="term" class="chip selected">
          {{ term }}
          <button class="chip-remove" type="button" @click="removeTerm(term)">x</button>
        </span>
      </div>

      <button class="btn primary" @click="runSearch" :disabled="loading">
        {{ loading ? 'Analysiere...' : 'Analysieren' }}
      </button>
    </div>

    <p v-if="error" class="error">{{ error }}</p>

    <div v-if="result" class="status-grid">
      <div class="status-card">
        <h3>Zusammenfassung</h3>
        <p><strong>Status:</strong> {{ result.status }}</p>
        <p><strong>Gefunden:</strong> {{ result.summary.found }} / {{ result.summary.total }}</p>
        <p><strong>Blocked:</strong> {{ result.blocked ? 'yes' : 'no' }}</p>
        <p v-if="result.reason"><strong>Reason:</strong> {{ result.reason }}</p>
      </div>
    </div>

    <div v-if="result" class="table-wrap">
      <table class="result-table">
        <thead>
          <tr>
            <th>Begriff</th>
            <th>Gefunden</th>
            <th>Count</th>
            <th>Quelle</th>
            <th>Kontext</th>
          </tr>
        </thead>
        <tbody>
          <tr v-for="row in result.results" :key="row.term">
            <td>{{ row.term }}</td>
            <td>{{ row.found ? 'yes' : 'no' }}</td>
            <td>{{ row.count }}</td>
            <td>{{ row.sources?.length ? row.sources.join(', ') : '—' }}</td>
            <td>{{ row.snippet || '—' }}</td>
          </tr>
        </tbody>
      </table>
    </div>

    <div class="callout">
      <div class="muted">Hinweis</div>
      <div>HTTP-Preview (ohne Playwright). Fuer dynamische Seiten spaeter erweitern.</div>
    </div>
  </section>
</template>
