<script setup>
import { ref } from 'vue'
</script>

<template>
  <section class="panel hero">
    <div>
      <span class="chip">Star Wars Neon Lab</span>
      <h2>Webscraping Showcase</h2>
      <p class="lead">
        Drei reale Wege zum Scraping: offizielle Google SERP API, klassisches HTML-Scraping
        und ein Search-Flow mit Produktseiten. Plus: Grenzen, Blocker und Regeln.
      </p>
      <div class="hero-actions">
        <span class="hint">Tipp: Pfeiltasten fuer Navigation</span>
      </div>
    </div>
    <div class="status-grid">
      <div class="status-card">
        <h3>1. SERP API</h3>
        <p>Rechtssicher, limits, echte Ergebnisse.</p>
      </div>
      <div class="status-card">
        <h3>2. Page Scrape</h3>
        <p>Direktes HTML parsing, schnell & flexibel.</p>
      </div>
      <div class="status-card">
        <h3>3. Search Flow</h3>
        <p>Suchfeld → Produktseite → Daten extrahieren.</p>
      </div>
    </div>
  </section>
</template>
