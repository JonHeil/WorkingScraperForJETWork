<template>
  <section class="panel">
    <h2>Grenzen & Ethics</h2>
    <p class="lead">
      Scraping funktioniert nicht ueberall. Systeme schuetzen sich aktiv, und es gibt klare Regeln.
    </p>

    <div class="limits-grid">
      <div class="result-card">
        <h3>Technische Blocker</h3>
        <ul>
          <li>robots.txt & Crawl-Policies</li>
          <li>Rate-Limits & IP-Blocks</li>
          <li>CAPTCHAs & Bot-Detection</li>
          <li>Dynamic Content (JS, APIs)</li>
        </ul>
      </div>
      <div class="result-card">
        <h3>Recht & ToS</h3>
        <ul>
          <li>Terms of Service beachten</li>
          <li>Offizielle APIs bevorzugen</li>
          <li>Keine Datenschutzverletzung</li>
          <li>Respektiere Eigentum/Urheberrecht</li>
        </ul>
      </div>
      <div class="result-card">
        <h3>Best Practices</h3>
        <ul>
          <li>Identifiziere dich (User-Agent)</li>
          <li>Backoff & Caching</li>
          <li>Nur benoetigte Daten sammeln</li>
          <li>Fail-Safe & Monitoring</li>
        </ul>
      </div>
    </div>
  </section>
</template>
