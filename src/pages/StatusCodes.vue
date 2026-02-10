<script setup>
const statusRows = [
  {
    code: '200',
    meaning: 'OK',
    impact: 'Seite/Antwort ist erreichbar, Daten koennen extrahiert werden.',
    action: 'Normal weiterverarbeiten.',
  },
  {
    code: '301/302',
    meaning: 'Redirect',
    impact: 'Ziel-URL hat sich geaendert oder wird umgeleitet.',
    action: 'Location-Header folgen und neue URL speichern.',
  },
  {
    code: '304',
    meaning: 'Not Modified',
    impact: 'Cache-Treffer bei bedingten Requests.',
    action: 'Gecachte Daten weiterverwenden.',
  },
  {
    code: '400',
    meaning: 'Bad Request',
    impact: 'Request-Parameter oder Payload fehlerhaft.',
    action: 'Query/Body validieren, Format korrigieren.',
  },
  {
    code: '401',
    meaning: 'Unauthorized',
    impact: 'Authentifizierung fehlt oder ist ungueltig.',
    action: 'API-Key/Token pruefen.',
  },
  {
    code: '403',
    meaning: 'Forbidden',
    impact: 'Zugriff blockiert (ToS, Bot-Schutz, WAF).',
    action: 'Abbruch, Alternativquelle/Offizielle API nutzen.',
  },
  {
    code: '404',
    meaning: 'Not Found',
    impact: 'Ressource existiert nicht (falsche URL).',
    action: 'URL pruefen, neue Quelle suchen.',
  },
  {
    code: '408',
    meaning: 'Request Timeout',
    impact: 'Antwort zu langsam, Netzwerkprobleme.',
    action: 'Timeout erhoehen, Retry mit Backoff.',
  },
  {
    code: '429',
    meaning: 'Too Many Requests',
    impact: 'Rate-Limit erreicht.',
    action: 'Backoff + Retry, Requests drosseln.',
  },
  {
    code: '500',
    meaning: 'Internal Server Error',
    impact: 'Server-Fehler beim Anbieter.',
    action: 'Retry mit Backoff.',
  },
  {
    code: '502',
    meaning: 'Bad Gateway',
    impact: 'Upstream/Proxy-Fehler.',
    action: 'Retry mit Backoff.',
  },
  {
    code: '503',
    meaning: 'Service Unavailable',
    impact: 'Service ueberlastet oder Wartung.',
    action: 'Retry spaeter, ggf. Quota reduzieren.',
  },
  {
    code: '504',
    meaning: 'Gateway Timeout',
    impact: 'Upstream-Timeout.',
    action: 'Retry mit Backoff.',
  },
]
</script>

<template>
  <section class="panel">
    <h2>HTTP Status Codes: Bedeutung im Scraping</h2>
    <p class="lead">
      Diese Uebersicht dient als kurze Referenz: Was bedeutet der Statuscode und welche
      Scraping-Aktion ist sinnvoll?
    </p>

    <div class="table-wrap">
      <table class="result-table">
        <thead>
          <tr>
            <th>Code</th>
            <th>Bedeutung</th>
            <th>Implikation</th>
            <th>Aktion</th>
          </tr>
        </thead>
        <tbody>
          <tr v-for="row in statusRows" :key="row.code">
            <td><strong>{{ row.code }}</strong></td>
            <td>{{ row.meaning }}</td>
            <td>{{ row.impact }}</td>
            <td>{{ row.action }}</td>
          </tr>
        </tbody>
      </table>
    </div>

    <div class="callout">
      <div class="muted">Offizielle Quellen:</div>
      <div>
        <a href="https://www.iana.org/assignments/http-status-codes" target="_blank" rel="noreferrer">
          IANA HTTP Status Code Registry
        </a>
      </div>
      <div>
        <a href="https://httpwg.org/specs/rfc9110.html" target="_blank" rel="noreferrer">
          RFC 9110 (HTTP Semantics)
        </a>
      </div>
      <div>
        <a
          href="https://developer.mozilla.org/docs/Web/HTTP/Reference/Status"
          target="_blank"
          rel="noreferrer"
        >
          MDN HTTP Status Codes
        </a>
      </div>
    </div>
  </section>
</template>
