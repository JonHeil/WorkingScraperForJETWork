# Sprechtext (Kurzfassung)

## 1) Einstieg – Was ist Scraping?
Scraping ist die automatisierte Erfassung von Daten aus dem Web. In der Praxis gibt es drei Wege: offizielle APIs, direktes HTML‑Scraping und interaktive Flows mit Such- und Detailseiten. Grundregel: Erst prüfen, ob es eine API gibt — sie ist stabiler und rechtssicherer.

## 2) Darf ich das? – Robots & ToS
Scraping ist nicht nur Technik, sondern auch Regeln. Robots.txt ist Branchenstandard, ToS definieren Grenzen. Google‑SERP‑HTML‑Scraping ist meist ToS‑kritisch und wird aggressiv geblockt. In einer seriösen Demo zeigen wir APIs, Rate‑Limits, Backoff und klares Error‑Handling.

## 3) Demo‑Weg A – SERP via API (Serper)
Ziel: Suchergebnisse strukturiert als JSON, ohne Google‑HTML zu scrapen. Google Custom Search ist für viele neu nicht nutzbar, Bing Search APIs wurden eingestellt. Deshalb nutzen wir Serper oder andere SERP‑Provider. Wichtig: Kosten/Quotas/Rate‑Limits und „Google‑ähnlich“ statt identisch.

## 4) Demo‑Weg B – Direktes HTML‑Scraping
HTML laden, gezielt Elemente extrahieren. Flexibel, aber fragil: HTML ändert sich, dynamische Inhalte fehlen, Bot‑Schutz blockt. Best Practice: robuste Selektoren, Backoff, Caching, Logging.

## 5) Demo‑Weg C – Search Flow
Suche → erster Treffer → Detailseite. Funktioniert gut, solange die Seite statisch genug ist. Wenn Inhalte dynamisch sind, kommt Playwright ins Spiel — aber das ist schwerer und langsamer, daher erst HTTP testen.

## 6) Takeaway
API für Stabilität, SERP‑Provider für Suchdaten, HTML‑Scraping für konkrete Seiteninhalte. Legalität, Rate‑Limits und sicheres Key‑Handling sind Pflicht.

---

# Slide‑Outline (6 Slides)

1) Was ist Scraping? (3 Wege)
- APIs
- HTML‑Scraping
- Search Flow

2) Regeln & Grenzen
- robots.txt
- ToS
- keine Captcha‑Umgehung
- saubere Fehler

3) SERP via API (Serper)
- kein Google‑HTML
- Quotas/Rate‑Limits
- Google‑ähnliche Ergebnisse

4) HTML‑Scraping
- HTTP + Parser + Selektoren
- fragil bei HTML‑Aenderungen
- Backoff + Caching

5) Search Flow
- Suche → Detailseite → Extraktion
- Playwright nur wenn noetig

6) Takeaway‑Matrix
- Stabilitaet → API
- SERP → Serper
- Seiteninhalte → HTML‑Scraping
- Dynamik → Playwright
