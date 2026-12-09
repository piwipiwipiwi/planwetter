# PROJ-2 — Tech Design: Ort & Wetterabruf

> Technischer Entwurf (das WIE) zu `spec.md`. Zwei Leser: der PM, der ihn freigibt, und `/build`, das direkt danach baut. Kein Code, aber so genau, dass nichts geraten werden muss.
> Owner: `/architecture`. Der Vertrag (WAS) steht in `spec.md`, die Aufgaben in `tasks.md`.

## Antworten auf die offenen Fragen der Spec

- **MCP oder direkte API?** Direkte, schlüsselfreie Open-Meteo-API, aufgerufen nur vom PlanWetter-Server. Begründung als projektweite Entscheidung in **ADR-003** (`docs/decisions.md`), wie es das PRD für diesen Fall verlangt.
- **Wie bleibt AC-20 gewährleistet?** Browser sprechen nie mit Open-Meteo. Ortssuche und Vorhersage laufen als Server Actions. Open-Meteo sieht deshalb nur die IP des PlanWetter-Servers, und die Anfrage enthält nur Suchbegriff bzw. Koordinaten und feste Parameter, keine Nutzer-ID, keine E-Mail und keine weitergereichten Header.
- **Region, Tarif und Rolle von Open-Meteo:** Laut Nutzungsbedingungen (open-meteo.com/en/terms, gelesen am 2026-12-09) sitzt der Anbieter in der Schweiz (OpenMeteo GmbH). Ein Serverstandort ist nicht angegeben. Der kostenlose Tarif gilt nur nicht-kommerziell, mit weniger als 10.000 Abrufen pro Tag, 5.000 pro Stunde und 600 pro Minute. Für den Prüfungsbetrieb reicht das. Die Rolle (Auftragsverarbeiter oder eigenständiger Empfänger) bleibt offen für die Zeit vor echten Nutzern (siehe `docs/privacy.md`).

## Voraussetzung erledigt: `/refine PROJ-1` für AC-19

Erledigt am 2026-12-09. AC-19 prüft jetzt Kopfzeile und die zugängliche Überschrift „Übersicht“ statt des Kartentexts. Die Wetteransicht darf die Willkommenskarte ersetzen. `/qa PROJ-2` prüft das geänderte AC-19 in der Regressions-Lane nach (siehe „Quality and Failure Behavior“).

## Component Structure

```
/dashboard (Server Component, src/app/(app)/dashboard/page.tsx)
+-- prüft Anmeldung (requireUser) und lädt den gespeicherten Ort des Nutzers
+-- Abschnitt „Ort & Vorhersage“ (Karte, Client Component LocationWeatherSection)
    +-- Abschnittskopf: Titel „Ort & Vorhersage“
    |
    +-- [kein Ort gespeichert] Leerzustand (AC-1)
    |   +-- Satz „Noch kein Ort gespeichert.“
    |   +-- Ortssuche (LocationSearch)
    |
    +-- [Ort gespeichert] Ortszeile (SavedLocation)
    |   +-- Name, darunter „Region, Land“ (Region nur, falls vorhanden)
    |   +-- Button „Ort ändern“ → klappt die Ortssuche auf (Button „Abbrechen“ klappt sie zu)
    |   +-- Button „Ort entfernen“ → Bestätigungsdialog (RemoveLocationDialog)
    |
    +-- Ortssuche (LocationSearch), im Leerzustand immer sichtbar, sonst nach „Ort ändern“
    |   +-- Suchfeld „Ort suchen“ + Button „Suchen“ (gesperrt während der Suche, EC-1)
    |   +-- Feldfehler unter dem Suchfeld (AC-3)
    |   +-- Trefferliste: bis zu 10 Einträge als Buttons „Name — Landkreis, Region, Land“ (AC-2;
    |   |   Landkreis und Region nur, falls vorhanden); bei noch gleichen Zeilen zusätzlich
    |   |   „· 54,32° N, 11,01° O“ (EC-9, Regel unter „Unterscheidbare Treffer“)
    |   |   (alle Treffer gesperrt, solange ein Ort gespeichert wird, EC-1)
    |   +-- „Kein Ort gefunden. Prüfe die Schreibweise.“ (AC-4)
    |   +-- Fehlerhinweis + „Erneut versuchen“ (AC-15, AC-16)
    |
    +-- Vorhersage (nur bei gespeichertem Ort)
        +-- Ladezustand: Skeleton mit drei Tageszeilen (AC-7, AC-11)
        +-- Fehlerzustand: Inline-Hinweis + „Erneut versuchen“ (AC-12 bis AC-14, AC-16)
        +-- Ergebnis (ForecastView)
            +-- drei Tageskarten nebeneinander (mobil untereinander):
            |   „Heute, Mi. 9.12.“ / „Morgen, Do. 10.12.“ / „Übermorgen, Fr. 11.12.“
            |   je Tag: Temperatur „3 bis 8 °C“, Niederschlag „40 % · 1,2 mm“, Wind „bis 25 km/h“
            +-- Fußzeile (AC-10): „Wetterdaten: Open-Meteo.com · Lizenz: CC BY 4.0 · abgerufen um 14:32“
            |   „Open-Meteo.com“ verlinkt auf https://open-meteo.com/,
            |   „CC BY 4.0“ auf https://creativecommons.org/licenses/by/4.0/
            |   (beide in neuem Tab, mit rel="noopener noreferrer")
            +-- Button „Aktualisieren“ (gesperrt während des Abrufs, AC-11, EC-1)
```

Zahlen werden deutsch formatiert (Komma als Dezimalzeichen), Temperatur, Niederschlagsmenge und Wind mit höchstens einer Nachkommastelle, Wahrscheinlichkeit ganzzahlig. Es wird nur angezeigt, nicht gerundet weitergegeben (PROJ-3 bekommt die ungerundeten Werte). Das Runden für die Anzeige verändert die Daten nicht inhaltlich; einen Änderungshinweis nach CC BY 4.0 braucht es dafür nicht. Erst PROJ-3 leitet eine eigene Bewertung ab und kennzeichnet sie als solche.

**Bestätigungsdialog „Ort entfernen“:** Text „Dein gespeicherter Ort wird gelöscht. Du kannst danach jederzeit einen neuen Ort suchen.“, Buttons „Abbrechen“ und „Ort entfernen“ (destructive). Während des Löschens ist der Bestätigungs-Button gesperrt (EC-1). Abbrechen ändert nichts (EC-5).

**Rückmeldungen (Toast):** „Ort gespeichert“ (AC-5, EC-6), „Ort entfernt“ (AC-6). Scheitert Speichern oder Entfernen, erscheint ein Toast „Das hat gerade nicht geklappt. Bitte versuche es erneut.“, und der bisherige Zustand bleibt sichtbar.

## Code Structure

| Module / path | Responsibility and interface | Allowed dependencies / reused modules |
| --- | --- | --- |
| `src/features/weather/location.schema.ts` | Rein. Regeln für den **Suchbegriff** (getrimmt, 2 bis 100 Zeichen, AC-3) und für einen **Ort** (Name 1–200, Region 0–200 oder leer, Land 1–100, Breite −90 bis 90, Länge −180 bis 180, AC-21). Gilt im Browser und auf dem Server. | Zod |
| `src/features/weather/forecast.schema.ts` | Rein. Prüfregeln für die **Antworten von Open-Meteo**: Geocoding-Treffer und Tagesvorhersage (siehe „Prüfung der Antworten“). Ergebnis ist entweder die bereinigte Vorhersage oder „ungültig“. | Zod |
| `src/features/weather/forecast.rules.ts` | Rein. (1) Aus geprüften Rohdaten genau drei Tage bilden (AC-8, AC-13). (2) Tagesbeschriftung „Heute/Morgen/Übermorgen, Wochentag. T.M.“ aus dem **Datum am Ort** bilden, nicht aus der Browserzeit (AC-9). (3) Zahlenformat für die Anzeige. (3a) Anzeigezeilen der Trefferliste inklusive Koordinaten bei Gleichstand (AC-2, EC-9, siehe „Unterscheidbare Treffer“). (4) Fehlercode → feste deutsche Meldung (Tabelle unten). Zeit kommt als Eingabe herein. | `forecast.schema.ts`, `location.schema.ts` |
| `src/features/weather/openmeteo.integration.ts` (server-only) | Einzige Stelle, die Open-Meteo aufruft. `searchPlaces(begriff)` und `fetchDailyForecast(breite, länge)`. Baut die Anfrage nur aus diesen Werten und festen Parametern, Zeitlimit 10 Sekunden, kein Zwischenspeicher, prüft die Antwort mit `forecast.schema.ts`. Gibt ein Ergebnis zurück: Erfolg mit Daten oder Fehlercode `timeout`, `unavailable` oder `invalid_data`. Wirft bei erwarteten Fehlern nichts. | `forecast.schema.ts`, globales `fetch` |
| `src/features/weather/location.data.ts` (server-only) | Gespeicherter Ort über den **Nutzer-Client** (RLS greift): `getSavedLocation(userId)`, `saveLocation(userId, ort)` (anlegen oder ersetzen, siehe EC-2), `deleteLocation(userId)`. Nie über den Admin-Client. | `src/lib/supabase/server.ts` |
| `src/features/weather/weather.actions.ts` (`'use server'`) | Server Actions für die Oberfläche: `searchLocations`, `saveSelectedLocation`, `removeLocation`, `loadForecast`. Jede ruft zuerst `requireUser()` auf, prüft Eingaben serverseitig und gibt ein Ergebnis mit festem Code zurück (Details unter „Behaviors & Access“). | Module oben, `src/features/auth/session.ts` |
| `src/features/weather/forecast.server.ts` (server-only) | `getForecastForUser(userId)`: liest den gespeicherten Ort und ruft die Vorhersage ab. Wird von `loadForecast` genutzt und **später von PROJ-3** („Wetter prüfen“ bewertet serverseitig eine frisch abgerufene Vorhersage, nie Werte aus dem Browser). | `location.data.ts`, `openmeteo.integration.ts`, `forecast.rules.ts` |
| `src/features/weather/components/LocationWeatherSection.tsx` (Client) | Hält den Zustand des Abschnitts: Ort, Suchmodus, Vorhersage-Zustand (`laden`, `ok`, `fehler`). Startet den Abruf beim Öffnen und nach dem Speichern, verwirft veraltete Antworten (EC-3). | Komponenten unten, `weather.actions.ts`, `forecast.rules.ts` |
| `src/features/weather/components/LocationSearch.tsx` (Client) | Suchformular mit react-hook-form und Zod-Resolver, Trefferliste (Zeilen aus `forecast.rules.ts`), Leer- und Fehlerzustand | `location.schema.ts`, `weather.actions.ts`, shadcn `form`, `input`, `button`, `alert` |
| `src/features/weather/components/SavedLocation.tsx`, `RemoveLocationDialog.tsx` (Client) | Ortszeile mit „Ort ändern“ und „Ort entfernen“ sowie der Bestätigungsdialog | shadcn `button`, `alert-dialog` |
| `src/features/weather/components/ForecastView.tsx`, `ForecastSkeleton.tsx`, `ForecastError.tsx` | Anzeige der drei Tage mit Quelle und Abrufzeit, Skeleton, Fehlerhinweis | `forecast.rules.ts`, shadcn `card`, `skeleton`, `alert`, `button`, lucide-Symbole |
| `src/app/(app)/dashboard/page.tsx` | Ersetzt die Willkommenskarte durch den Abschnitt (erlaubt seit `/refine PROJ-1` vom 2026-12-09). Die Überschrift „Übersicht“ (nur für Screenreader) bleibt. Lädt den gespeicherten Ort serverseitig und gibt ihn als Startwert hinein. | `session.ts`, `location.data.ts`, `LocationWeatherSection` |
| `src/features/privacy/PrivacyNotice.tsx` | Ergänzt um den Inhalt aus AC-22 (Text siehe unten) | — |

Der Ordnername `weather` ist der stabile Produktname der Funktion. PROJ-3 legt seine Bewertung in einen eigenen Ordner und nutzt `forecast.server.ts` als Schnittstelle.

## Footprint

- **Code and tests:** `src/features/weather/**` (Module und Komponenten wie oben, Tests direkt daneben); `src/app/(app)/dashboard/page.tsx` (geändert); `src/features/privacy/PrivacyNotice.tsx` (ergänzt)
- **Migrations, tables and access policies:** `supabase/migrations/<ts>_proj2_saved_locations.sql`: Tabelle `saved_locations`, RLS mit vier Policies „nur eigene Zeile“ (lesen, anlegen, ändern, löschen), Rechte nur für `authenticated`
- **Environment-variable names:** keine neuen. Open-Meteo braucht im kostenlosen Tarif keinen Schlüssel. Die Adressen der beiden Dienste stehen fest im Integrationsmodul.
- **Packages:** keine neuen
- **Route, shell and external-service attach points:** Route `/dashboard` (Inhalt), Seite `/privacy` (Text); keine Änderung an Kopfzeile, Navigation oder Layout; externe Dienste `https://geocoding-api.open-meteo.com/v1/search` und `https://api.open-meteo.com/v1/forecast`, nur vom Server aus

## Quality and Failure Behavior

| AC/EC | Conditions and measurable bound | Mechanism | Planned verification |
| --- | --- | --- | --- |
| AC-12, AC-15 | Dienst antwortet nicht → Fehlerzustand spätestens 10 Sekunden nach Beginn des Abrufs | Abbruch des Aufrufs nach 10 Sekunden im Integrationsmodul; jede Zeitüberschreitung wird zu `timeout` | Unit-Test mit einer Gegenstelle, die nie antwortet (falsche Uhr), prüft Code `timeout` nach 10 s. `/qa`: laufende App mit umgeleiteter bzw. blockierter Open-Meteo-Adresse, Zeit bis zur Fehlermeldung gemessen |
| AC-13 | Fehlender, ungültiger oder unvollständiger Wert → ganze Vorhersage ist Fehler | Schemaprüfung in `forecast.schema.ts` vor jeder Weitergabe | Unit-Tests je Regel (Tabelle „Prüfung der Antworten“), jeweils mit genau einem fehlerhaften Wert |
| AC-14 | Erneuter Abruf scheitert → alte Werte weg | Der Abschnitt kennt nur einen Vorhersage-Zustand; „Fehler“ ersetzt „ok“ vollständig | Komponententest: erst Erfolg, dann Fehler → keine Zahl der alten Vorhersage mehr im DOM |
| PROJ-1 AC-19 (geändert 2026-12-09) | Kopfzeile wie bisher, Seitenüberschrift „Übersicht“ (Ebene 1) vorhanden, Willkommenskarte darf fehlen | Überschrift bleibt in `dashboard/page.tsx` | `/qa PROJ-2`, Regressions-Lane: Barrierefreiheitsbaum der Übersicht im Browser (Überschrift, Kopfzeile mit E-Mail und „Abmelden“) |
| AC-10 | Quelle und Lizenz als zwei Links direkt bei der Vorhersage, Abrufzeit in Browserzeit | `ForecastView` rendert die Fußzeile mit festen Link-Zielen | Komponententest: beide Links mit den genauen Zielen vorhanden, Uhrzeit aus festgelegtem Zeitpunkt und Zeitzone. `/qa`: Sichtprüfung im Browser |
| AC-20 | Keine Nutzerdaten und keine Nutzer-IP bei Open-Meteo | Aufruf nur vom Server; die Anfrage enthält ausschließlich die Parameter unter „Anfragen an Open-Meteo“ | Unit-Test prüft die gebaute Adresse (nur erlaubte Parameter). `/qa`: Netzwerkprotokoll des Browsers enthält keine Anfrage an `open-meteo.com` |
| EC-1 | Doppelklick → eine Aktion | Buttons während des Vorgangs gesperrt | Komponententest: Aktion genau einmal aufgerufen |
| EC-2 | Zwei Tabs speichern nacheinander → genau ein Ort, der zuletzt gespeicherte | Ein Ort je Nutzer ist durch den Primärschlüssel garantiert; Speichern ist „anlegen oder ersetzen“ in einem Schritt | `/qa`: zwei Speichervorgänge (auch gleichzeitig) für dasselbe Konto, danach genau eine Zeile mit dem zuletzt gespeicherten Ort |
| EC-3 | Verspätete Antwort für alten Ort wird verworfen | Jede Vorhersage trägt die Koordinaten, für die sie abgerufen wurde, und der Abschnitt zählt seine Abrufe; angezeigt wird nur die Antwort des jüngsten Abrufs, wenn ihre Koordinaten zum angezeigten Ort passen | Komponententest mit zwei absichtlich vertauscht eintreffenden Antworten |

**Fehlerarten:**
- **Erwartete Ablehnung** (Suchbegriff zu kurz oder zu lang, ungültiger Ort beim Speichern): Ergebnis mit Code `invalid_input` und Feldmeldung. Wird nicht protokolliert.
- **Verweigerung** (nicht angemeldet, Sitzung abgelaufen): `requireUser()` leitet zur Anmeldung, wie in PROJ-1. RLS verhindert zusätzlich jeden Zugriff auf fremde Zeilen.
- **Externer Fehler** (Open-Meteo nicht erreichbar, Zeitüberschreitung, Status ungleich 200 einschließlich Abruflimit 429, ungültige Antwort; EC-4): Code `timeout`, `unavailable` oder `invalid_data`. Der Nutzer sieht die feste Meldung, nie technische Details. **Keine automatische Wiederholung**, der Nutzer wählt „Erneut versuchen“. Das Integrationsmodul schreibt **eine** Serverlog-Zeile mit Dienst und Code, **ohne** Suchbegriff, Koordinaten oder Nutzer-ID.
- **Datenbankfehler beim Laden, Speichern oder Entfernen:** Code `storage_failed`, Toast bzw. Fehlerhinweis, eine Logzeile mit Code. Beim Laden der Seite zeigt der Abschnitt einen Fehlerhinweis statt des Leerzustands, damit ein Datenbankausfall nicht wie „kein Ort“ aussieht.
- **Unerwarteter Fehler:** landet in `src/app/error.tsx`, wie in PROJ-1.

**Feste Meldungen (in `forecast.rules.ts`):**

| Code | Wo | Meldung |
| --- | --- | --- |
| `timeout`, `unavailable`, `invalid_data` | Vorhersage | „Die Wetterdaten konnten gerade nicht geladen werden.“ (AC-12) |
| `timeout`, `unavailable`, `invalid_data` | Ortssuche | „Die Ortssuche ist gerade nicht erreichbar.“ (AC-15) |
| `no_results` | Ortssuche | „Kein Ort gefunden. Prüfe die Schreibweise.“ (AC-4) |
| `invalid_input` | Suchfeld | „Bitte gib mindestens 2 Zeichen ein.“ bzw. „Bitte gib höchstens 100 Zeichen ein.“ (AC-3) |
| `storage_failed` | Speichern, Entfernen, Laden | „Das hat gerade nicht geklappt. Bitte versuche es erneut.“ |
| `no_location` | Vorhersage | kein Text: Der Abschnitt wechselt in den Leerzustand (EC-7) |

## Anfragen an Open-Meteo

Beide Aufrufe laufen nur auf dem Server, ohne Schlüssel, mit Zeitlimit 10 Sekunden und ohne Zwischenspeicher (jede Anfrage geht frisch an Open-Meteo). Es werden keine Header aus der Anfrage des Nutzers weitergereicht (kein Cookie, keine weitergeleitete IP).

**Was Open-Meteo dadurch erhält (Datenfluss):**

| Bei | Open-Meteo erhält | Open-Meteo erhält nicht |
| --- | --- | --- |
| Ortssuche | IP-Adresse des PlanWetter-Servers; den getrimmten Suchbegriff; feste Parameter (Anzahl, Sprache, Format); die technischen Standard-Header des Server-`fetch` | IP-Adresse, Cookies oder Browserdaten des Nutzers; E-Mail; Nutzer-ID |
| Vorhersage | IP-Adresse des PlanWetter-Servers; Breite und Länge des gespeicherten Orts; feste Parameter (Tageswerte, Zeitzone automatisch, 3 Tage, Einheiten) | dasselbe wie oben; außerdem weder Ortsname noch Region noch Land |

**Speicherung bei Open-Meteo:** Laut Nutzungsbedingungen (open-meteo.com/en/terms) führt Open-Meteo zur Fehlersuche Webserver-Protokolle, die Koordinaten enthalten können. Sie werden nach 90 Tagen gelöscht. IP-Adressen können aus technischen Gründen erhoben werden, ohne Verknüpfung mit Nutzeridentitäten. PlanWetter kann diese Protokolle weder einsehen noch löschen lassen. Deshalb nennen die Datenschutzhinweise diese Frist (AC-22). „Ort entfernen“ und „Konto löschen“ wirken nur auf die Daten bei PlanWetter.

- **Ortssuche:** `geocoding-api.open-meteo.com/v1/search` mit genau diesen Parametern: `name` = getrimmter Suchbegriff, `count` = 10, `language` = de, `format` = json. Fehlt in der Antwort die Trefferliste oder ist sie leer, ist das Ergebnis `no_results`.
- **Vorhersage:** `api.open-meteo.com/v1/forecast` mit genau diesen Parametern: `latitude`, `longitude` (des gespeicherten Orts), `daily` = Höchst- und Tiefsttemperatur, maximale Niederschlagswahrscheinlichkeit, Niederschlagssumme, maximale Windgeschwindigkeit (in 10 m Höhe), `timezone` = auto (Tagesgrenzen am Ort, AC-9), `forecast_days` = 3, Einheiten ausdrücklich °C, km/h und mm.

## Prüfung der Antworten (AC-13, EC-8)

**Treffer der Ortssuche:** Ein Treffer wird nur übernommen, wenn Name (1–200 Zeichen), Land (1–100 Zeichen) sowie Breite und Länge (gültige Zahlen im erlaubten Bereich) vorhanden sind. Region ist optional (höchstens 200 Zeichen). Der Landkreis ist optional (höchstens 200 Zeichen) und wird so bestimmt: Bei Treffern in Deutschland (Ländercode `DE`) ist es `admin3`, sonst `admin2`. Ist der Wert leer, kein Text oder gleich dem Ortsnamen bzw. der Region (ohne Groß-/Kleinschreibung), entfällt er; ein solcher Treffer wird nicht übersprungen. Ein unvollständiger Treffer wird übersprungen, nicht der ganze Abruf. Ist die Antwort als Ganzes kein erwartetes Objekt, gilt `invalid_data`. Höchstens 10 Treffer werden weitergegeben, in der Reihenfolge von Open-Meteo.

**Vorhersage:** gültig nur, wenn alles zutrifft, sonst `invalid_data`:
- Es gibt eine Tagesliste mit mindestens drei Datumswerten im Format Jahr-Monat-Tag. Verwendet werden die ersten drei, sie müssen aufeinanderfolgende Tage sein.
- Für jeden der drei Tage sind alle fünf Werte vorhanden und endliche Zahlen (kein leerer Wert, kein Text).
- Wahrscheinlichkeit von 0 bis 100, Niederschlagsmenge ≥ 0, Windgeschwindigkeit ≥ 0, Tiefst- ≤ Höchsttemperatur.
- Temperaturen zwischen −90 und 60 °C, Niederschlag ≤ 2000 mm, Wind ≤ 500 km/h (Plausibilitätsgrenzen gegen kaputte Daten).

Sonderzeichen im Suchbegriff (EC-8) gehen nur als korrekt kodierter Adressparameter hinaus. Angezeigte Texte (Ortsnamen) rendert React als Text, nie als HTML. Datenbankzugriffe laufen über den Supabase-Client mit Parametern, nie über zusammengesetzte Abfragen.

## Unterscheidbare Treffer (AC-2, EC-9; Nachzug 2026-12-09, QA BUG-1)

**Anzeigezeile eines Treffers:** „Name — Landkreis, Region, Land“. Teile, die fehlen, entfallen samt Komma; ohne Landkreis und Region also „Name — Land“.

**Gleichstand:** Nach dem Bilden aller Zeilen einer Trefferliste wird verglichen (exakter Text). Jede Zeile, die mindestens ein weiteres Mal vorkommt, bekommt angehängt „ · B° N, L° O“: Breite und Länge auf zwei Nachkommastellen gerundet, deutsches Komma, Betrag ohne Vorzeichen, Richtung N/S für die Breite und O/W für die Länge (z. B. „54,32° N, 11,01° O“, „33,87° S, 151,21° O“). Zeilen ohne Gleichstand bleiben ohne Koordinaten. Gleichen sich auch die gerundeten Koordinaten, bleibt es dabei: Solche Treffer liegen höchstens etwa einen Kilometer auseinander, die Vorhersage ist praktisch dieselbe.

**Was nicht gespeichert wird:** Der Landkreis gehört nur zum Suchergebnis. Beim Speichern schickt der Browser den Treffer wie bisher; die Ortsprüfung (`location.schema.ts`) übernimmt nur Name, Region, Land, Breite und Länge und verwirft alle anderen Felder. Tabelle, Migration, Datenschutzhinweise und die Ortszeile nach dem Speichern (AC-5) bleiben unverändert.

**Woher die Werte kommen (geprüft am 2026-12-09):** Open-Meteo liefert die Verwaltungsebenen von GeoNames. In Deutschland ist `admin2` der Regierungsbezirk (oft leer) und `admin3` der Landkreis („Kreis Ostholstein“, „Landkreis Cham“). In anderen Ländern ist `admin2` die passende Ebene (US County, österreichischer Bezirk, französisches Département).

## Data Model

Passt zu `docs/data-model.md` (Entität `saved_locations`, eingeführt von PROJ-2). Dort sind jetzt die Felder auf Produktebene ergänzt.

```
Jeder gespeicherte Ort (Tabelle saved_locations) hat:
- Nutzer-ID (UUID, Pflicht, Primärschlüssel) = ID des Profils; Fremdschlüssel auf profiles,
  wird mit dem Profil gelöscht (Löschweitergabe: Konto → Profil → Ort, AC-19)
- Name (Text, Pflicht, 1 bis 200 Zeichen)
- Region (Text, optional, höchstens 200 Zeichen; leer, wenn Open-Meteo keine liefert)
- Land (Text, Pflicht, 1 bis 100 Zeichen)
- Breite (Kommazahl, Pflicht, −90 bis 90)
- Länge (Kommazahl, Pflicht, −180 bis 180)
- sonst nichts: kein Suchbegriff, keine Vorhersage, keine Zeitzone, kein Zeitstempel (AC-21)

- Gehört: genau einem Nutzer. Weil die Nutzer-ID der Primärschlüssel ist, kann es pro Nutzer
  höchstens einen Ort geben (EC-2).
- Kept until: der Nutzer den Ort entfernt (AC-6) oder ersetzt (AC-5) oder sein Konto löscht
  (AC-19). Kein automatisches Ablaufdatum.

Zugriff (RLS eingeschaltet, Rechte nur für angemeldete Nutzer, nichts für anon):
- Lesen, Anlegen, Ändern, Löschen: nur die Zeile, deren Nutzer-ID die eigene ist (AC-17)
- Anlegen bzw. Ändern mit einer fremden Nutzer-ID wird von der Datenbank abgelehnt
- Nicht angemeldet: keinerlei Zugriff (AC-18)
```

Die Vorhersage wird **nicht** gespeichert. Sie existiert nur im Speicher des Servers während des Abrufs und im Zustand des Abschnitts im Browser.

## Behaviors & Access

Alle Operationen sind Server Actions. Jede ruft zuerst `requireUser()` auf. Die Nutzer-ID stammt immer aus der Sitzung, nie aus dem Formular oder dem Browser.

```
searchLocations(Suchbegriff)
- Prüft den Suchbegriff (getrimmt, 2–100 Zeichen); sonst invalid_input, keine Anfrage an Open-Meteo
- Ergebnis: Trefferliste (1–10 Orte mit Name, Landkreis (optional, nur zur Anzeige), Region, Land, Breite, Länge) oder
  no_results, timeout, unavailable, invalid_data
- Speichert nichts

saveSelectedLocation(Ort)
- Prüft den Ort mit denselben Regeln wie das Datenmodell; sonst invalid_input
- Legt den Ort des Nutzers an oder ersetzt ihn in einem einzigen Schritt (EC-2, EC-6)
- Ergebnis: gespeicherter Ort oder storage_failed
- Danach startet der Abschnitt den Vorhersageabruf (AC-5)

removeLocation()
- Löscht den Ort des Nutzers. Gab es keinen (z. B. schon in einem anderen Tab entfernt),
  gilt das trotzdem als Erfolg
- Ergebnis: ok oder storage_failed

loadForecast()
- Liest den gespeicherten Ort des Nutzers serverseitig (nie Koordinaten aus dem Browser)
- Kein Ort: no_location (EC-7)
- Sonst Abruf bei Open-Meteo, Prüfung, drei Tage
- Ergebnis: Vorhersage { Ort (Name, Region, Land, Breite, Länge), Abrufzeitpunkt (vom Server,
  UTC), drei Tage mit Datum und fünf Werten } oder timeout, unavailable, invalid_data,
  storage_failed

Abgelehnt, wenn: nicht angemeldet (Weiterleitung zur Anmeldung). Fremde Orte sind
nicht erreichbar: Die Aktionen kennen keine Nutzer-ID als Eingabe, und RLS lässt nur die
eigene Zeile zu.
```

**Abrufzeit (AC-10):** Der Server setzt den Zeitpunkt, an dem die geprüfte Antwort vorlag. Der Browser zeigt ihn als Uhrzeit in seiner eigenen Zeitzone an.

**Ablauf im Abschnitt:** Beim ersten Anzeigen mit gespeichertem Ort und nach jedem erfolgreichen Speichern ruft der Abschnitt `loadForecast` auf (AC-7). Jeder Abruf bekommt eine fortlaufende Nummer. Eine Antwort wird nur angezeigt, wenn sie zum jüngsten Abruf gehört und ihre Koordinaten zum angezeigten Ort passen (EC-3). Liefert `loadForecast` den Code `no_location`, wechselt der Abschnitt in den Leerzustand (EC-7). Ein neu geladener Tab liest den Ort frisch vom Server (EC-2).

## Datenschutzhinweise (Inhalt für AC-22)

Ergänzungen in `PrivacyNotice.tsx`:
- **Welche Daten wir speichern und wozu**, neuer Punkt **„Für deinen Ort:“** Name, Region, Land und Koordinaten des Orts, den du ausgewählt hast, damit wir dir dafür die Vorhersage zeigen können (Art. 6 Abs. 1 lit. b DSGVO). Dein Suchbegriff und die Vorhersage werden nicht gespeichert.
- **Eingesetzte Dienste**, neuer Punkt **„Open-Meteo (OpenMeteo GmbH, Schweiz)“** für Ortssuche und Wettervorhersage. Die Anfragen schickt unser Server, nicht dein Browser. Open-Meteo erhält dabei die IP-Adresse unseres Servers und deinen Suchbegriff bzw. die Koordinaten deines Orts. Es erhält weder deine E-Mail-Adresse noch deine Nutzer-ID noch deine IP-Adresse. Laut Open-Meteo können diese Anfragedaten, etwa die Koordinaten, bis zu 90 Tage in dessen Webserver-Protokollen stehen. Danach werden sie gelöscht. Auf diese Protokolle haben wir keinen Zugriff. Die Wetterdaten stehen unter der Lizenz CC BY 4.0.
- **Wie lange wir Daten speichern**, neuer Punkt: Dein Ort, bis du ihn entfernst, durch einen anderen ersetzt oder dein Konto löschst, dann sofort. Bei Open-Meteo: Anfragedaten in Webserver-Protokollen bis zu 90 Tage (Frist des Anbieters).
- Neuer Abschnitt **„So entfernst du deinen Ort“**: In der Übersicht „Ort entfernen“ wählen und bestätigen. Beim Löschen des Kontos wird der Ort ebenfalls gelöscht.

## Dependencies

Keine neuen Pakete. Genutzt werden die vorhandenen: `zod`, `react-hook-form`, `@hookform/resolvers`, `@supabase/ssr`, shadcn `card`, `form`, `input`, `button`, `alert`, `alert-dialog`, `skeleton`, `sonner`, `lucide-react`.

## Settings the user makes

Keine. Open-Meteo braucht im kostenlosen Tarif weder Konto noch Schlüssel. Die Migration spielt `/build` mit `supabase db push` in das bestehende Projekt ein (ADR-001).

## Technical Decisions

| Decision | Rationale | Alternative considered | Trade-off | Date |
| --- | --- | --- | --- | --- |
| **Open-Meteo direkt über die API statt über einen MCP-Server** (ADR-003, Nutzerentscheidung) | Ein Integrationsmodul mit eigenem 10-Sekunden-Limit und ohne Zwischenspeicher erfüllt AC-10, AC-12 und AC-14 direkt und lässt sich mit einer Test-Gegenstelle prüfen. Keine neue Abhängigkeit. | Community-Server `open-meteo-mcp-server` als Unterprozess über das MCP-SDK | Der PRD-Wunsch „vorzugsweise MCP“ wird nicht wörtlich erfüllt (Prüfung erlaubt API ausdrücklich). **Tragend, aber billig umkehrbar:** Alles hängt an einem Modul, ein späterer Wechsel betrifft nur dieses. | 2026-12-09 |
| Aufrufe nur vom Server, nie aus dem Browser | Nur so erfährt Open-Meteo die IP des Nutzers nicht (AC-20). Die Vorhersage für PROJ-3 entsteht serverseitig und lässt sich nicht im Browser manipulieren. | Abruf direkt aus dem Browser (CORS erlaubt das) | Ein Netzwerkschritt mehr. Alle Nutzer teilen sich das Abruflimit der Server-IP, bei 1–5 Testkonten unerheblich. | 2026-12-09 |
| Ortssuche und Vorhersageabruf als Server Actions | Gleiches Muster wie PROJ-1, Anmeldung über `requireUser()`, keine eigenen API-Routen | Route Handler (`/api/...`) mit eigener Antwort für „nicht angemeldet“ | Server Actions eines Browsers laufen nacheinander. Bei einem Abschnitt mit wenigen Aufrufen spielt das keine Rolle, EC-3 ist trotzdem eigens abgesichert. | 2026-12-09 |
| Abruf nach dem Laden der Seite aus dem Browser angestoßen, nicht beim Rendern auf dem Server | Die Seite erscheint sofort mit Skeleton (AC-7). Ein langsamer Open-Meteo blockiert nicht die ganze Seite bis zu 10 Sekunden. | Abruf in der Server Component mit Streaming | Ein zusätzlicher Aufruf nach dem Laden. Dafür ist „Aktualisieren“ derselbe Weg wie der erste Abruf. | 2026-12-09 |
| Ein Ort pro Nutzer über Nutzer-ID als Primärschlüssel; Speichern als „anlegen oder ersetzen“ in einem Schritt | Die Datenbank garantiert EC-2: Zwei Tabs oder zwei gleichzeitige Klicks können nie zwei Orte erzeugen, der zuletzt geschriebene gewinnt. | Eigene ID plus eindeutige Nutzer-ID; Löschen und Neuanlegen in zwei Schritten | Keine Historie früherer Orte (gewollt, Datenminimierung). | 2026-12-09 |
| Fremdschlüssel auf `profiles` mit Löschweitergabe | Muster aus `docs/data-model.md`: Konto löschen entfernt Profil und Ort in einem Schritt (AC-19), ohne Zusatzcode in der Kontolöschung | Fremdschlüssel direkt auf das Auth-Konto | Keiner: Das Profil hat dieselbe ID wie das Konto und wird selbst mit ihm gelöscht. | 2026-12-09 |
| Der Browser schickt den gewählten Treffer zum Speichern; der Server prüft nur Form und Bereich | Ein zweiter Abruf bei Open-Meteo zum Bestätigen des Treffers wäre ein weiterer Ausfallpunkt. Ein Nutzer kann so höchstens seinen eigenen Ort verfälschen. | Server merkt sich die Treffer oder löst den Treffer per ID bei Open-Meteo erneut auf | Ein manipulierter Ortsname wäre möglich, betrifft aber nur das eigene Konto und wird als Text angezeigt. | 2026-12-09 |
| Ungültige Einzeltreffer der Ortssuche überspringen, ungültige Vorhersage komplett verwerfen | Die Spec verlangt „alles oder nichts“ nur für die Vorhersage (AC-13). Ein Treffer ohne Land ist für die Auswahl wertlos, macht aber die anderen nicht falsch. | Ganze Trefferliste verwerfen | Selten fehlt ein Ort in der Liste, wenn Open-Meteo dazu kein Land liefert. | 2026-12-09 |
| Keine Zeitzone speichern, Tagesgrenzen über `timezone=auto` | Open-Meteo bestimmt die Zeitzone aus den Koordinaten (AC-9). Ein zusätzliches Feld wäre gegen AC-21. | Zeitzone aus dem Treffer mitspeichern | Keiner für PROJ-2. Braucht PROJ-3 die Zeitzone, steht sie in der Antwort der Vorhersage. | 2026-12-09 |
| Tagesbeschriftung aus dem Datum am Ort, Abrufzeit in Browserzeit | „Heute“ ist der Tag am Ort (AC-9), die Abrufzeit betrifft den Nutzer (AC-10). Die Beschriftung kommt aus Position und Datum der Antwort, nicht aus der Uhr des Browsers. | Beschriftung aus dem Browserdatum | Keiner. | 2026-12-09 |
| Quellenangabe mit zwei Links (open-meteo.com, CC-BY-4.0-Lizenztext) in der Fußzeile der Vorhersage (AC-10) | Die Lizenz verlangt Namensnennung, einen Link auf die Lizenz und einen Link neben jeder Stelle, an der die Daten erscheinen (open-meteo.com/en/licence). | Nur ein Textverweis ohne Links | Eine etwas längere Fußzeile. Erscheinen die Werte später auch in PROJ-3, braucht es dort dieselbe Angabe. | 2026-12-09 |
| Keine automatische Wiederholung bei Fehlern | Bei Ausfall oder Limit würde eine Wiederholung das Warten verlängern und das Limit weiter belasten. Der Nutzer entscheidet über „Erneut versuchen“. | Ein automatischer zweiter Versuch | Ein kurzer Aussetzer zeigt sofort den Fehlerzustand. | 2026-12-09 |
| Abschnitt übernimmt den Ort aus der Vorhersage-Antwort (`/build`) | Der Server liest den gespeicherten Ort bei jedem Abruf selbst. Weicht er vom angezeigten ab (in einem anderen Tab geändert), zeigt der Abschnitt nach „Aktualisieren“ den Ort, zu dem die Werte gehören (EC-2). Vorhersage und Ortszeile passen so immer zusammen. | Antwort verwerfen, wenn der Ort nicht passt | Keiner. Beim Neuladen der Seite stimmt beides ohnehin überein. | 2026-12-09 |
| Datenbankfehler beim ersten Lesen zeigt einen Fehler statt des Leerzustands (`/build`) | „Noch kein Ort gespeichert.“ wäre bei einem Lesefehler eine falsche Aussage. Der Abschnitt zeigt „Das hat gerade nicht geklappt. Bitte versuche es erneut.“, und „Erneut versuchen“ lädt Ort und Vorhersage über denselben Abruf. | Leerzustand mit Suchfeld | Bei einem Lesefehler kann der Nutzer nicht sofort suchen, erst nach erfolgreichem erneuten Versuch. | 2026-12-09 |
| Ebenen 2 bis 4 inline gebaut statt als parallele Unterprozesse (`/build`) | Der Kontext war schon geladen; je Ebene höchstens vier kleine Aufgaben mit getrennten Dateien. Ablauf je Ebene unverändert: Integration, ein voller Testlauf, Gegenprobe je Testdatei, Commit. | Ein Unterprozess pro `[P]`-Aufgabe in eigenem Worktree | Keine Zeitersparnis durch Parallelität; dafür kein zweites Einlesen von Spec und Design. | 2026-12-09 |
| Landkreis aus `admin3` (Deutschland) bzw. `admin2` (sonst), nur zur Anzeige (AC-2, Nachzug für QA BUG-1) | Stichproben am 2026-12-09: Für deutsche Orte ist `admin2` der Regierungsbezirk oder leer und trennt die Neukirchen-Treffer nicht; `admin3` ist der Landkreis. In den USA, Österreich, Frankreich und Tschechien ist `admin2` die Kreis-Ebene, `admin3` oft die Gemeinde. | Immer `admin2`; Postleitzahl (meist nicht geliefert, bei Großstädten zwei beliebige) | Die Regel kennt eine Länderausnahme. Für Länder, deren Kreis-Ebene anders liegt, greift EC-9 als Rückfallnetz. | 2026-12-09 |
| Koordinaten nur bei gleichen Zeilen, gebildet in `forecast.rules.ts` als reine Funktion über die ganze Liste (EC-9) | Gleichstand lässt sich nur über alle Treffer zusammen erkennen. Als reine Funktion ist die Regel ohne Netz und ohne Oberfläche testbar. | Koordinaten immer zeigen (Nutzer hat sich am 2026-12-09 dagegen entschieden) | Zwei Treffer mit gleicher Zeile und auf zwei Stellen gleichen Koordinaten bleiben gleich; sie liegen höchstens etwa 1 km auseinander. | 2026-12-09 |

## Open Questions

- [x] `/refine PROJ-1` (AC-19, Willkommenskarte) vor `/build PROJ-2` → erledigt am 2026-12-09
- [ ] PROJ-3: Zeigt die Bewertung Vorhersagewerte an, braucht sie dieselbe Quellen- und Lizenzangabe (Hinweis für `/write-spec PROJ-3`)
