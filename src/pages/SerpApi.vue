<script setup>
import { ref } from 'vue'
import { useRouter } from 'vue-router'

const ean = ref('')
const loading = ref(false)
const error = ref('')
const results = ref([])
const router = useRouter()

function getDomain(url) {
  try {
    return new URL(url).hostname
  } catch {
    return ''
  }
}

async function runSearch() {
  error.value = ''
  results.value = []
  loading.value = true
  try {
    const value = ean.value.trim()
    if (!/^\d{8,14}$/.test(value)) {
      throw new Error('Bitte eine gueltige EAN (8-14 Ziffern) eingeben.')
    }
    const q = `${value}`
    const response = await fetch(`/api/serp?q=${encodeURIComponent(q)}`)
    const data = await response.json()
    if (!response.ok) {
      const details = data?.reason ? ` (${data.reason})` : ''
      throw new Error(`${data?.error || 'API error'}${details}`)
    }
    results.value = (data.items || []).map((item) => ({
      ...item,
      domain: getDomain(item.link),
      status: null,
      preview: null,
      previewError: '',
      previewLoading: false,
    }))
  } catch (err) {
    error.value = err.message || 'Unbekannter Fehler'
  } finally {
    loading.value = false
  }
}

async function loadPreview(item) {
  item.previewError = ''
  item.previewLoading = true
  try {
    const response = await fetch(`/api/preview?url=${encodeURIComponent(item.link)}`)
    const data = await response.json()
    if (!response.ok) {
      throw new Error(data?.error || 'Preview error')
    }
    item.preview = data
    item.status = data.status ?? null
  } catch (err) {
    item.previewError = err.message || 'Unbekannter Fehler'
  } finally {
    item.previewLoading = false
  }
}

function goToPageScrape(url) {
  sessionStorage.setItem('selectedUrl', url)
  router.push({ path: '/page', query: { url, log: '1' } })
}

function goToPlaywright(url) {
  sessionStorage.setItem('selectedUrl', url)
  router.push('/playwright')
}
</script>

<template>
  <section class="panel">
    <h2>1) Serper API – EAN Lookup</h2>
    <p class="lead">
      Gib eine EAN ein und wir holen Top-10 SERP-Ergebnisse (Deutschland, Serper API).
      Kein direktes Google-HTML-Scraping.
    </p>

    <div class="form-row">
      <input v-model="ean" type="text" placeholder="EAN eingeben (8-14 Ziffern)" />
      <button class="btn primary" @click="runSearch" :disabled="loading">
        {{ loading ? 'Lade...' : 'EAN suchen' }}
      </button>
    </div>

    <p v-if="error" class="error">{{ error }}</p>

    <div class="table-wrap" v-if="results.length">
      <table class="result-table">
        <thead>
          <tr>
            <th>Titel</th>
            <th>URL</th>
            <th>Snippet</th>
            <th>Domain</th>
            <th>Status</th>
            <th>Preview</th>
            <th>Aktion</th>
          </tr>
        </thead>
        <tbody>
          <tr v-for="item in results" :key="item.link">
            <td>{{ item.title }}</td>
            <td>
              <a :href="item.link" target="_blank" rel="noreferrer">{{ item.link }}</a>
            </td>
            <td>{{ item.snippet }}</td>
            <td>{{ item.domain }}</td>
            <td>{{ item.status ?? '—' }}</td>
            <td>
              <div
                class="preview-box clickable"
                @click="!item.previewLoading && !item.preview && loadPreview(item)"
              >
                <div class="preview-actions">
                  <button class="btn ghost" :disabled="item.previewLoading">
                    {{ item.previewLoading ? 'Lade...' : item.preview ? 'Preview geladen' : 'Preview laden' }}
                  </button>
                  <span class="muted">Klick auf das Panel lädt Preview</span>
                </div>
                <p v-if="item.previewError" class="error small">{{ item.previewError }}</p>
                <div v-if="item.preview" class="preview-content">
                  <div class="preview-line">
                    <strong>Title:</strong> {{ item.preview.title || '—' }}
                  </div>
                  <div class="preview-line">
                    <strong>H1:</strong> {{ item.preview.h1 || '—' }}
                  </div>
                  <div class="preview-line">
                    <strong>Description:</strong> {{ item.preview.description || '—' }}
                  </div>
                  <div class="preview-line">
                    <strong>Blocked:</strong> {{ item.preview.blocked ? 'yes' : 'no' }}
                  </div>
                  <div class="preview-line" v-if="item.preview.reason">
                    <strong>Reason:</strong> {{ item.preview.reason }}
                  </div>
                </div>
              </div>
            </td>
            <td>
              <div class="preview-actions">
                <button class="btn primary" @click="goToPlaywright(item.link)">
                  Playwright oeffnen
                </button>
                <button class="btn ghost" @click="goToPageScrape(item.link)">
                  Zur Seitenanalyse
                </button>
              </div>
            </td>
          </tr>
        </tbody>
      </table>
    </div>

    <div class="callout">
      <h4>Grenzen sichtbar machen</h4>
      <ul>
        <li>API-Key erforderlich (kostenloses Kontingent).</li>
        <li>Rate-Limits und ToS definieren die Nutzung.</li>
        <li>Kein HTML-Scraping von Google selbst.</li>
      </ul>
    </div>
  </section>
</template>
