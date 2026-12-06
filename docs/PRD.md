# Product Requirements Document — PlanWetter

## Vision
PlanWetter ist ein persönlicher Wetter-Risikoplaner. Die App zeigt nicht einfach eine Vorhersage an. Sie vergleicht die Vorhersage für den gespeicherten Ort mit den Grenzwerten, die der Nutzer selbst festgelegt hat. Daraus entsteht eine nachvollziehbare Ampelbewertung: Grün, Gelb oder Rot, jeweils mit Begründung. Wer etwas draußen plant, muss die Wetterdaten so nicht mehr selbst interpretieren.

## Zielgruppe
Menschen, die wetterabhängige Aktivitäten planen: Freizeit, Gartenarbeit, Außentermine, kleine Veranstaltungen. Sie wollen eine schnelle, persönliche Einschätzung statt einer vollständigen Vorhersage, die sie selbst auswerten müssen. Eine bestimmte Berufsgruppe ist in Version 1 nicht vorgesehen.

## Kernfunktionen (Roadmap)
Für ein nutzbares MVP muss ein angemeldeter Nutzer einen Ort festlegen, dafür eine kostenlose Vorhersage für heute bis höchstens drei Tage abrufen und eigene Grenzwerte für Temperatur, Niederschlag und Wind speichern. Daraus bekommt er eine begründete Ampelbewertung. Grenzwerte, Ort und letzte Prüfung gehören zu seinem Konto und sind durch RLS geschützt. Mehrere Orte, Benachrichtigungen und Hintergrundprüfungen kommen bewusst erst später. Die Feature-Liste steht in `features/INDEX.md`.

## Erfolgskriterien
- Registrierung, Anmeldung und Abmeldung über Supabase funktionieren. Der geschützte Bereich ist nur für angemeldete Nutzer erreichbar.
- RLS verhindert nachweisbar, dass ein Nutzer fremde Daten liest oder ändert.
- Die Wetterdaten kommen kostenlos über die externe Open-Meteo-Integration. Quelle und Abrufzeitpunkt sind sichtbar.
- Grenzwerte werden gespeichert und deterministisch ausgewertet. Grenzfälle sind durch Tests abgesichert.
- Ein fehlgeschlagener Wetterabruf führt zu einem verständlichen Fehlerzustand, nie zu einer erfundenen oder veralteten Bewertung.
- Für alle drei Features liegen `spec.md`, `design.md`, `tasks.md` und `qa-report.md` vor. Die AC-IDs lassen sich lückenlos verfolgen, alle drei stehen in INDEX auf „Approved“. Der Git-Verlauf zeigt die Reihenfolge des Workflows.

## Rahmenbedingungen
- **Anlass:** Abgabe eines Praxisprojekts (`docs/Praxisprojekt-Aufgabe.md`). Bewertet werden Workflow-Treue und Funktion. Ein Deployment ist nicht verlangt.
- **Kosten:** keine. Supabase läuft im Free Plan, die Wetterdaten kommen kostenlos ohne kostenpflichtigen Schlüssel.
- **Stack:** Next.js 16 (App Router, TypeScript), Tailwind + shadcn/ui, Zod + react-hook-form, Vitest, Playwright.
- **Backend:** Supabase (Auth + PostgreSQL), RLS auf allen nutzerbezogenen Tabellen.
- Environment strategy: single — ein gehostetes Supabase-Free-Projekt für Entwicklung und Prüfung, es gibt keine echten Nutzerdaten (siehe `docs/decisions.md` → ADR-001).
- Data region: eu-central-1 (Frankfurt) — gilt verbindlich beim Anlegen des Projekts.
- Hosting: keines — die App läuft lokal (`npm run dev`), es gibt kein öffentliches Deployment.
- **Wetter-Integration:** Open-Meteo, vorzugsweise über einen kostenlosen MCP-Server. Ist MCP nicht stabil vorführbar, wird in `/architecture` die direkte, schlüsselfreie Open-Meteo-API als ADR dokumentiert.
- Data protection law: GDPR (EU/DE)
- Data protection stance: lean
- Design system: siehe `docs/design-system.md` (ruhig & sachlich, Hell- und Dunkelmodus).
- **Sprache:** Oberfläche und Dokumentation auf Deutsch.

## Betriebsbedingungen und Annahmen
| Annahme | Wert | Quelle / Verantwortlich | Neu prüfen, wenn … |
|---|---|---|---|
| Nutzer | 1–5 Testkonten (Entwickler, Prüfer), kaum gleichzeitige Nutzung | Aufgabenstellung | echte Nutzer dazukommen |
| Datenmenge | pro Nutzer 1 Ort, 1 Grenzwertsatz, 1 letzte Prüfung | Briefing (MVP-Rahmen) | mehrere Orte gewünscht sind |
| Externes Limit | Open-Meteo-Free-Tarif (nicht kommerziell, tägliches Abruflimit), Supabase-Free-Limits | Anbieterbedingungen, *Annahme* | Abrufe auffällig fehlschlagen |
| Verbindung | Online erforderlich, kein Offline-Modus | Briefing | — |
| Ausfall | Bei Ausfall des Wetterdienstes zeigt die App einen Fehlerzustand. Es gibt keinen Cache als Ersatzbewertung. Datenverlust ist tolerierbar (Testdaten). | Briefing | — |

## Nicht-Ziele
Keine KI-Integration, keine automatischen Anlage-, Gesundheits- oder Sicherheitsentscheidungen und keine Garantie, dass eine Aktivität ungefährlich ist. Außerdem nicht vorgesehen: Push-Benachrichtigungen, tägliche Hintergrundprüfung, Wetterkarten oder Radar, Pollen-, Luftqualitäts-, Hochwasser- oder Waldbranddaten, mehrere oder geteilte Orte, soziale Funktionen, Bezahlsystem, native App und öffentliches Deployment.
