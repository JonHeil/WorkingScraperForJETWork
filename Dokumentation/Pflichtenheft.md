# Pflichtenheft: WebscraperPresentation

## Ziel
Eine Vue-basierte Praesentation, die drei reale Scraping-Wege demonstriert und spaeter als Grundlage fuer persoenliche Scraping-Projekte dient.

## Scope
- Frontend: Vue 3 + Vite, Multi-Page mit Transitions.
- Backend: Node/Express Scraper-Service.
- Design: Star-Wars/Neon-Theme (dunkel, grelle Akzente).

## Aktuelle Module
1) SERP API (Serper API)
- Offizieller Weg, keine direkten Google-Scrapes.
- Kontingente/Rate-Limits sichtbar machen.

2) Direktes Seiten-Scraping
- HTML laden, selektieren, extrahieren.
- Robots/ToS beachten.

3) Search Flow (Suche -> Produktseite)
- Suchfeld bedienen, erste Produktseite laden, Details extrahieren.

## Zukuenftige Aufgaben
- Playwright-Variante fuer dynamische Seiten.
- Fehlertolerante Selector-Strategien.
- Caching, Rate-Limits und Backoff.
- Logging/Monitoring der Scraper.
- Optionale Speicherung (SQLite oder JSON).

## Nichtfunktionale Anforderungen
- Rechtlich sauber (ToS/robots respektieren).
- Keine direkten Google-Scrapes.
- Saubere Fehlermeldungen im UI.

## Naechste Schritte
- API-Keys eintragen und Testlauf.
- Globus-Selektoren bei Bedarf anpassen.
- Transitions verfeinern (Hyperjump/Glitch).
