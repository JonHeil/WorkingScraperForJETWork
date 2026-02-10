<script setup>
import { ref } from 'vue'

const query = ref('kaffee')
const loading = ref(false)
const error = ref('')
const products = ref([])
const productDetails = ref(null)

async function runSearchFlow() {
  error.value = ''
  products.value = []
  productDetails.value = null
  loading.value = true
  try {
    const response = await fetch(`/api/globus-search?query=${encodeURIComponent(query.value)}`)
    const data = await response.json()
    if (!response.ok) {
      throw new Error(data?.error || 'Search error')
    }
    products.value = data.items || []
    if (products.value.length > 0) {
      const productUrl = products.value[0].url
      const detailResponse = await fetch(`/api/globus-product?url=${encodeURIComponent(productUrl)}`)
      const detailData = await detailResponse.json()
      if (!detailResponse.ok) {
        throw new Error(detailData?.error || 'Detail error')
      }
      productDetails.value = detailData
    }
  } catch (err) {
    error.value = err.message || 'Unbekannter Fehler'
  } finally {
    loading.value = false
  }
}
</script>

<template>
  <section class="panel">
    <h2>3) Search → Produktseite → Scrape</h2>
    <p class="lead">
      Wir suchen auf einer Seite, greifen die erste Produktseite ab und extrahieren
      gezielt Felder wie Titel, Preis oder Beschreibung.
    </p>

    <div class="form-row">
      <input v-model="query" type="text" placeholder="Produkt suchen" />
      <button class="btn primary" @click="runSearchFlow" :disabled="loading">
        {{ loading ? 'Arbeite...' : 'Start Flow' }}
      </button>
    </div>

    <p v-if="error" class="error">{{ error }}</p>

    <div class="result-grid" v-if="products.length">
      <div class="result-card">
        <h3>Gefundene Produkte</h3>
        <ul>
          <li v-for="item in products" :key="item.url">
            <span class="badge">Link</span> {{ item.title }}
          </li>
        </ul>
      </div>
      <div class="result-card" v-if="productDetails">
        <h3>Produktdetails (erstes Ergebnis)</h3>
        <p><strong>Titel:</strong> {{ productDetails.title || '—' }}</p>
        <p><strong>Preis:</strong> {{ productDetails.price || '—' }}</p>
        <p><strong>Beschreibung:</strong> {{ productDetails.description || '—' }}</p>
        <a v-if="productDetails.url" :href="productDetails.url" target="_blank" rel="noreferrer">
          Produktseite oeffnen
        </a>
      </div>
    </div>
  </section>
</template>
