# Projektbeschreibung — PlanWetter

**Repository:** https://github.com/piwipiwipiwi/planwetter

## Kurzfassung (zum Einreichen)

PlanWetter ist ein persönlicher Wetter-Risikoplaner. Angemeldete Nutzer speichern ihren Ort und legen eigene Grenzwerte fest: für Höchst- und Tiefsttemperatur, Niederschlagswahrscheinlichkeit, Niederschlagsmenge und Wind. Die App ruft für den Ort die kostenlose Vorhersage von Open-Meteo für heute bis übermorgen ab. Sie bewertet jeden Tag als Grün, Gelb oder Rot und nennt für jede ausgelöste Regel den Wert und die Grenze. Wer etwas draußen plant, muss die Wetterdaten so nicht mehr selbst auswerten. Die letzte Prüfung wird gespeichert. Fällt der Wetterdienst aus, zeigt die App einen klaren Fehlerzustand und keine erfundene oder veraltete Ampel.

Gebaut ist die App mit Next.js 16, TypeScript, Tailwind und shadcn/ui, dazu Supabase für Auth und PostgreSQL mit Row Level Security. Alle drei Features haben den vollständigen Workflow des AI Engineering Kits durchlaufen: `/init`, `/write-spec`, `/architecture`, `/tasks`, `/build` und `/qa`. Jedes Feature hat seine `spec.md`, `design.md`, `tasks.md` und `qa-report.md`, alle drei stehen in `features/INDEX.md` auf „Approved“.

## Die drei Features

| Feature | Inhalt | Umfang | QA-Ergebnis |
|---|---|---|---|
| **PROJ-1 Benutzerkonto & Login** (Pflicht 1) | Registrierung, Anmeldung und Abmeldung mit E-Mail und Passwort über Supabase. Geschützter Bereich, Profil mit RLS. Bot-Prüfung (Cloudflare Turnstile), Sperre nach fünf Fehlversuchen, Konto selbst löschen. | 23 AC, 6 EC | Approved; 0 Critical/High, verbleibende Low-Bugs als Deferred dokumentiert |
| **PROJ-2 Ort & Wetterabruf** (Pflicht 2, externe Integration) | Ort suchen und speichern (Open-Meteo Geocoding), Vorhersage für drei Tage (Open-Meteo Forecast API, kostenlos, ohne Schlüssel). Quelle und Abrufzeit werden angezeigt, dazu Lade-, Leer- und Fehlerzustände. Die Aufrufe laufen nur über den Server, damit die IP des Nutzers nicht an Open-Meteo geht. | 22 AC, 9 EC | Approved; 0 Critical/High |
| **PROJ-3 Persönliche Wetterbewertung** (Kernnutzen) | Zehn persönliche Grenzwerte (Gelb/Rot), eine deterministische Ampel pro Tag mit Gründen, die letzte Prüfung als Momentaufnahme. Den Befund BUG-1 aus der QA (Prüfung per REST beschreibbar) habe ich behoben: Jetzt schreibt nur der Server, die Nachprüfung ist bestanden. | 16 AC, 9 EC | Approved; 0 Critical/High, BUG-1 Closed |

## Sicherheit und Datenschutz

- **Row Level Security** auf allen nutzerbezogenen Tabellen: `profiles`, `saved_locations`, `weather_thresholds` und `weather_checks`. Jede Zeile gehört genau einem Nutzer. Fremde Daten sind weder lesbar noch änderbar.
- **Server schreibt die Prüfung:** `weather_checks` ist für angemeldete Nutzer nur lesbar. Die Bewertung entsteht auf dem Server aus genau der Vorhersage, die auch angezeigt wird.
- **Löschweitergabe:** „Konto löschen“ entfernt Profil, Ort, Grenzwerte und Prüfung in einem Schritt. „Ort entfernen“ entfernt auch die letzte Prüfung.
- **Keine Schlüssel im Repository.** Die Einrichtung für Prüfer steht in der `README.md`. Für die Bot-Prüfung lassen sich die öffentlichen Testschlüssel von Cloudflare verwenden.
- Datenschutzhinweise in der App (`/privacy`) und in `docs/privacy.md`, Datenregion `eu-central-1` (Frankfurt).

## Tests

- **Unit- und Komponententests (Vitest):** 35 Testdateien, 405 Tests. `npm test`, Gesamtprüfung mit `npm run check` (Lint, Typen, Struktur, Tests, Build).
- **E2E-Tests (Playwright):** drei kritische Abläufe in `tests/`: Zugangsschutz ohne Anmeldung, Übersicht mit Ort, Vorhersage und Ampel, sowie Grenzwert speichern mit sofortiger Neubewertung. Aufruf mit `npm run test:e2e`. Für die angemeldeten Abläufe meldet man sich einmal selbst an, mit `npm run test:e2e:login`.
- Jede QA lief in einem eigenen Kontext ohne Wissen über den Build, aufgeteilt in drei Lanes: Akzeptanz, Sicherheit und Regression. Die Ergebnisse stehen pro AC-ID im jeweiligen `qa-report.md`.

## Entscheidungen (Auszug aus `docs/decisions.md`)

- **ADR-001:** ein Supabase-Free-Projekt für Entwicklung und Prüfung. Es gibt keine echten Nutzerdaten.
- **ADR-002:** kein `/deploy`. Ein Feature wird nach „Approved“ per `--no-ff` in `main` übernommen, wie es die Aufgabe verlangt (lokaler Betrieb).
- **ADR-003:** Open-Meteo direkt über die schlüsselfreie API statt über einen MCP-Server, ausschließlich serverseitig.

## Nachvollziehbarkeit

- **AC → Task → Test:** Jede Aufgabe in `tasks.md` nennt ihre AC-IDs. Jeder QA-Bericht prüft pro AC-ID mit Beleg.
- **Git-Verlauf:** Pro Feature gibt es einen Branch `feat/PROJ-X-…`. Die Commits folgen den Phasen Spec → Design → Tasks → Build (in Ebenen) → QA. Danach folgt der Merge in `main`.
