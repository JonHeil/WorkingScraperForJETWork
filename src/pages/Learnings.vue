<script setup>
import { ref } from 'vue'

const panels = [
  {
    id: 'serp',
    title: 'Learnings: SERP API',
    points: [
      'Top-10 bedeutet nicht immer 10 Ergebnisse (resultCount schwankt).',
      'Query-Formulierung beeinflusst Treffer stark.',
      'SERP-API ist legaler als Google-HTML, aber hat Quotas/Costs.',
    ],
  },
  {
    id: 'preview',
    title: 'Learnings: Preview/Scrape',
    points: [
      'HTTP 200 kann trotzdem Captcha/Blocker enthalten.',
      '403/429 sind normale Schutzreaktionen.',
      'On-demand Previews sparen Rate-Limits.',
    ],
  },
  {
    id: 'flow',
    title: 'Learnings: Search Flow',
    points: [
      'Strukturbrueche passieren schnell (HTML aendert sich).',
      'Detailseiten sind oft strenger geschuetzt.',
      'Logging macht Ursachen sichtbar und messbar.',
    ],
  },
]

const openPanel = ref('serp')

function togglePanel(id) {
  openPanel.value = openPanel.value === id ? null : id
}
</script>

<template>
  <section class="panel">
    <h2>Zwischenfolie: Learnings</h2>
    <p class="lead">
      Klicke auf ein Panel, um die wichtigsten Erkenntnisse aus jedem Schritt zu sehen.
    </p>

    <div class="learning-grid">
      <div
        v-for="panel in panels"
        :key="panel.id"
        class="learning-card"
        :class="{ open: openPanel === panel.id }"
        @click="togglePanel(panel.id)"
        role="button"
        tabindex="0"
        @keydown.enter="togglePanel(panel.id)"
        @keydown.space.prevent="togglePanel(panel.id)"
      >
        <div class="learning-header">
          <h3>{{ panel.title }}</h3>
          <span class="badge">{{ openPanel === panel.id ? 'offen' : 'click' }}</span>
        </div>
        <ul v-if="openPanel === panel.id" class="learning-list">
          <li v-for="point in panel.points" :key="point">{{ point }}</li>
        </ul>
      </div>
    </div>
  </section>
</template>
