<template>
  <section class="panel">
    <h2>Zwischenfolie: Blocker & Signale</h2>
    <p class="lead">
      Diese Folie erklaert, warum Scraping trotz HTTP 200 scheitern kann und welche
      Statuscodes klare Blocker signalisieren.
    </p>

    <div class="result-grid">
      <div class="result-card">
        <h3>HTTP 200 – trotzdem blockiert?</h3>
        <ul>
          <li>Captcha oder Bot-Check im HTML</li>
          <li>„Verify you are human“ Hinweise</li>
          <li>Kein echter Content im Body</li>
        </ul>
      </div>
      <div class="result-card">
        <h3>HTTP 403 / 429</h3>
        <ul>
          <li>403 = Forbidden (WAF / Bot-Schutz)</li>
          <li>429 = Rate-Limit erreicht</li>
          <li>Backoff + Retry notwendig</li>
        </ul>
      </div>
      <div class="result-card">
        <h3>Was tun?</h3>
        <ul>
          <li>Respektiere robots.txt und ToS</li>
          <li>Rate-Limits, Caching, Logging</li>
          <li>On-demand statt Bulk-Loads</li>
        </ul>
      </div>
    </div>
  </section>
</template>
