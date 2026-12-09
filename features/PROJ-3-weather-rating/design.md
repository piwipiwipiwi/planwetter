# PROJ-3 — Tech Design: Persönliche Wetterbewertung

> Technischer Entwurf (das WIE) zu `spec.md`. Zwei Leser: der PM, der ihn freigibt, und `/build`, das direkt danach baut. Kein Code, aber so genau, dass nichts geraten werden muss.
> Owner: `/architecture`. Der Vertrag (WAS) steht in `spec.md`, die Aufgaben in `tasks.md`.

## Antworten auf die offenen Fragen der Spec

- **Wo entsteht die Bewertung?** Auf dem Server, im selben Aufruf, der die Vorhersage holt. Eine neue Server Action liest den gespeicherten Ort, ruft die Vorhersage über die bestehende PROJ-2-Schnittstelle `getForecastForUser` ab, liest die Grenzwerte, bewertet, speichert die Prüfung und gibt Vorhersage und Bewertung **zusammen** zurück. Die Vorhersage-Karte (PROJ-2) und die Bewertungs-Karte zeigen damit immer dieselben Werte. Der Browser schickt nie Wetterwerte zum Bewerten, deshalb lässt sich keine Prüfung mit ausgedachten Werten speichern.
- **Wie löscht „Ort entfernen“ die letzte Prüfung (AC-14), ohne PROJ-2 zu ändern?** Über die Datenbank: Die letzte Prüfung hängt am gespeicherten Ort, nicht direkt am Profil. Wird der Ort gelöscht, löscht die Datenbank die Prüfung im selben Schritt mit. Der Code von „Ort entfernen“ bleibt unverändert. Ein neuer Ort ersetzt den alten nur (PROJ-2 speichert per „anlegen oder ersetzen“), dabei bleibt die Prüfung stehen, bis die nächste Bewertung sie ersetzt.

## Component Structure

```
/dashboard (Server Component, src/app/(app)/dashboard/page.tsx)
+-- prüft Anmeldung (requireUser), lädt gespeicherten Ort (PROJ-2) und gespeicherte Grenzwerte (PROJ-3)
+-- DashboardWeather (Client, neu): hält den gemeinsamen Vorhersage-Zustand beider Karten
    |
    +-- Karte „Ort & Vorhersage“ (LocationWeatherSection, PROJ-2, unverändert im Verhalten)
    |   bekommt drei neue, optionale Eingänge (siehe „Änderungen an PROJ-2-Code“)
    |
    +-- Karte „Deine Bewertung“ (RatingCard, neu)
        +-- Abschnittskopf: Titel „Deine Bewertung“, rechts Button „Grenzwerte bearbeiten“
        |   (nur sichtbar, wenn Grenzwerte gespeichert sind, AC-4)
        |
        +-- [keine Grenzwerte] (AC-1, EC-8)
        |   +-- Satz „Lege zuerst deine Grenzwerte fest, dann bewertet PlanWetter die Vorhersage.“
        |   +-- Grenzwert-Formular (ThresholdForm), vorbelegt mit den Vorschlagswerten
        |
        +-- [Grenzwerte, kein Ort] Satz „Speichere zuerst einen Ort, dann bewertet PlanWetter
        |   die Vorhersage.“ (AC-10, EC-9), keine Ampel
        |
        +-- [Grenzwerte, Vorhersage lädt] Skeleton mit drei Tageszeilen (AC-11, EC-6)
        |
        +-- [Grenzwerte, Vorhersage im Fehlerzustand] (AC-9, EC-5)
        |   +-- keine Ampel, keine Gründe
        |   +-- nur falls eine letzte Prüfung existiert, farblos:
        |       „Keine aktuelle Bewertung möglich. Letzte Prüfung: Mi. 9.12. um 08:45 für Neukirchen“
        |
        +-- [Grenzwerte, Bewertung da] RatingDays (AC-6, AC-7, AC-8)
            +-- drei Zeilen „Heute, Mi. 9.12.“ / „Morgen, Do. 10.12.“ / „Übermorgen, Fr. 11.12.“
            |   je Zeile: Ampel-Badge mit Farbe UND Wort („Grün“, „Gelb“, „Rot“)
            |   darunter die Gründe als Liste, rote vor gelben, oder
            |   „Alle Werte liegen innerhalb deiner Grenzen.“
            +-- Fußzeile: „Geprüft am Mi. 9.12. um 08:45“ (Browserzeit, wie die Abrufzeit in PROJ-2)

Dialog „Grenzwerte bearbeiten“ (ThresholdDialog, shadcn dialog), enthält ThresholdForm mit den
gespeicherten Werten (AC-4). Schließen ohne Speichern ändert nichts.
```

**Grenzwert-Formular (ThresholdForm):** fünf Zeilen, je zwei Felder „Gelb“ und „Rot“, mit Einheit hinter dem Feld:

| Zeile | Beschriftung Gelb | Beschriftung Rot | Vorschlag Gelb / Rot |
| --- | --- | --- | --- |
| Höchsttemperatur | „beachtenswert ab“ … °C | „kritisch ab“ … °C | 28 / 33 |
| Tiefsttemperatur | „beachtenswert bei … °C oder kälter“ | „kritisch bei … °C oder kälter“ | 5 / 0 |
| Niederschlagswahrscheinlichkeit | „beachtenswert ab“ … % | „kritisch ab“ … % | 40 / 70 |
| Niederschlagsmenge | „beachtenswert ab“ … mm | „kritisch ab“ … mm | 2 / 10 |
| Wind (höchste Windgeschwindigkeit des Tages in 10 m Höhe, derselbe Wert wie „bis … km/h“ in PROJ-2) | „beachtenswert ab“ … km/h | „kritisch ab“ … km/h | 30 / 50 |

Button „Grenzwerte speichern“, gesperrt während des Speicherns (EC-4). Fehler erscheinen am Feld (AC-3). Die Felder sind Textfelder mit Dezimal-Tastatur (`inputmode="decimal"`), damit Komma und Minus eingegeben werden können (EC-7).

**Rückmeldungen (Toast):** „Grenzwerte gespeichert“ (AC-2). Scheitert das Speichern: „Das hat gerade nicht geklappt. Bitte versuche es erneut.“ und die Eingaben bleiben stehen. Scheitert nur das Speichern der Prüfung, wird die Bewertung trotzdem angezeigt und der Toast „Die Prüfung konnte nicht gespeichert werden.“ erscheint (siehe Fehlerarten).

## Bewertungsregel (rein, in `rating.rules.ts`)

1. **Rundung vor dem Vergleich:** Jeder Vorhersagewert wird zuerst auf die Genauigkeit der Anzeige gerundet: Temperatur, Menge und Wind auf eine Nachkommastelle, Wahrscheinlichkeit auf eine ganze Zahl (kaufmännisch, wie die Anzeige in PROJ-2). Verglichen wird dieser gerundete Wert. So stimmt die Ampel immer mit der angezeigten Zahl überein: Wird „50 km/h“ angezeigt, ist es Rot bei „kritisch ab 50“.
2. **Stufe je Regel** (AC-5, EC-1): Höchsttemperatur, Wahrscheinlichkeit, Menge, Wind: Rot, wenn Wert ≥ Rot-Grenze; sonst Gelb, wenn Wert ≥ Gelb-Grenze; sonst Grün. Tiefsttemperatur: Rot, wenn Wert ≤ Rot-Grenze; sonst Gelb, wenn Wert ≤ Gelb-Grenze; sonst Grün.
3. **Tagesampel** (AC-6): die schlechteste der fünf Stufen (Rot > Gelb > Grün).
4. **Gründe** (AC-7, EC-2): jede Regel mit Gelb oder Rot ergibt einen Grund (Regel, Stufe, gerundeter Wert, Grenze). Reihenfolge: erst alle roten, dann alle gelben, innerhalb einer Stufe in der festen Regelreihenfolge Höchsttemperatur, Tiefsttemperatur, Wahrscheinlichkeit, Menge, Wind.
5. **Texte der Gründe** (deutsches Zahlenformat, ganze Zahlen ohne „,0“):
   - „Rot: Höchsttemperatur 34 °C, kritisch ab 33 °C“
   - „Gelb: Tiefsttemperatur 4,5 °C, beachtenswert bei 5 °C oder kälter“
   - „Gelb: Niederschlagswahrscheinlichkeit 45 %, beachtenswert ab 40 %“
   - „Rot: Niederschlagsmenge 12,3 mm, kritisch ab 10 mm“
   - „Rot: Wind 52 km/h, kritisch ab 50 km/h“
6. Die Regel ist eine reine Funktion ohne Zeit, Zufall oder Datenbank: gleiche Eingaben ergeben immer dasselbe Ergebnis (AC-5).

## Prüfregeln für Grenzwerte (rein, in `thresholds.schema.ts`, Browser und Server)

- Eingabe als Text, getrimmt. Komma und Punkt sind Dezimaltrennzeichen, ein führendes Minus (auch das typografische „−“) ist erlaubt (EC-7).
- Pflicht: alle zehn Felder. Meldung bei leer: „Bitte gib einen Wert ein.“ Keine Zahl: „Bitte gib eine Zahl ein.“
- Bereiche: Temperatur −40 bis 50, Wahrscheinlichkeit 0 bis 100, Menge 0 bis 200, Wind 0 bis 200. Meldung: „Erlaubt sind Werte von −40 bis 50 °C.“ (je Einheit entsprechend).
- Nachkommastellen: Temperatur und Menge höchstens eine, Wahrscheinlichkeit und Wind keine. Meldung: „Bitte höchstens eine Nachkommastelle.“ bzw. „Bitte eine ganze Zahl.“
- Rangfolge (am Rot-Feld gemeldet): Höchsttemperatur, Wahrscheinlichkeit, Menge, Wind: Gelb < Rot, Meldung „Rot muss höher sein als Gelb.“ Tiefsttemperatur: Gelb > Rot, Meldung „Rot muss kälter sein als Gelb.“
- Ergebnis: zehn Zahlen. Dieselbe Prüfung läuft im Formular (sofortige Feldmeldungen) und in der Server Action (SEC-02).
- Die Vorschlagswerte stehen als feste Konstante in diesem Modul (AC-1).

## Code Structure

| Module / path | Responsibility and interface | Allowed dependencies / reused modules |
| --- | --- | --- |
| `src/features/rating/thresholds.schema.ts` | Rein. Prüfregeln und Meldungen für die zehn Grenzwerte (Abschnitt oben), Vorschlagswerte | Zod |
| `src/features/rating/rating.rules.ts` | Rein. Rundung, Stufe je Regel, Tagesampel, Gründe mit Reihenfolge, Texte der Gründe und Farbwörter, Zeile „Geprüft am …“ und Hinweis „Letzte Prüfung …“ (Zeit als Eingabe) | Typen und Datumsbeschriftung aus `src/features/weather/forecast.rules.ts` |
| `src/features/rating/thresholds.data.ts` (server-only) | Grenzwerte über den **Nutzer-Client** (RLS): `getThresholds(userId)`, `saveThresholds(userId, werte)` als „anlegen oder ersetzen“ in einem Schritt | `src/lib/supabase/server.ts` |
| `src/features/rating/checks.data.ts` (server-only) | Letzte Prüfung über den Nutzer-Client: `saveCheck(userId, prüfung)` als „anlegen oder ersetzen“, `getLastCheckSummary(userId)` (nur Zeitpunkt und Ortsname, für AC-9) | `src/lib/supabase/server.ts` |
| `src/features/rating/rating.server.ts` (server-only) | `getForecastWithRating(userId)`: Vorhersage über `getForecastForUser` (PROJ-2), dann Grenzwerte lesen, bewerten, Prüfung speichern. Ergebnis siehe „Behaviors & Access“ | `forecast.server.ts` (PROJ-2), Module oben |
| `src/features/rating/rating.actions.ts` (`'use server'`) | `loadForecastWithRating()` und `saveThresholdsAction(eingabe)`; jede ruft zuerst `requireUser()` | Module oben, `src/features/auth/session.ts` |
| `src/features/rating/components/DashboardWeather.tsx` (Client) | Setzt beide Karten zusammen: gibt der PROJ-2-Karte `loadForecastWithRating` als Lader, empfängt deren Ergebnisse und reicht sie an die Bewertungs-Karte; löst nach gespeicherten Grenzwerten einen neuen Abruf aus | `LocationWeatherSection` (PROJ-2), `RatingCard` |
| `src/features/rating/components/RatingCard.tsx` (Client) | Zustände der Karte (Baum oben), Toasts | Komponenten unten, `rating.rules.ts`, shadcn `card`, `button` |
| `src/features/rating/components/ThresholdForm.tsx`, `ThresholdDialog.tsx` (Client) | Formular mit react-hook-form und Zod-Resolver; Dialog zum Bearbeiten | `thresholds.schema.ts`, `rating.actions.ts`, shadcn `form`, `input`, `button`, `dialog` |
| `src/features/rating/components/RatingDays.tsx`, `RatingSkeleton.tsx` | Drei Tageszeilen mit Badge und Gründen; Skeleton | `rating.rules.ts`, shadcn `badge`, `skeleton` |
| `src/features/weather/components/LocationWeatherSection.tsx` (PROJ-2, geändert) | Drei neue optionale Eingänge, Verhalten ohne sie unverändert (siehe unten) | unverändert; importiert nichts aus `rating` |
| `src/app/(app)/dashboard/page.tsx` | Lädt zusätzlich die Grenzwerte und rendert `DashboardWeather` statt direkt `LocationWeatherSection` | `session.ts`, `location.data.ts`, `thresholds.data.ts`, `DashboardWeather` |
| `src/features/privacy/PrivacyNotice.tsx` | Ergänzt um den Inhalt aus AC-16 (Text unten) | — |

**Importrichtung:** `rating` darf `weather` importieren, nie umgekehrt. `weather` kennt die Bewertung nicht; die PROJ-2-Karte reicht das Ergebnis ihres Laders nur unverändert weiter.

### Änderungen an PROJ-2-Code (nicht am Vertrag)

`LocationWeatherSection` bekommt drei optionale Eingänge. Ohne sie verhält sie sich exakt wie bisher; die bestehenden PROJ-2-Tests bleiben gültig.

1. **Lader:** eine Server Action, die statt `loadForecast` aufgerufen wird. Sie liefert mindestens dasselbe Ergebnis wie `loadForecast` und darf Zusatzfelder tragen.
2. **Ergebnis-Meldung:** wird bei jeder Zustandsänderung der Vorhersage aufgerufen (`idle`, `loading`, `ok` mit dem vollständigen Ergebnis inkl. Zusatzfeldern, `error` mit dem vollständigen Ergebnis). Verworfene, verspätete Antworten (PROJ-2 EC-3) werden **nicht** gemeldet. Damit gilt EC-6 für die Bewertung automatisch.
3. **Neu-laden-Signal:** eine Zahl; erhöht sie sich, lädt die Karte neu wie bei „Aktualisieren“ (nur wenn ein Ort gespeichert ist).

`/qa PROJ-3` prüft PROJ-2 deshalb in der Regressions-Lane mit (Ortssuche, Speichern, Entfernen, Aktualisieren, Fehlerzustand).

## Footprint

- **Code and tests:** `src/features/rating/**` (Module und Komponenten wie oben, Tests daneben); geändert: `src/features/weather/components/LocationWeatherSection.tsx`, `src/app/(app)/dashboard/page.tsx`, `src/features/privacy/PrivacyNotice.tsx`
- **Migrations, tables and access policies:** `supabase/migrations/<ts>_proj3_rating.sql`: Tabellen `weather_thresholds` und `weather_checks`, je RLS mit vier Policies „nur eigene Zeile“, Rechte nur für `authenticated`
- **Environment-variable names:** keine neuen
- **Packages:** keine neuen (shadcn `dialog`, `badge`, `form`, `skeleton` sind installiert)
- **Route, shell and external-service attach points:** Route `/dashboard` (zweite Karte), Seite `/privacy` (Text); keine Änderung an Kopfzeile oder Layout; kein neuer externer Dienst (Open-Meteo nur über PROJ-2)

## Data Model

**Weather Thresholds (`weather_thresholds`)** — höchstens ein Satz pro Konto
- Nutzer-ID (Primärschlüssel, Verweis auf `profiles`, wird mit dem Profil gelöscht)
- Höchsttemperatur Gelb, Höchsttemperatur Rot (Zahl mit höchstens 1 Nachkommastelle, −40 bis 50, Gelb < Rot)
- Tiefsttemperatur Gelb, Tiefsttemperatur Rot (Zahl mit höchstens 1 Nachkommastelle, −40 bis 50, Gelb > Rot)
- Niederschlagswahrscheinlichkeit Gelb, Rot (ganze Zahl, 0 bis 100, Gelb < Rot)
- Niederschlagsmenge Gelb, Rot (Zahl mit höchstens 1 Nachkommastelle, 0 bis 200, Gelb < Rot)
- Wind Gelb, Rot (ganze Zahl, 0 bis 200, Gelb < Rot)
- Geändert am (Zeitstempel, vom Server gesetzt)
- Alle Bereiche und Rangfolgen stehen zusätzlich als Prüfbedingungen in der Tabelle.
- Gehört: dem Nutzer. Kept until: der Nutzer speichert neue Werte (ersetzt) oder löscht sein Konto.

**Weather Check (`weather_checks`)** — höchstens eine letzte Prüfung pro Konto
- Nutzer-ID (Primärschlüssel, Verweis auf den gespeicherten Ort `saved_locations`, wird **mit dem Ort gelöscht**, AC-14; über Ort → Profil → Konto auch mit dem Konto, AC-13)
- Geprüft am (Zeitstempel, vom Server gesetzt)
- Quelle (Text, fest „Open-Meteo“)
- Ortsname (Text, 1–200), Region (Text, 1–200, optional), Land (Text, 1–100) als Momentaufnahme; **keine Koordinaten** (AC-15)
- Tage (strukturierte Liste, genau 3 Einträge, je: Datum am Ort, die fünf gerundeten Werte, Tagesampel „green“ | „yellow“ | „red“, Gründe als Liste aus Regel, Stufe, Wert, Grenze)
- Grenzwerte (strukturierte Momentaufnahme der zehn verwendeten Werte)
- Keine E-Mail, keine IP, keine weiteren Felder (AC-15).
- Gehört: dem Nutzer. Kept until: die nächste Prüfung ersetzt sie, der Ort wird entfernt oder das Konto gelöscht.

**Zugriff (RLS, beide Tabellen):** Rechte für `anon` und `public` vollständig entzogen. Bei `weather_thresholds` darf `authenticated` lesen, anlegen, ändern und löschen, jeweils nur die Zeile mit der eigenen Nutzer-ID (vier Policies, beim Anlegen und Ändern auch für die neuen Werte), ohne Admin-Client (AC-12).
Bei `weather_checks` darf `authenticated` nur die eigene Zeile **lesen** (eine Policy). Geschrieben wird die Prüfung ausschließlich vom Server: `saveCheck` nutzt den serverseitigen Service-Role-Client mit der Nutzer-ID aus `requireUser()`. Gelöscht wird sie nur über die Löschweitergabe von Ort bzw. Konto. Geändert nach QA-Befund BUG-1 (Migration `20261209130000_proj3_checks_server_write.sql`), siehe Technical Decisions.

## Behaviors & Access

**Operationen:**
- **Vorhersage mit Bewertung laden** (`loadForecastWithRating`) — angemeldeter Nutzer, keine Eingabe. Ablauf: Vorhersage wie PROJ-2. Bei Erfolg: Grenzwerte lesen; ohne Grenzwerte Ergebnis „keine Grenzwerte“ (AC-1); mit Grenzwerten bewerten, Prüfung mit Ort aus der Vorhersage und Zeitpunkt „jetzt“ speichern und Bewertung zurückgeben (AC-8). Bei Fehler der Vorhersage: keine Bewertung, nichts speichern, stattdessen die Kurzfassung der letzten Prüfung mitgeben, falls vorhanden (AC-9). Bei „kein Ort“: weder Bewertung noch Kurzfassung (AC-10, EC-9).
  - Ergebnis: alles, was `loadForecast` liefert, plus `rating`: eines von „ok“ (drei bewertete Tage, Geprüft-am-Zeitpunkt, Hinweis, ob die Prüfung gespeichert werden konnte), „keine Grenzwerte“, „nicht verfügbar“ (mit optionaler Kurzfassung: Zeitpunkt und Ortsname der letzten Prüfung).
- **Grenzwerte speichern** (`saveThresholdsAction`) — angemeldeter Nutzer; Eingabe wird serverseitig mit `thresholds.schema.ts` geprüft. Ungültig → Code `invalid_input` mit Feldmeldungen, nichts gespeichert (AC-3). Gültig → anlegen oder ersetzen, Ergebnis mit den gespeicherten Werten (AC-2). Danach löst die Oberfläche einen neuen Abruf mit Bewertung aus (Neu-laden-Signal), sofern ein Ort gespeichert ist.
- **Grenzwerte lesen** — nur serverseitig beim Laden der Übersicht.
- **Prüfung lesen/ändern/löschen** direkt gibt es in der Oberfläche nicht; Löschen geschieht nur über Ort oder Konto.

**Abgelehnt, wenn:** nicht angemeldet (`requireUser()` leitet zur Anmeldung) oder fremde Zeile (RLS liefert nichts bzw. ändert nichts).

## Quality and Failure Behavior

| AC/EC | Conditions and measurable bound | Mechanism | Planned verification |
| --- | --- | --- | --- |
| AC-5, AC-6, EC-1, EC-2 | Gleiche Werte und Grenzen → gleiches Ergebnis; Grenze genau getroffen zählt | Reine Funktion in `rating.rules.ts`, Rundung vor Vergleich | Unit-Tests je Regel: genau auf, knapp darunter, knapp darüber, gemischte Stufen, Reihenfolge der Gründe |
| AC-3, EC-7 | Ungültige Eingabe → Feldmeldung, nichts gespeichert, auch bei direktem Aufruf der Action | Dieselbe Prüfung im Formular und in der Action; Prüfbedingungen zusätzlich in der Tabelle | Unit-Tests je Prüfregel inkl. Komma, Minus, Grenzwerte der Bereiche; Action-Test mit ungültiger Eingabe |
| AC-8 | Angezeigte und gespeicherte Bewertung sind identisch | Ein Server-Aufruf bewertet und speichert dasselbe Objekt, das er zurückgibt | Unit-Test von `getForecastWithRating` mit Fake-Vorhersage: gespeicherte = zurückgegebene Bewertung |
| AC-9, AC-11, EC-5, EC-6 | Nie eine alte Ampel als aktuell | Karte kennt nur den aktuellen Vorhersage-Zustand der PROJ-2-Karte; verspätete Antworten werden schon dort verworfen und nicht gemeldet | Komponententests: erst Erfolg, dann Fehler → keine Ampel im DOM; Laden → Skeleton |
| AC-12 | Fremde Zeilen weder lesbar noch änderbar | RLS, nur `authenticated`, nur eigene Nutzer-ID | `/qa`: zwei Konten, REST-Probe |
| AC-13, AC-14, EC-9 | Konto löschen bzw. Ort entfernen → Prüfung sofort weg | Verweis Prüfung → Ort → Profil → Konto, jeweils mit Löschweitergabe | `/qa`: Ort entfernen, dann Abfrage der Prüfung; Konto löschen |
| AC-15 | Keine Koordinaten, E-Mail oder IP in der Prüfung | Tabelle hat dafür keine Spalten; die Momentaufnahme wird aus Name, Region, Land gebaut | Unit-Test: gespeichertes Objekt enthält genau die erlaubten Felder |
| EC-3 | Zwei Tabs → ein Grenzwertsatz, eine Prüfung, zuletzt gespeichert gewinnt | Nutzer-ID ist Primärschlüssel beider Tabellen; Speichern ist „anlegen oder ersetzen“ in einem Schritt | `/qa`: zwei Speichervorgänge nacheinander |
| EC-4 | Doppelklick → einmal gespeichert | Button während des Speicherns gesperrt | Komponententest |

**Fehlerarten:**
- **Erwartete Ablehnung** (ungültige Grenzwerte): `invalid_input` mit Feldmeldungen, nicht protokolliert.
- **Verweigerung** (nicht angemeldet): `requireUser()` leitet um; RLS zusätzlich.
- **Externer Fehler** (Vorhersage nicht verfügbar): kommt unverändert aus PROJ-2; die Bewertungs-Karte zeigt AC-9, die Vorhersage-Karte ihren Fehlerzustand.
- **Datenbankfehler beim Lesen der Grenzwerte im Abruf:** Bewertung „nicht verfügbar“ ohne Kurzfassung, Logzeile mit Code. Keine Bewertung mit Vorschlagswerten (EC-8).
- **Datenbankfehler beim Speichern der Prüfung** (auch wenn der Ort inzwischen entfernt wurde und der Verweis fehlt): Bewertung wird trotzdem angezeigt, Toast „Die Prüfung konnte nicht gespeichert werden.“, Logzeile mit Code. Die alte Prüfung bleibt dann unverändert (kein halbes Speichern).
- **Datenbankfehler beim Speichern der Grenzwerte:** `storage_failed`, Toast, Eingaben bleiben stehen.
- **Unerwarteter Fehler:** `src/app/error.tsx` wie bisher.

## Datenschutzhinweis (AC-16)

Neuer Absatz in `PrivacyNotice.tsx` unter dem Ort-Absatz, sinngemäß: „Persönliche Wetterbewertung: Wir speichern zu deinem Konto deine zehn Grenzwerte und deine letzte Wetterprüfung (Zeitpunkt, Ortsname, Region und Land, die bewerteten Vorhersagewerte, die verwendeten Grenzwerte und das Ergebnis, keine Koordinaten). Zweck ist die persönliche Bewertung der Vorhersage. Jede neue Prüfung ersetzt die vorige. Die Prüfung wird gelöscht, wenn du deinen Ort entfernst, Grenzwerte und Prüfung werden gelöscht, wenn du dein Konto löschst. Rechtsgrundlage: Art. 6 Abs. 1 lit. b DSGVO.“

## Technical Decisions

| Decision | Rationale | Alternative considered | Trade-off | Date |
| --- | --- | --- | --- | --- |
| Bewertung auf dem Server, im selben Aufruf wie der Vorhersageabruf; neue Action `loadForecastWithRating` ersetzt auf der Übersicht `loadForecast` | Angezeigte Vorhersage, Ampel und gespeicherte Prüfung beruhen auf genau einer Antwort. Der Browser kann keine Werte unterschieben (SEC-02). | (a) Bewertung im Browser und Werte zum Speichern hochschicken; (b) eigene Action, die die Vorhersage ein zweites Mal abruft | Kleine Änderung an der PROJ-2-Karte (optionale Eingänge) und eine Regressionsprüfung von PROJ-2 | 2026-12-09 |
| Nach dem Speichern von Grenzwerten wird die Vorhersage neu abgerufen und bewertet | Der Server bewertet nie Werte aus dem Browser; ein Abruf kostet bei 1–5 Testkonten nichts | Letzte Vorhersage auf dem Server zwischenspeichern | Ein zusätzlicher Open-Meteo-Abruf pro Speichern | 2026-12-09 |
| Prüfung hängt am gespeicherten Ort (Verweis mit Löschweitergabe), nicht direkt am Profil | Erfüllt AC-14 ohne Code in „Ort entfernen“ und ohne Änderung am PROJ-2-Vertrag; eine Prüfung zu einem gelöschten Ort kann gar nicht erst gespeichert werden | Prüfung am Profil und Löschen in der Action „Ort entfernen“ | Eine Prüfung existiert nur mit Ort; das passt, denn ohne Ort gibt es keine Bewertung | 2026-12-09 |
| Vergleich mit den auf Anzeigegenauigkeit gerundeten Werten | Ampel und angezeigte Zahl widersprechen sich nie („50 km/h“ ist Rot bei „ab 50“) | Vergleich mit ungerundeten Rohwerten | Ein Rohwert von 49,96 km/h zählt als 50 km/h | 2026-12-09 |
| Tage und Grenzwerte der Prüfung als strukturierte Felder (eine Spalte je Liste) statt 30 Einzelspalten | Die Prüfung ist eine Momentaufnahme, die nur gelesen und als Ganzes ersetzt wird; Abfragen über einzelne Werte gibt es nicht | Eigene Spalten je Tag und Wert, oder eine Tabelle pro Tag | Die Datenbank prüft den Inhalt der Listen nur grob (genau 3 Tage); die genaue Prüfung macht der Server vor dem Speichern | 2026-12-09 |
| Grenzwerte als zehn eigene Zahlenspalten mit Prüfbedingungen | Bereiche und Rangfolge werden zusätzlich von der Datenbank erzwungen (zweite Verteidigungslinie) | Eine strukturierte Spalte | Eine Änderung der Regeln braucht eine Migration | 2026-12-09 |
| Eigener Ordner `src/features/rating`, nutzt `weather` nur über `getForecastForUser` und dessen Typen | Klare Zuständigkeit je Feature, wie in PROJ-2 angekündigt | Bewertung in `src/features/weather` | Die Zusammensetzung beider Karten (`DashboardWeather`) liegt bei PROJ-3 | 2026-12-09 |
| Keine neuen Pakete | shadcn `dialog`, `badge`, `form`, `skeleton`, react-hook-form und Zod sind vorhanden | — | — | 2026-12-09 |
| `weather_checks` schreibt nur der Server (Service-Role-Client in `saveCheck`); `authenticated` darf nur lesen (QA BUG-1, vom Nutzer freigegeben, SEC-08) | Vorher konnte ein Nutzer seine eigene Prüfung über die REST-Schnittstelle mit erfundenen Tagen, Grenzwerten, Zusatzfeldern (z. B. Koordinaten, gegen AC-15) und beliebigem Zeitpunkt überschreiben. Erst so gilt die Zusage „die gespeicherte Prüfung entspricht der angezeigten“ | Rechte behalten und nur Struktur und Größe der JSON-Spalten per Prüfbedingung begrenzen | Ein Schreibpfad umgeht RLS; die Nutzer-ID darf nur aus `requireUser()` kommen (einziger Aufrufer `rating.server.ts`). Die Server-Umgebung braucht den Service-Role-Key, den PROJ-1 schon nutzt | 2026-12-09 |
