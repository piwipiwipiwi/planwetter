# PROJ-2 Tasks — Ort & Wetterabruf

> Erzeugt von `/tasks` aus `spec.md` und `design.md`. Das ist der geordnete, nachverfolgbare Bauplan zwischen dem Vertrag (WAS) und dem Bau (WIE).
> `[P]` = parallelisierbar: Die Dateien der Aufgabe überschneiden sich mit keiner anderen `[P]`-Aufgabe derselben Ebene, `/build` gibt sie deshalb an einen eigenen Subagenten.
> Ebenen laufen **nacheinander** (jede ist eine Schranke). Aufgaben **innerhalb** einer Ebene laufen parallel, wo `[P]` steht. Jede Aufgabe nennt die AC-IDs aus `spec.md`, die sie erfüllt (Kette AC → Task → Test).
> `[user]` = ein Schritt, den nur der Nutzer ausführen kann: `where:` statt `files:`, nie `[P]`, abgehakt vom Nutzer.
> Owner: `/tasks` legt diese Datei an, `/build` hakt die Aufgaben ab, außer den `[user]`-Aufgaben, die der Nutzer abhakt.
> Kein Statusfeld hier: Der Status des Features steht nur in `features/INDEX.md`.

Überblick: 12 technische Aufgaben (T1 bis T12) in 5 Ebenen, dazu 1 Nutzer-Aufgabe (U1). Nachzug vom 2026-12-09 für QA BUG-1 (AC-2 geändert, EC-9 neu): T13 bis T15 in den Ebenen 6 und 7, ohne Datenbankänderung und ohne Nutzer-Aufgabe. Alle Pfade unter `src/features/weather/` außer Migration, Übersicht und Datenschutzhinweisen. Keine neuen Pakete, keine neuen Umgebungsvariablen.

## Ebene 1 — Datenbank und Prüfregeln

- [x] T1 [P]  Migration `saved_locations`: Nutzer-ID als Primärschlüssel und Fremdschlüssel auf `profiles` mit Löschweitergabe; Name (Pflicht, 1–200), Region (optional, höchstens 200), Land (Pflicht, 1–100), Breite (−90 bis 90), Länge (−180 bis 180) als Prüfbedingungen in der Tabelle; sonst keine Spalten. RLS eingeschaltet. Erst alle Rechte entziehen, dann **SELECT, INSERT, UPDATE, DELETE ausdrücklich nur für `authenticated`**, keinerlei Rechte für `anon`. Vier Policies „nur eigene Zeile“ (Nutzer-ID = angemeldeter Nutzer), bei INSERT und UPDATE auch für die neuen Werte  · files: supabase/migrations/<ts>_proj2_saved_locations.sql  · → AC-17, AC-18, AC-19, AC-21, EC-2
- [x] T2 [P]  `location.schema.ts`: Suchbegriff (getrimmt, 2 bis 100 Zeichen, Meldungen aus dem Design) und Ort (Felder und Bereiche wie im Datenmodell), mit Unit-Tests inkl. Sonderzeichen („Frankfurt (Oder)“, „L'Aquila“, „Bad Tölz“) und Grenzwerten  · files: src/features/weather/location.schema.ts, src/features/weather/location.schema.test.ts  · → AC-3, AC-21, EC-8
- [x] T3 [P]  `forecast.schema.ts`: Prüfung der Geocoding-Antwort (unvollständige Treffer überspringen, höchstens 10, fehlende Liste = keine Treffer, kein Objekt = ungültig) und der Tagesvorhersage (mindestens drei aufeinanderfolgende Datumswerte, alle fünf Werte endliche Zahlen, Wahrscheinlichkeit 0–100, Menge und Wind ≥ 0, Tiefst ≤ Höchst, Plausibilitätsgrenzen), mit Unit-Tests je Regel mit genau einem fehlerhaften Wert  · files: src/features/weather/forecast.schema.ts, src/features/weather/forecast.schema.test.ts  · → AC-2, AC-8, AC-13
- [ ] U1 [user]  Nach T1: Migration ins Projekt übertragen (`npx supabase db push`, Projekt ist bereits verknüpft)  · where: Terminal im Projektordner  · → AC-17, AC-18, AC-19, AC-21

## Ebene 2 — Server-Bausteine

- [x] T4 [P]  `forecast.rules.ts`: aus geprüften Rohdaten genau drei Tage bilden; Beschriftung „Heute/Morgen/Übermorgen, Wochentag. T.M.“ aus dem Datum am Ort (nicht aus der Browserzeit); deutsches Zahlenformat für die Anzeige; Tabelle Fehlercode → feste Meldung (Vorhersage, Ortssuche, Suchfeld, Speichern). Zeit als Eingabe, mit Unit-Tests  · files: src/features/weather/forecast.rules.ts, src/features/weather/forecast.rules.test.ts  · → AC-3, AC-4, AC-8, AC-9, AC-12, AC-15
- [x] T5 [P]  `openmeteo.integration.ts` (server-only): `searchPlaces` und `fetchDailyForecast` mit genau den Parametern aus „Anfragen an Open-Meteo“, korrekt kodiert, ohne weitergereichte Header, ohne Zwischenspeicher, Abbruch nach 10 Sekunden; Ergebnis Erfolg oder `no_results`, `timeout`, `unavailable` (auch Status 429), `invalid_data`; eine Logzeile mit Dienst und Code, ohne Suchbegriff und Koordinaten. Unit-Tests mit Test-Gegenstelle und falscher Uhr, Prüfung der gebauten Adresse  · files: src/features/weather/openmeteo.integration.ts, src/features/weather/openmeteo.integration.test.ts  · → AC-2, AC-4, AC-12, AC-13, AC-15, AC-20, EC-4, EC-8
- [x] T6 [P]  `location.data.ts` (server-only, Nutzer-Client): `getSavedLocation`, `saveLocation` (anlegen oder ersetzen in einem Schritt), `deleteLocation` (kein Ort = Erfolg); Datenbankfehler → `storage_failed`, mit Tests gegen einen Test-Double des Clients  · files: src/features/weather/location.data.ts, src/features/weather/location.data.test.ts  · → AC-5, AC-6, AC-17, AC-21, EC-2, EC-6

## Ebene 3 — Server-Funktionen

- [x] T7  `forecast.server.ts` (`getForecastForUser`, Schnittstelle für PROJ-3) und `weather.actions.ts` (`searchLocations`, `saveSelectedLocation`, `removeLocation`, `loadForecast`): jede Aktion ruft zuerst `requireUser()` auf, Nutzer-ID nur aus der Sitzung, Eingaben serverseitig geprüft, Koordinaten nie aus dem Browser, Abrufzeit vom Server, `no_location` ohne Ort; mit Tests  · files: src/features/weather/forecast.server.ts, src/features/weather/weather.actions.ts, src/features/weather/forecast.server.test.ts, src/features/weather/weather.actions.test.ts  · → AC-2, AC-3, AC-4, AC-5, AC-6, AC-7, AC-11, AC-12, AC-15, AC-18, AC-20, EC-6, EC-7

## Ebene 4 — Oberflächen-Bausteine

- [x] T8 [P]  `LocationSearch`: Suchformular (react-hook-form + Zod), Feldmeldung, Trefferliste „Name — Region, Land“, „Kein Ort gefunden. Prüfe die Schreibweise.“, Fehler mit „Erneut versuchen“; Buttons und Treffer während Suche bzw. Speichern gesperrt; Ortsnamen nur als Text; mit Komponententest  · files: src/features/weather/components/LocationSearch.tsx, src/features/weather/components/LocationSearch.test.tsx  · → AC-1, AC-2, AC-3, AC-4, AC-15, AC-16, EC-1, EC-8
- [x] T9 [P]  `SavedLocation` (Name, „Region, Land“, „Ort ändern“, „Ort entfernen“) und `RemoveLocationDialog` (Texte aus dem Design, Bestätigen gesperrt während des Löschens, Abbrechen ändert nichts), mit Komponententest  · files: src/features/weather/components/SavedLocation.tsx, src/features/weather/components/RemoveLocationDialog.tsx, src/features/weather/components/RemoveLocationDialog.test.tsx  · → AC-6, EC-1, EC-5
- [x] T10 [P]  `ForecastView` (drei Tageskarten, Fußzeile „Wetterdaten: Open-Meteo.com · Lizenz: CC BY 4.0 · abgerufen um HH:MM“ mit den zwei Links aus dem Design, Uhrzeit in Browserzeit, „Aktualisieren“ gesperrt während des Abrufs), `ForecastSkeleton` (drei Tageszeilen), `ForecastError` (Meldung + „Erneut versuchen“, keine Werte); mit Komponententest  · files: src/features/weather/components/ForecastView.tsx, src/features/weather/components/ForecastSkeleton.tsx, src/features/weather/components/ForecastError.tsx, src/features/weather/components/ForecastView.test.tsx  · → AC-7, AC-8, AC-10, AC-11, AC-12, AC-16, EC-1
- [x] T11 [P]  Datenschutzhinweise ergänzen nach `design.md` → „Datenschutzhinweise (Inhalt für AC-22)“: Ort und Zweck, Open-Meteo (Sitz Schweiz, Server-IP, Suchbegriff bzw. Koordinaten, bis zu 90 Tage in Protokollen, CC BY 4.0), Speicherdauer, „So entfernst du deinen Ort“  · files: src/features/privacy/PrivacyNotice.tsx  · → AC-22

## Ebene 5 — Verdrahtung

- [x] T12  `LocationWeatherSection` (Leerzustand, Ortszeile, Suchmodus, Vorhersage-Zustände laden/ok/fehler; Abruf beim ersten Anzeigen und nach dem Speichern; fortlaufende Abrufnummer + Koordinatenvergleich verwirft späte Antworten; Fehler ersetzt alte Werte vollständig; `no_location` → Leerzustand; Toasts „Ort gespeichert“, „Ort entfernt“, Fehlertoast) und Übersicht `dashboard/page.tsx` (lädt den Ort serverseitig, Willkommenskarte entfällt, Überschrift „Übersicht“ für Screenreader bleibt); mit Komponententest inkl. vertauscht eintreffender Antworten  · files: src/features/weather/components/LocationWeatherSection.tsx, src/features/weather/components/LocationWeatherSection.test.tsx, src/app/(app)/dashboard/page.tsx  · → AC-1, AC-5, AC-6, AC-7, AC-11, AC-14, EC-1, EC-3, EC-6, EC-7, PROJ-1 AC-19

## Ebene 6 — Nachzug BUG-1: Landkreis und Trefferzeilen (2026-12-09)

- [x] T13 [P]  Landkreis aus der Geocoding-Antwort: Suchtreffer-Typ = Ort + optionaler Landkreis (nur Anzeige); bei Ländercode `DE` aus `admin3`, sonst aus `admin2`; entfällt, wenn leer, kein Text, länger als 200 Zeichen oder gleich Ortsname bzw. Region (ohne Groß-/Kleinschreibung) — der Treffer bleibt; Rückgabetyp von `searchPlaces` auf den Suchtreffer-Typ. Tests je Regel (DE mit `admin3`, AT mit `admin2`, Gleichheit mit Name/Region, leer, kein Text, zu lang) und ein Test, dass die Ortsprüfung beim Speichern den Landkreis verwirft  · files: src/features/weather/forecast.schema.ts, src/features/weather/forecast.schema.test.ts, src/features/weather/openmeteo.integration.ts, src/features/weather/location.schema.test.ts  · → AC-2, AC-21, EC-8
- [x] T14 [P]  Reine Funktion für die Zeilen einer Trefferliste nach `design.md` → „Unterscheidbare Treffer“: „Name — Landkreis, Region, Land“ (fehlende Teile samt Komma weg); Zeilen, die mehrfach vorkommen, bekommen „ · B° N, L° O“ (zwei Nachkommastellen, deutsches Komma, N/S und O/W); Eingabe strukturell (Name, Landkreis optional, Region, Land, Breite, Länge), damit unabhängig von T13. Tests: Neukirchen-Paar, Südhalbkugel/West, Dreifach-Gleichstand, Gleichstand nur bei einem Teil, kein Gleichstand, auch gerundet gleiche Koordinaten, fehlender Landkreis bzw. Region  · files: src/features/weather/forecast.rules.ts, src/features/weather/forecast.rules.test.ts  · → AC-2, EC-9

## Ebene 7 — Nachzug BUG-1: Trefferliste

- [x] T15  `LocationSearch` zeigt die Zeilen aus T14 und nutzt den Suchtreffer-Typ aus T13; Komponententest mit zwei Neukirchen-Treffern (unterscheidbar, Koordinaten nur bei gleichen Zeilen) und Prüfung, dass die Ortszeile nach dem Speichern weiterhin „Region, Land“ zeigt  · files: src/features/weather/components/LocationSearch.tsx, src/features/weather/components/LocationSearch.test.tsx  · → AC-2, AC-5, EC-9

## AC-Abdeckung

| AC/EC | Aufgaben |
|---|---|
| AC-1 | T8, T12 |
| AC-2 | T3, T5, T7, T8, T13, T14, T15 |
| AC-3 | T2, T4, T7, T8 |
| AC-4 | T4, T5, T7, T8 |
| AC-5 | T6, T7, T12, T15 |
| AC-6 | T6, T7, T9, T12 |
| AC-7 | T7, T10, T12 |
| AC-8 | T3, T4, T10 |
| AC-9 | T4 |
| AC-10 | T10 |
| AC-11 | T7, T10, T12 |
| AC-12 | T4, T5, T7, T10 |
| AC-13 | T3, T5 |
| AC-14 | T12 |
| AC-15 | T4, T5, T7, T8 |
| AC-16 | T8, T10 |
| AC-17 | T1, T6, U1 |
| AC-18 | T1, T7, U1 |
| AC-19 | T1, U1 |
| AC-20 | T5, T7 |
| AC-21 | T1, T2, T6, U1, T13 |
| AC-22 | T11 |
| EC-1 | T8, T9, T10, T12 |
| EC-2 | T1, T6 |
| EC-3 | T12 |
| EC-4 | T5 |
| EC-5 | T9 |
| EC-6 | T6, T7, T12 |
| EC-7 | T7, T12 |
| EC-8 | T2, T5, T8, T13 |
| EC-9 | T14, T15 |
| PROJ-1 AC-19 (geändert) | T12 |

Laufzeitfälle aus `design.md` → Quality and Failure Behavior prüft `/qa` gegen die laufende App und das gehostete Projekt: RLS mit zwei Konten und direkter Datenabfrage (AC-17, AC-18), Löschweitergabe bei „Konto löschen“ (AC-19), zwei Speichervorgänge für dasselbe Konto (EC-2), Netzwerkprotokoll des Browsers ohne Anfrage an `open-meteo.com` (AC-20), 10-Sekunden-Grenze bei blockierter Open-Meteo-Adresse (AC-12, AC-15) und in der Regressions-Lane das geänderte PROJ-1 AC-19.

## Parallelisierung

- **Ebenen sind Schranken.** Datenbank und Prüfregeln → Server-Bausteine → Server-Funktionen → Oberflächen-Bausteine → Verdrahtung → (Nachzug BUG-1) Landkreis und Trefferzeilen → Trefferliste.
- **`[P]` verlangt getrennte Dateien.** Keine zwei `[P]`-Aufgaben einer Ebene nennen denselben Pfad unter `files:`. T7 und T12 laufen allein, weil ihre Dateien aufeinander aufbauen.
- **`[user]`-Aufgaben laufen nie parallel und werden nie gebaut.** `/build` gibt U1 nach Ebene 1 als Übergabe aus und macht weiter; ohne U1 prüft `/build` die Datenzugriffe nur gegen Test-Doubles.
- Während `/build` läuft jede `[P]`-Aufgabe der aktiven Ebene in einem eigenen Subagenten mit isoliertem Git-Worktree; der Hauptagent integriert, prüft gegen die AC-IDs der Ebene und hakt hier ab.
