# PROJ-3 Tasks — Persönliche Wetterbewertung

> Erzeugt von `/tasks` aus `spec.md` und `design.md`. Das ist der geordnete, nachverfolgbare Bauplan zwischen dem Vertrag (WAS) und dem Bau (WIE).
> `[P]` = parallelisierbar: Die Dateien der Aufgabe überschneiden sich mit keiner anderen `[P]`-Aufgabe derselben Ebene, `/build` gibt sie deshalb an einen eigenen Subagenten.
> Ebenen laufen **nacheinander** (jede ist eine Schranke). Aufgaben **innerhalb** einer Ebene laufen parallel, wo `[P]` steht. Jede Aufgabe nennt die AC-IDs aus `spec.md`, die sie erfüllt (Kette AC → Task → Test).
> `[user]` = ein Schritt, den nur der Nutzer ausführen kann: `where:` statt `files:`, nie `[P]`, abgehakt vom Nutzer.
> Owner: `/tasks` legt diese Datei an, `/build` hakt die Aufgaben ab, außer den `[user]`-Aufgaben, die der Nutzer abhakt.
> Kein Statusfeld hier: Der Status des Features steht nur in `features/INDEX.md`.

Überblick: 11 technische Aufgaben (T1 bis T11) in 5 Ebenen, dazu 1 Nutzer-Aufgabe (U1). Alle Pfade unter `src/features/rating/` außer Migration, PROJ-2-Abschnitt, Übersicht und Datenschutzhinweisen. Keine neuen Pakete, keine neuen Umgebungsvariablen.

**Gemeinsame Feldnamen der Grenzwerte** (gelten für T1 als Spaltennamen in snake_case, für T2 als Ausgabe der Prüfung und für T3 als Eingabe der Bewertung, damit T2 und T3 parallel laufen können):
`maxTempYellow`, `maxTempRed`, `minTempYellow`, `minTempRed`, `precipProbYellow`, `precipProbRed`, `precipSumYellow`, `precipSumRed`, `windYellow`, `windRed`.
Regelreihenfolge überall: Höchsttemperatur, Tiefsttemperatur, Niederschlagswahrscheinlichkeit, Niederschlagsmenge, Wind. Ampelstufen: `green`, `yellow`, `red`.

## Ebene 1 — Datenbank und reine Regeln

- [x] T1 [P]  Migration `weather_thresholds` und `weather_checks` nach `design.md` → Data Model: `weather_thresholds` mit Nutzer-ID als Primärschlüssel und Fremdschlüssel auf `profiles` mit Löschweitergabe, zehn Zahlenspalten mit Bereichs-, Nachkommastellen- und Rangfolge-Prüfbedingungen, Geändert-am vom Server; `weather_checks` mit Nutzer-ID als Primärschlüssel und Fremdschlüssel auf `saved_locations` mit Löschweitergabe, Geprüft-am vom Server, Quelle nur „Open-Meteo“, Ortsname/Region/Land mit Längenprüfung, Tage als strukturierte Liste mit genau 3 Einträgen, Grenzwerte als strukturierte Momentaufnahme; keine Koordinaten, keine weiteren Spalten. Je Tabelle: RLS an, alle Rechte entziehen, **SELECT, INSERT, UPDATE, DELETE** nur für `authenticated`, vier Policies „nur eigene Zeile“  · files: supabase/migrations/20261209120000_proj3_rating.sql  · → AC-12, AC-13, AC-14, AC-15, EC-3
- [x] T2 [P]  `thresholds.schema.ts`: Prüfregeln nach `design.md` → „Prüfregeln für Grenzwerte“ (Text-Eingabe, Komma/Punkt, Minus auch „−“, Pflicht, Bereiche, Nachkommastellen, Rangfolge am Rot-Feld, Meldungen wörtlich aus dem Design), Ausgabe zehn Zahlen mit den gemeinsamen Feldnamen, Vorschlagswerte als Konstante; Unit-Tests je Regel inkl. Bereichsgrenzen, „-5,5“, „−3“, „4.5“, leer, Text, zu viele Nachkommastellen, Gelb = Rot  · files: src/features/rating/thresholds.schema.ts, src/features/rating/thresholds.schema.test.ts  · → AC-1, AC-3, EC-7, EC-8
- [x] T3 [P]  `rating.rules.ts`: Bewertungsregel nach `design.md` → „Bewertungsregel“ (Rundung auf Anzeigegenauigkeit, Stufe je Regel inklusiv, Tagesampel = schlechteste Stufe, Gründe Rot vor Gelb in Regelreihenfolge, Grundtexte und Farbwörter, „Alle Werte liegen innerhalb deiner Grenzen.“), Zeile „Geprüft am Mi. 9.12. um 08:45“ und Hinweis „Keine aktuelle Bewertung möglich. Letzte Prüfung: … für <Ortsname>“ mit Zeit als Eingabe; nutzt Typen und Tagesbeschriftung aus `src/features/weather/forecast.rules.ts`; Unit-Tests je Regel genau auf, knapp darunter, knapp darüber (z. B. 49,9 / 50 / 50,1 km/h; 5,1 / 5 / 4,9 °C), Rundungsfall 49,96 km/h, gemischte Stufen, Determinismus  · files: src/features/rating/rating.rules.ts, src/features/rating/rating.rules.test.ts  · → AC-5, AC-6, AC-7, AC-8, AC-9, EC-1, EC-2
- [ ] U1 [user]  Nach T1: Migration ins Projekt übertragen (`npx supabase db push --remote`, Projekt ist bereits verknüpft; ohne `--remote` zielt die CLI auf die lokale Docker-Datenbank)  · where: Terminal im Projektordner  · → AC-12, AC-13, AC-14, AC-15

## Ebene 2 — Datenzugriff

- [x] T4 [P]  `thresholds.data.ts` (server-only, Nutzer-Client, nie Admin): `getThresholds(userId)` (keine Zeile = „keine Grenzwerte“), `saveThresholds(userId, werte)` als „anlegen oder ersetzen“ in einem Schritt; Datenbankfehler → `storage_failed`; Tests gegen einen Test-Double des Clients  · files: src/features/rating/thresholds.data.ts, src/features/rating/thresholds.data.test.ts  · → AC-2, AC-12, EC-3
- [x] T5 [P]  `checks.data.ts` (server-only, Nutzer-Client): `saveCheck(userId, prüfung)` als „anlegen oder ersetzen“, schreibt nur die erlaubten Felder (keine Koordinaten); `getLastCheckSummary(userId)` liefert nur Zeitpunkt und Ortsname; Datenbankfehler → `storage_failed`; Tests gegen Test-Double, inkl. Prüfung der geschriebenen Felder  · files: src/features/rating/checks.data.ts, src/features/rating/checks.data.test.ts  · → AC-8, AC-9, AC-15, EC-3

## Ebene 3 — Server-Funktionen

- [x] T6  `rating.server.ts` (`getForecastWithRating(userId, now)`: Vorhersage über `getForecastForUser`, Grenzwerte lesen, bewerten, Prüfung aus Ort der Vorhersage speichern, dasselbe Objekt zurückgeben; Ergebnisse „ok“ inkl. Hinweis, ob gespeichert, „keine Grenzwerte“, „nicht verfügbar“ mit optionaler Kurzfassung; bei `no_location` keine Kurzfassung; Grenzwert-Lesefehler → „nicht verfügbar“ ohne Bewertung mit Vorschlagswerten) und `rating.actions.ts` (`loadForecastWithRating`, `saveThresholdsAction`; jede ruft zuerst `requireUser()`, Nutzer-ID nur aus der Sitzung, Eingabe serverseitig mit `thresholds.schema.ts` geprüft, `invalid_input` mit Feldmeldungen); Tests mit Fake-Vorhersage: gespeicherte = zurückgegebene Bewertung, Fehlerfälle ohne Speichern  · files: src/features/rating/rating.server.ts, src/features/rating/rating.server.test.ts, src/features/rating/rating.actions.ts, src/features/rating/rating.actions.test.ts  · → AC-1, AC-2, AC-3, AC-8, AC-9, AC-10, AC-15, EC-5, EC-8, EC-9

## Ebene 4 — Oberflächen-Bausteine

- [x] T7 [P]  `ThresholdForm` (fünf Zeilen à Gelb/Rot mit Beschriftungen und Einheiten aus dem Design, Textfelder mit `inputmode="decimal"`, react-hook-form + Zod-Resolver, Feldmeldungen, „Grenzwerte speichern“ gesperrt während des Speicherns, Serverfeldmeldungen übernehmen) und `ThresholdDialog` („Grenzwerte bearbeiten“, vorbelegt mit gespeicherten Werten, Schließen ändert nichts); Komponententest inkl. Doppelklick = ein Aufruf  · files: src/features/rating/components/ThresholdForm.tsx, src/features/rating/components/ThresholdDialog.tsx, src/features/rating/components/ThresholdForm.test.tsx  · → AC-1, AC-2, AC-3, AC-4, EC-4, EC-7
- [x] T8 [P]  `RatingDays` (drei Zeilen mit Tagesbeschriftung, Badge mit Farbe und Wort, Gründe als Liste oder Grün-Satz, Fußzeile „Geprüft am …“) und `RatingSkeleton` (drei Tageszeilen); Komponententest  · files: src/features/rating/components/RatingDays.tsx, src/features/rating/components/RatingSkeleton.tsx, src/features/rating/components/RatingDays.test.tsx  · → AC-6, AC-7, AC-8, AC-11
- [x] T9 [P]  `LocationWeatherSection` (PROJ-2) um drei optionale Eingänge erweitern nach `design.md` → „Änderungen an PROJ-2-Code“: Lader statt `loadForecast`, Meldung bei jeder Zustandsänderung (`idle`, `loading`, `ok`, `error` mit vollständigem Ergebnis), Neu-laden-Signal; verworfene späte Antworten werden nicht gemeldet; ohne die Eingänge unverändert; importiert nichts aus `rating`; bestehende Tests grün, neue Tests für die drei Eingänge  · files: src/features/weather/components/LocationWeatherSection.tsx, src/features/weather/components/LocationWeatherSection.test.tsx  · → AC-8, AC-11, EC-6
- [x] T10 [P]  Datenschutzhinweis ergänzen nach `design.md` → „Datenschutzhinweis (AC-16)“  · files: src/features/privacy/PrivacyNotice.tsx  · → AC-16

## Ebene 5 — Verdrahtung

- [x] T11  `RatingCard` (alle Zustände nach dem Komponentenbaum: keine Grenzwerte mit Hinweis + Formular, kein Ort, Laden, Fehler mit farbloser Kurzfassung, Bewertung; „Grenzwerte bearbeiten“ nur mit gespeicherten Werten; Toasts „Grenzwerte gespeichert“, Fehlertoast, „Die Prüfung konnte nicht gespeichert werden.“), `DashboardWeather` (gibt der PROJ-2-Karte `loadForecastWithRating` als Lader, reicht Zustände an `RatingCard`, löst nach gespeicherten Grenzwerten das Neu-laden-Signal aus, wenn ein Ort gespeichert ist) und `dashboard/page.tsx` (lädt Grenzwerte zusätzlich, rendert `DashboardWeather`, Überschrift „Übersicht“ bleibt); Komponententest: keine alte Ampel nach Fehler oder Ortswechsel, Zustände je Fall  · files: src/features/rating/components/RatingCard.tsx, src/features/rating/components/DashboardWeather.tsx, src/features/rating/components/RatingCard.test.tsx, src/app/(app)/dashboard/page.tsx  · → AC-1, AC-2, AC-4, AC-8, AC-9, AC-10, AC-11, EC-5, EC-6, EC-9

## AC-Abdeckung

| AC/EC | Aufgaben |
|---|---|
| AC-1 | T2, T6, T7, T11 |
| AC-2 | T4, T6, T7, T11 |
| AC-3 | T2, T6, T7 |
| AC-4 | T7, T11 |
| AC-5 | T3 |
| AC-6 | T3, T8 |
| AC-7 | T3, T8 |
| AC-8 | T3, T5, T6, T8, T9, T11 |
| AC-9 | T3, T5, T6, T11 |
| AC-10 | T6, T11 |
| AC-11 | T8, T9, T11 |
| AC-12 | T1, T4, U1 |
| AC-13 | T1, U1 |
| AC-14 | T1, U1 |
| AC-15 | T1, T5, T6, U1 |
| AC-16 | T10 |
| EC-1 | T3 |
| EC-2 | T3 |
| EC-3 | T1, T4, T5 |
| EC-4 | T7 |
| EC-5 | T6, T11 |
| EC-6 | T9, T11 |
| EC-7 | T2, T7 |
| EC-8 | T2, T6 |
| EC-9 | T6, T11 |

Laufzeitfälle aus `design.md` → Quality and Failure Behavior prüft `/qa` gegen die laufende App und das gehostete Projekt: RLS mit zwei Konten und direkter Datenabfrage (AC-12), Löschweitergabe bei „Ort entfernen“ und „Konto löschen“ (AC-13, AC-14, EC-9), zwei Speichervorgänge für dasselbe Konto (EC-3) sowie die PROJ-2-Regression wegen T9.

## Parallelisierung

- **Ebenen sind Schranken.** Datenbank und reine Regeln → Datenzugriff → Server-Funktionen → Oberflächen-Bausteine → Verdrahtung.
- **`[P]` verlangt getrennte Dateien.** Keine zwei `[P]`-Aufgaben einer Ebene nennen denselben Pfad unter `files:`. T6 und T11 laufen allein.
- **`[user]`-Aufgaben laufen nie parallel und werden nie gebaut.** `/build` gibt U1 nach Ebene 1 als Übergabe aus und macht weiter; ohne U1 prüft `/build` die Datenzugriffe nur gegen Test-Doubles.
- Während `/build` läuft jede `[P]`-Aufgabe der aktiven Ebene in einem eigenen Subagenten mit isoliertem Git-Worktree; der Hauptagent integriert, prüft gegen die AC-IDs der Ebene und hakt hier ab.
