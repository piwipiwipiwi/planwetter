# QA-Testergebnisse — PROJ-3 Persönliche Wetterbewertung

**Getestet:** 2026-12-09 (Lauf 1, vollständig) · 2026-12-09 (Lauf 2, Nachprüfung BUG-1)
**App-URL:** http://localhost:3000 (`next dev` über `.claude/launch.json` → `planwetter-dev`, `probe.kind: http`)
**Tester:** QA Engineer (KI).
- Drei unabhängige `qa-engineer`-Läufe ohne Build-Kontext: Akzeptanz, Sicherheit und Regression.
- Zusammengeführt vom Owner, der zusätzlich im Browser geprüft hat (Chrome, Sitzung vom Nutzer selbst angemeldet).

**Umfang:** `full`. Das ist der erste `/qa` dieses Features. Stand: Commit `a1fcf02` auf `feat/PROJ-3-weather-rating`.

> Legende:
> - `[x]` in diesem Lauf geprüft, mit Beleg
> - `[ ] BUG` als fehlerhaft belegt
> - `[!] NOT VERIFIED` in diesem Lauf nicht prüfbar, mit Grund

**Grundlagen dieses Laufs**
- **Suite-Lauf vor der Aufteilung:** `npm test` lief mit 34 Dateien, 391 Tests bestanden und 0 fehlgeschlagen. Protokoll: `/private/tmp/claude-501/s/809368511331/scratchpad/qa-suite.log`.
- **Prüfdefinitionen nicht abgeschwächt:** `grep -rlE '\b(it|test|describe)\.(skip|only|todo)' src` ergibt 0 Treffer. Bestehende Tests wurden nicht geändert, nur ergänzt.
- **Statische Prüfungen (Regression-Lane):** `npm run lint`, `typecheck`, `check:structure` und `npm run build` beenden sich alle mit 0. Die Logs liegen im Scratchpad unter `lane3/`.
- **Proben der Lanes:** liefen nur aus Probe-Dateien im Scratchpad mit eigener Vitest-Config. Im Repo wurde dabei nichts geändert.
  - Regeln und Schema: `lane1/rules.probe.test.ts`, mit einem Scan über 24.000 Werte
  - Kartenzustände unter jsdom: `lane1/card.ui.test.ts`
  - PROJ-2 auf der Übersicht: `lane3/probe/proj2-on-dashboard.test.tsx`, 11/11
- **Migration:** Der Nutzer hat U1 (`supabase db push --linked`) selbst ausgeführt und in `tasks.md` abgehakt. Die Laufzeitprüfungen unten laufen gegen diese Tabellen. Speichern, Lesen und Ort entfernen funktionieren.
- **Grenze dieses Laufs:** Die Lanes hatten keine Sitzung. Alles hinter `/dashboard` haben sie über Code, Komponententests und Proben geprüft. Die Laufzeitprüfung mit Sitzung hat der Owner in Chrome nachgeholt; das Konto hatte der Nutzer dort selbst angemeldet (Konto A). Ein Testkonto anzulegen war nicht erlaubt, deshalb gab es kein zweites Konto.

## Lauf 2 — Nachprüfung nach dem Fix für BUG-1 (2026-12-09)

**Art:** Nachprüfung. Den Umfang bestimmt der Diff `git diff --stat f2a771e..HEAD` (f2a771e = Commit von Lauf 1, HEAD = `dccb242`). Geänderte Produktionsdateien:
- `src/features/rating/checks.data.ts`: Die Prüfung wird über den serverseitigen Service-Role-Client geschrieben. Gelesen wird weiter über den Nutzer-Client.
- `supabase/migrations/20261209130000_proj3_checks_server_write.sql`: Neue Datei. Sie entzieht `authenticated` INSERT, UPDATE und DELETE auf `weather_checks`, löscht die drei Schreib-Policies und gibt `service_role` SELECT, INSERT und UPDATE.
- Außerdem geändert: Tests (`checks.data.test.ts`, `migrations.test.ts`) und Doku (`design.md`, `docs/data-model.md`, INDEX).

Der Diff berührt eine Migration, deshalb liefen drei `qa-engineer`-Lanes in voller Breite: Akzeptanz, Sicherheit und Regression. Der Owner hat die Ergebnisse zusammengeführt und die Prüfungen gegen die gehostete Datenbank und im Browser selbst gemacht.

**Suite (einmal vor der Aufteilung):** `npm test` ergibt 35 Dateien, 405 bestanden, 0 fehlgeschlagen. Log: `/private/tmp/claude-501/s/809368511331/scratchpad/bug1/qa-suite-rerun.log`. Zusätzlich lief `npm run check` beim Build-Abschluss grün: Lint, Typecheck, Struktur, Tests und Build.

**Ergebnisse in diesem Lauf**
- [x] **Sweep von BUG-1 erneut ausgeführt.** `grep -nE "^grant [a-z, ]*(insert|update)[a-z, ]* on table public\.[a-z_]+ to authenticated" supabase/migrations/*.sql` liefert dieselben 3 Treffer:
  - `saved_locations` und `weather_thresholds` speichern Nutzereingaben und sind die benannten Ausnahmen.
  - Den Treffer zu `weather_checks` (`20261209120000_proj3_rating.sql:56`) nimmt die spätere Migration `20261209130000_…:9` zurück.
  - Der grep sieht keine Reihenfolge. Die Reihenfolge prüft `src/lib/supabase/migrations.test.ts` („weather_checks … read but not write“, 10/10 grün): Er wertet Grants und Revokes in Migrationsreihenfolge aus.
  - Eine andere Tabelle, die der Server berechnet und die für den Client beschreibbar ist, gibt es nicht (Sicherheits-Lane: alle 6 Tabellen geprüft).
- [x] **Gehostete Datenbank, nach `supabase db push` durch den Nutzer** (read-only, `npx supabase db query --remote --read-only`):
  - `supabase_migrations.schema_migrations` enthält `20261209130000`.
  - `has_table_privilege(…, 'public.weather_checks', …)`:
    - `authenticated`: SELECT=true, INSERT/UPDATE/DELETE=false
    - `anon`: alles false
    - `service_role`: SELECT/INSERT/UPDATE=true, DELETE=false
  - `pg_policies` auf `weather_checks` enthält nur `weather_checks_select_own` (SELECT, `{authenticated}`).
  - Damit kann ein angemeldeter Nutzer seine Prüfung per REST nicht mehr schreiben, lesen darf er sie weiter.
- [x] **AC-8 zur Laufzeit** (Chrome, Konto A, vom Nutzer angemeldet): Beim Neuladen der Übersicht erscheint „Geprüft am Mi. 9.12. um 13:30“. In der Datenbank springt `max(checked_at)` von `09:47:11` auf `12:30:14` UTC. Der Server schreibt also über den neuen Pfad.
- [x] **AC-14 zur Laufzeit**, obwohl `authenticated` kein DELETE mehr hat:
  - „Ort entfernen“ → bestätigen. Danach ergeben `weather_checks` und `saved_locations` in der Datenbank je 0 Zeilen. Die Löschweitergabe läuft als Eigentümer der Tabelle.
  - Die Regressions-Lane hat das mit einer PGlite-Probe auf den echten Migrationen bestätigt: Ein direkter DELETE als `authenticated` scheitert, die Löschweitergabe gelingt (`requal3/cascade-probe.log`).
- [x] **AC-15:**
  - Nach dem Wiederherstellen des Orts (Neukirchen, Kreis Ostholstein, 54,22° N) wurde die neue Prüfung um `12:30:51` gespeichert.
  - `to_jsonb(row) ? 'latitude'` ist false.
  - Feldauswahl in `checks.data.ts:39-53`, Tests „upserts exactly the snapshot fields“ und „never stores coordinates or extra fields“.
- [x] **Nutzer-ID nur aus `requireUser()`** (Lanes 1 und 2):
  - Einziger Aufrufer von `saveCheck` ist `rating.server.ts:38`.
  - Einziger Aufrufer von `getForecastWithRating` ist `rating.actions.ts:17`, nach `requireUser()` (`:16`).
  - Die Action nimmt keine Argumente. `checks.data.ts` und `rating.server.ts` sind `server-only` und nicht `'use server'`.
  - Test: `rating.actions.test.ts` (7/7, eingeschmuggelte `user_id` wird ignoriert).
- [x] **Service-Role-Schlüssel nicht im Client** (SEC-01):
  - `server-only` in `admin.ts:4` und `checks.data.ts:6`.
  - Grep auf `service_role|sb_secret_|SUPABASE_SERVICE_ROLE_KEY` in `.next/static` (31 Dateien) und `.next/dev/static` (138 Dateien) ergibt 0 Treffer.
  - Die über HTTP ausgelieferten Chunks ergeben ebenfalls 0 Treffer.
- [x] **Ohne Sitzung (SEC-03):**
  - `/dashboard` und `/` antworten mit 307 nach `/login`.
  - Die Rating-Actions per `Next-Action` auf `/dashboard` antworten mit 307. Auf öffentlichen Routen antworten sie mit 200 `{}`, ohne Daten.
- [x] **AC-9, EC-3, EC-5, EC-9** (Code und Tests, durch den Diff berührt):
  - Bei einem Fehler wird nichts gespeichert (`rating.server.test.ts`).
  - Upsert auf den Primärschlüssel `user_id` (EC-3).
  - Ohne Ort wird nichts gespeichert und nichts gelesen.
- [x] **Regression PROJ-1 und PROJ-2** (Regressions-Lane):
  - Keine ausgelieferte Migration geändert: `git diff --name-status f2a771e..HEAD -- supabase/migrations` zeigt nur `A …130000…`.
  - PGlite-Probe: Kontolöschung leert `profiles`, `saved_locations` und `weather_checks`. Ort speichern, ersetzen und entfernen klappt als `authenticated`. Den Ort eines anderen Nutzers kann man nicht löschen.
  - `/login`, `/signup` und `/privacy` antworten mit 200.
  - `location.data.ts` nutzt weiter nur den Nutzer-Client.
- [x] **Prüfdefinitionen (SEC-08):**
  - Kein `skip`, `only` oder `todo`.
  - Keine Änderungen an Config oder Scripts.
  - In `checks.data.test.ts` ist der Mock, der beim Admin-Client warf, durch Zusicherungen in beide Richtungen ersetzt: Schreiben nur über Admin, Lesen nie über Admin. Die Begründung steht in `design.md` (Technical Decisions, freigegeben vom Nutzer).
  - Die werfenden Mocks in `thresholds.data.test.ts` und `location.data.test.ts` bestehen weiter.
  - Gegenprobe: Ohne die neue Migration würden die neuen Tests rot (Lane 3, `requal3/probe/redproof.mjs`, und der Rot-Nachweis beim Build).

**Nicht in diesem Lauf**
- [!] NOT VERIFIED: Ob ein zweites Konto über REST zugreifen kann. Es gibt kein zweites Konto, und ein Testkonto anzulegen ist nicht erlaubt. Ersatzbeleg sind die Rechte und Policies in der gehosteten Datenbank (oben).
- [!] NOT VERIFIED: Kontolöschung zur Laufzeit (AC-13). Ersatzbeleg ist die PGlite-Probe.
- [!] NOT VERIFIED: Rate Limiting auf `loadForecastWithRating`. Es ist nicht implementiert und für das MVP optional, wie in Lauf 1.
- Übernommen, nicht erneut ausgeführt: alle übrigen AC und EC (AC-1 bis AC-7, AC-10, AC-11, AC-16, EC-1, EC-2, EC-4, EC-7, EC-8), BUG-2 bis BUG-7 sowie die Proben und Browserprüfungen aus Lauf 1. Sie gelten unverändert seit 2026-12-09. Der Diff berührt weder ihre Dateien (Formular, Regeln, Karten, Datenschutztext) noch die Grenzwerte.

**Hinweise aus diesem Lauf (keine neuen Bugs)**
- Der Kommentar „grant the server role exactly what the upsert needs“ in der neuen Migration klingt nach einer Einschränkung, gibt aber nur Rechte dazu. Auf dem gehosteten Projekt hat `service_role` kein DELETE (siehe oben), ein Problem ist das nicht.
- Dass `saveCheck(userId)` die Nutzer-ID nur aus `requireUser()` bekommt, sichern heute die einzige Aufrufkette und ein Kommentar ab, nicht der Typ. Wer einen neuen Aufrufer des Service-Role-Schreibpfads einbaut, muss das erneut prüfen. Sweep: `grep -rnE "saveCheck\(|createAdminClient\(\)" src | grep -v "\.test\."`.
- Eine veraltete Server-Anfrage kann die letzte Prüfung überschreiben, wenn sie später endet als die neuere (Last Writer Wins). Das ist dasselbe Verhalten wie im Punkt „Letzte Prüfung über zwei Tabs“ unter „Auch bemerkt“ aus Lauf 1. Es bestand schon vor dem Diff und ist hier kein neuer Befund.

## Lauf 1 — vollständige Prüfung

### Status der Akzeptanzkriterien

#### AC-1: Ohne Grenzwerte Satz und vorausgefülltes Formular, keine Ampel
- [x] Vorschlagswerte 28/33, 5/0, 40/70, 2/10 und 30/50 in `thresholds.schema.ts:23-34`. Satz und Formular ohne Ampel in `RatingCard.tsx:62-68`. Test `RatingCard.test.tsx:53` ist grün.
- [x] Im Browser (Chrome, Owner): Karte mit Satz und Formular, vorausgefüllt mit 28/33/5/0/40/70/2/10/30/50, keine Ampel.
  - Felder: `type="text"`, `inputmode="decimal"`, Formular mit `method="post"`.
  - Seite: 1 `header`, 1 `h1`, 0 `nav`.

#### AC-2: Speichern zeigt Bestätigung und bewertet sofort
- [x] Upsert über `user_id` in `thresholds.data.ts:76`, Toast in `ThresholdForm.tsx:63`. Danach wird neu geladen: `DashboardWeather.tsx:24-28` → `LocationWeatherSection.tsx:132-137`. Tests `RatingCard.test.tsx:121,143` und `ThresholdForm.test.tsx:39` sind grün.
- [x] Im Browser: Speichern mit Niederschlagsmenge Gelb 2,5 zeigt sofort drei Tageszeilen (Heute Rot, Morgen Rot, Übermorgen Gelb) und „Geprüft am Mi. 9.12. um 10:42“. Nach Neuladen kommt dieselbe Bewertung aus den gespeicherten Grenzwerten.

#### AC-3: Ungültige Eingaben werden am Feld gemeldet und nicht gespeichert
- [x] Der Server prüft mit demselben Schema erneut (`rating.actions.ts:23-31`). Die Datenbank prüft zusätzlich mit CHECK-Constraints (Migration `20261209120000_proj3_rating.sql:9-25`).
- [x] Probe der Akzeptanz-Lane deckt jede Regel ab:
  - leer: „Bitte gib einen Wert ein.“
  - keine Zahl („abc“, „1e1“, „+5“, „2,5,5“): „Bitte gib eine Zahl ein.“
  - Bereichsgrenzen: 50/50,1 °C, −40/−40,1 °C, 100/101 %, 200/201 km/h, 200/200,1 mm
  - Nachkommastellen: „40,5“ % und „30,0“ km/h ergeben „Bitte eine ganze Zahl.“
  - Reihenfolge Gelb/Rot bei allen fünf Regeln, gemeldet am Rot-Feld
- [x] Im Browser:
  - „abc“ → „Bitte gib eine Zahl ein.“
  - „70,5“ % → „Bitte eine ganze Zahl.“
  - leer → „Bitte gib einen Wert ein.“
  - 201 km/h → „Erlaubt sind Werte von 0 bis 200 km/h.“
  - Es wurde nichts gespeichert: kein Toast, Karte unverändert.
- [ ] BUG-7 (Low): Der Reihenfolgefehler (z. B. Gelb 28 / Rot 28) erscheint erst, wenn alle anderen Felder einzeln gültig sind. Siehe unten.

#### AC-4: „Grenzwerte bearbeiten“ öffnet den Dialog mit den gespeicherten Werten
- [x] Der Dialog baut das Formular bei jedem Öffnen neu auf (`ThresholdDialog.tsx:23-31`). Den Button gibt es nur, wenn Grenzwerte gespeichert sind (`RatingCard.tsx:89-94`). Tests `ThresholdForm.test.tsx:105,121` und `RatingCard.test.tsx:113` sind grün.
- [x] Im Browser:
  - Der Dialog zeigt die gespeicherten Werte, darunter „2,5“.
  - Wind auf 28 ändern und mit Escape schließen ändert nichts. Beim erneuten Öffnen steht wieder 30.
  - Speichern im Dialog zeigt „Grenzwerte gespeichert“ und den neuen Grund „Gelb: Wind 28,3 km/h, beachtenswert ab 28 km/h“.
- [ ] BUG-4 (Low): Im Dialog überlappt bei etwa 1440 px Fensterbreite in der Zeile Tiefsttemperatur der Text „°C oder kälter“ das Label „kritisch bei“. Screenshot: [qa-dialog-overlap.png](qa-dialog-overlap.png).
- [ ] BUG-2 (Low): Mit zwei offenen Tabs öffnet der Dialog im älteren Tab die veralteten Werte. Siehe EC-3.

#### AC-5: Grenzen inklusive, gerundete Werte, deterministisch
- [x] `rating.rules.ts:47-53` vergleicht mit `>=` bzw. `<=`, Rot vor Gelb. Gerundet wird vor dem Vergleich (`:21-36`).
- [x] Proben:
  - Wind: 50 Rot, 49,9 Gelb, 49,95 Rot (gerundet 50), 49,94 Gelb
  - Höchsttemperatur: 33 Rot, 32,9 Gelb
  - Tiefsttemperatur: 5 Gelb, 5,1 Grün, 0 Rot
  - Zwei Aufrufe liefern identisches JSON.
- [x] QA-Tests `rating.qa.test.ts`: negative Tiefsttemperatur-Grenzen auf, über und unter der Grenze, mit Rundung (−9,96 → Rot, −9,94 → Gelb), und Dezimalgrenzen 2,5/7,5 mm.

#### AC-6: Tagesampel als schlechteste Stufe, mit Farbe, Symbol und Wort
- [x] `rating.rules.ts:59-60`, Badge in `RatingDays.tsx:15-25`, Test `RatingDays.test.tsx:26` grün.
- [x] Im Browser: „Heute, Mi. 9.12. — Rot“, „Morgen, Do. 10.12. — Rot“, „Übermorgen, Fr. 11.12. — Gelb“ mit Badge.

#### AC-7: Gründe mit Wert und Grenze, Rot vor Gelb, Satz bei Grün
- [x] Texte aus der Probe der Lane: „Rot: Wind 52 km/h, kritisch ab 50 km/h“, „Gelb: Tiefsttemperatur 4 °C, beachtenswert bei 5 °C oder kälter“. Der Satz für Grün steht in `RatingDays.tsx:47-48`.
- [x] Im Browser: „Rot: Tiefsttemperatur -0,6 °C, kritisch bei 0 °C oder kälter“, „Rot: Niederschlagswahrscheinlichkeit 100 %, kritisch ab 70 %“, „Gelb: Niederschlagsmenge 9,3 mm, beachtenswert ab 2 mm“. Die roten Gründe stehen vor den gelben.
- [!] NOT VERIFIED zur Laufzeit: der Satz für einen grünen Tag. Die aktuelle Vorhersage hatte keinen grünen Tag. Belegt im Code und durch `RatingDays.test.tsx`.

#### AC-8: Jede erfolgreiche Bewertung wird gespeichert, „Geprüft am“ sichtbar
- [x] Bewerten, Speichern und Anzeigen geschehen in einem Server-Aufruf (`rating.server.ts:35-39`). Die Prüfung wird per Upsert gespeichert (`checks.data.ts:51`). Tests `rating.server.test.ts:45` und `RatingCard.test.tsx:133` sind grün.
- [x] QA-Test `rating.qa.test.ts`: „Geprüft am Do. 10.12. um 00:05“ für `2026-12-09T23:05Z` in Europe/Berlin, also über Mitternacht korrekt.
- [x] Im Browser: nach Speichern, „Aktualisieren“ und Ortswechsel jeweils neues „Geprüft am … um 10:42 / 10:44 / 10:45 / 10:47“. Nach einem Wechsel auf einen anderen Ort „Neukirchen“ (54,32° N) wird sofort neu bewertet.

#### AC-9: Vorhersage nicht verfügbar → keine Ampel, nichts gespeichert, farbloser Hinweis
- [x] Im Code: Bei einem Fehler der Vorhersage wird nichts bewertet oder gespeichert, nur die Kurzfassung gelesen (`rating.server.ts:22-28`). Der Hinweis hat keine Farbe (`RatingCard.tsx:72-77`). Tests `RatingCard.test.tsx:87,96` sind grün.
- [x] Probe und QA-Test: „Keine aktuelle Bewertung möglich. Letzte Prüfung: Mi. 9.12. um 08:45 für Neukirchen“; am 31.12. um 23:59 korrekt „für Bad Tölz“ (`rating.qa.test.ts`).
- [!] NOT VERIFIED zur Laufzeit: Einen Ausfall von Open-Meteo im laufenden System zu erzeugen hätte einen Eingriff in Server oder Netz gebraucht.
- Hinweis (kein Bug): Wirft die Server Action selbst (Server weg), fehlt der Hinweis auf die letzte Prüfung (`LocationWeatherSection.tsx:109`). Das ist vertretbar, weil die Kurzfassung ohne Server nicht lesbar ist.

#### AC-10: Ohne Ort Satz und keine Ampel, Grenzwerte trotzdem bearbeitbar
- [x] Mit Grenzwerten und ohne Ort: `RatingCard.tsx:70`, Test `RatingCard.test.tsx:62`.
- [x] Im Browser: Nach „Ort entfernen“ (mit Bestätigung) zeigt die Karte „Speichere zuerst einen Ort, dann bewertet PlanWetter die Vorhersage.“, keine Ampel. „Grenzwerte bearbeiten“ bleibt. Nach Neuladen ist alles gleich.
- [ ] BUG-3 (Low): Ohne Ort **und** ohne Grenzwerte, also bei jedem neuen Konto, erscheint der Satz aus AC-10 nie, nur der Satz aus AC-1 mit dem Formular. Siehe unten.

#### AC-11: Ladezustand ohne alte Ampel
- [x] Code: `DashboardWeather.tsx:18-21`, `RatingCard.tsx:71`, `LocationWeatherSection.tsx:113-116`. Tests `RatingCard.test.tsx:69` und `RatingDays.test.tsx:62` sind grün.
- [x] Im Browser: Direkt nach „Aktualisieren“ gibt es 3 Elemente `rating-skeleton-day` und kein Badge, danach die neue Bewertung „Geprüft am … 10:44“.

#### AC-12: Kein Zugriff auf fremde Grenzwerte oder Prüfungen
- [x] Garantie im Code:
  - RLS ist auf beiden Tabellen aktiv. `public` und `anon` sind alle Rechte entzogen (Migration `:50-56`).
  - Je Tabelle vier Policies, die nur die eigene Zeile freigeben, mit `using` und `with check` (`:58-90`).
  - Zugriff nur über den Nutzer-Client (`src/lib/supabase/server.ts:10-12`). `grep -rn createAdminClient src/features/rating` ergibt 0 Treffer.
  - Die Nutzer-ID kommt nur aus `requireUser()` (`rating.actions.ts:16,22`).
- [x] Ohne Anmeldung: `/dashboard` und beide Server Actions ohne Sitzung ergeben 307 → `/login` (Security-Lane, `curl -i`).
- [!] NOT VERIFIED zur Laufzeit: B liest oder ändert die Daten von A. Dafür wären ein zweites angemeldetes Konto und eine REST-Probe nötig. Konten anzulegen und den Admin-Client zu nutzen ist nicht erlaubt.

#### AC-13: Kontolöschung entfernt Grenzwerte und Prüfung
- [x] Kaskadenkette im Code bestätigt:
  - `account.data.ts:9` löscht hart (`deleteUser(userId, false)`).
  - Die Kette lautet `auth.users` → `profiles` → `saved_locations` → `weather_checks`.
  - `weather_thresholds` hängt direkt an `profiles`.
  - Alle Verknüpfungen mit `on delete cascade`: PROJ-1-Migration `:6`, PROJ-2 `:7`, PROJ-3 `:8` und `:33`.
- [!] NOT VERIFIED zur Laufzeit: Das einzige Konto ist das des Nutzers; eine Löschung war nicht vorgesehen.

#### AC-14: „Ort entfernen“ löscht die Prüfung, Grenzwerte bleiben
- [x] Garantie: `location.data.ts:59-67` löscht hart. Die Prüfung hängt mit `on delete cascade` am Ort (Migration `:33`), die Grenzwerte hängen am Profil (`:8`).
- [x] Im Browser: Nach „Ort entfernen“ und Neuladen gibt es keinen Hinweis auf eine letzte Prüfung (EC-9), die Grenzwerte sind noch da. Nach dem erneuten Speichern des Orts wird mit denselben Grenzwerten bewertet.
- [!] NOT VERIFIED: Die Zeile in der Datenbank direkt nachsehen. Ein Datenbankzugriff am Nutzer-Client vorbei war nicht erlaubt.

#### AC-15: Gespeicherte Prüfung ohne Koordinaten, E-Mail oder IP
- [x] Die Zeile wird Feld für Feld aufgebaut (`checks.data.ts:32-46`). Die Tabelle hat keine Spalten für Koordinaten, E-Mail oder IP (Migration `:31-43`). Test `checks.data.test.ts:73` ist grün: Koordinaten in der Eingabe werden verworfen.
- [ ] BUG-1 (Medium, Deferred): Über die REST-Schnittstelle kann ein angemeldeter Nutzer seine eigene Prüfung direkt schreiben, mit beliebigem Inhalt in den JSON-Spalten. Siehe unten.
- [!] NOT VERIFIED: Inhalt der echten Zeile in der Datenbank.

#### AC-16: Datenschutzhinweise
- [x] `curl -s http://localhost:3000/privacy` (200) enthält den Abschnitt „Persönliche Wetterbewertung“: zehn Grenzwerte, letzte Prüfung ohne Koordinaten, Zweck, Ersetzung, Löschung mit „Ort entfernen“ und mit dem Konto. Außerdem die Speicherdauer und den Abschnitt zur Kontolöschung (`PrivacyNotice.tsx:52-55,93,115`).
- [x] QA-Test `PrivacyNotice.test.tsx` → „PrivacyNotice (PROJ-3 AC-16)“ mit 2 Tests.

### Status der Randfälle

- [x] **EC-1 (genau auf der Grenze):** Proben der Lane und QA-Tests: Wind genau 50 ergibt Rot, 49,9 nicht. Tiefsttemperatur genau 5 ergibt Gelb, 5,1 Grün. 0 % bei Gelb ab 0 % ergibt Gelb (`rating.qa.test.ts`).
- [x] **EC-2 (mehrere Regeln, gemischte Stufen):** Probe mit Tiefsttemperatur 4, Höchsttemperatur 34, Wind 30 ergibt Tagesampel Rot und drei Gründe, der rote zuerst (`rating.rules.ts:58-60`). Im Browser: „Heute“ mit zwei roten und einem gelben Grund in dieser Reihenfolge.
- **EC-3 (zwei Tabs):**
  - [x] Garantie: Die Nutzer-ID ist Primärschlüssel beider Tabellen (Migration `:8`, `:33`). Gespeichert wird per Upsert in einem Schritt (`thresholds.data.ts:76`, `checks.data.ts:51`). Der Server liest die Grenzwerte bei jedem Abruf neu (`rating.server.ts:30`). Es gibt also nie zwei Sätze und nie zwei Prüfungen.
  - [x] Im Browser (zwei Tabs, Owner):
    - In Tab A werden Wind Gelb 30 und Menge Gelb 2 gespeichert.
    - In Tab B nennen die Gründe nach „Aktualisieren“ die neuen Grenzen („beachtenswert ab 2 mm“, kein Wind-Grund mehr).
  - [ ] BUG-2 (Low): Der veraltete Zustand im anderen Tab:
    - Tab B öffnet „Grenzwerte bearbeiten“ danach noch mit den alten Werten `2,5` und `28`, im Browser belegt.
    - Hatte Tab B anfangs noch gar keine Grenzwerte, zeigt er nach „Aktualisieren“ weiter Satz und Formular statt der Bewertung (Probe B der Lane).
    - Siehe unten.
- [x] **EC-4 (Doppelklick):** Die Ref-Sperre `busy` liegt in `ThresholdForm.tsx:57-59`, Test `ThresholdForm.test.tsx:88` ist grün. Im Browser: Doppelklick auf „Grenzwerte speichern“ sperrt den Button mit Spinner. Es gibt genau 2 `POST /dashboard` (einmal Speichern, einmal Neuladen) und einen Toast.
- [x] **EC-5 (Fehlerzustand, Grenzwerte speichern):** Grenzwerte werden unabhängig gespeichert (`rating.actions.ts:32`). Ohne Vorhersage wird nichts gespeichert (`rating.server.ts:22-28`). Test `RatingCard.test.tsx:143` ist grün. [!] Zur Laufzeit NOT VERIFIED, aus demselben Grund wie bei AC-9.
- [x] **EC-6 (Ortswechsel, verspätete Antwort):** `refresh()` meldet sofort loading (`LocationWeatherSection.tsx:114,154`). Verspätete Antworten werden verworfen (`:85`, Test `LocationWeatherSection.test.tsx:231`). Der Server speichert mit dem Ort, den er selbst gelesen hat (`rating.server.ts:37`). Im Browser: Beim Ortswechsel erscheint sofort das Skeleton, danach die Bewertung für den neuen Ort. [!] Die verspätete Antwort selbst ist zur Laufzeit nicht provozierbar.
- [x] **EC-7 (deutsche Zahlen):** Probe und QA-Tests:
  - Eingaben: „2,5“ ergibt 2,5. „−3,5“ (typografisches Minus) und „-3.5“ ergeben −3,5. „ −3,5 “ und „-10“ werden angenommen.
  - Abgelehnt werden '1e1', '0x10', 'Infinity', '5.', ',5', '+5' und '1 000'.
  - Im Browser stehen Werte und Grenzen im deutschen Format („9,3 mm“, „-0,6 °C“, „2,5“ im Formular).
  - [!] Die Eingabe eines Minus auf iOS ist NOT VERIFIED (siehe „In diesem Lauf nicht geprüft“).
- [x] **EC-8 (Vorschlagswerte nie bewertet):** `rating.server.ts:33` bewertet ohne gespeicherte Grenzwerte nicht. Die Vorschlagswerte gehen nur ins Formular. Test `rating.server.test.ts:73` ist grün.
- [x] **EC-9 (Ort in anderem Tab entfernt):** `no_location` ergibt keine Kurzfassung (`rating.server.ts:24`). Test `RatingCard.test.tsx:157` ist grün. Im Browser: Nach „Ort entfernen“ und Neuladen erscheint der Satz aus AC-10 ohne Hinweis auf eine letzte Prüfung. Ohne Grenzwerte gilt der Vorrang aus BUG-3.

### Ergebnisse der Sicherheitsprüfung

Angewandte Kontrollen: SEC-01, -02, -03, -05, -06 und -08. SEC-04 entfällt, weil PROJ-3 keine Zugangsdaten prüft. SEC-07 entfällt, weil kein Modell beteiligt ist.

- [x] **Authentifizierung:** `/dashboard` ohne Sitzung und mit gefälschtem Cookie, dazu beide Server Actions ohne Sitzung: jeweils 307 → `/login`. Im Code abgesichert über `requireUser()` in `rating.actions.ts:16,22`.
- [x] **Action-ID auf fremder Route:** `POST /privacy` mit gültiger Action-ID liefert `200 {}`, führt die Action aber nicht aus. Das ist Next-Verhalten und harmlos, weil Proxy und `requireUser` greifen.
- [x] **Autorisierung (Code):** RLS, Grants und Policies wie bei AC-12. Die Kaskadenkette ist bestätigt.
- [ ] **Vom Server berechnete Daten direkt beschreibbar:** BUG-1 (Medium, Deferred). `authenticated` hat INSERT und UPDATE auf `weather_checks`.
- [x] **Eingabevalidierung am Server:** `rating.actions.ts:23` prüft mit dem Schema. Die Schema-Probe der Security-Lane mit 26 Fällen umfasste NaN, Infinity, Objekte, Zusatzfelder, SQL- und HTML-Zeichenfolgen und überlange Strings. Die Datenbank prüft zusätzlich mit CHECK (`:9-26`).
- [x] **XSS:** `grep -rn dangerouslySetInnerHTML src` ergibt 0 Treffer. Gründe und Ortsnamen werden nur als Text gerendert.
- [x] **Keine Daten in der URL:** Das einzige neue Formular nutzt `method="post"` mit `handleSubmit`.
- [x] **Keine Secrets im Client-Bundle:** `grep -rlE 'sb_secret_|SERVICE_ROLE|service_role' .next/static` ergibt 0 Treffer.
- [x] **Sensible Daten in Antworten:** Die Ergebnistypen enthalten weder `user_id` noch E-Mail. Die Prüfung enthält keine Koordinaten (AC-15).
- [!] **Rate Limiting:** NOT VERIFIED, nicht implementiert. Laut Spec optional; bei 1 bis 5 Testkonten akzeptiert.
- [!] **Brute Force:** nicht anwendbar. PROJ-3 prüft keine Zugangsdaten, das gehört zu PROJ-1.
- [!] **Autorisierung zur Laufzeit (zweites Konto, REST als `anon` oder als fremder Nutzer):** NOT VERIFIED. Konten anzulegen ist nicht erlaubt, und der Anon-Key liegt nur in `.env.local` (SEC-01).

### Regression (PROJ-1, PROJ-2)
- [x] **Geänderte gemeinsame Dateien:** `git diff --stat main...HEAD` zeigt außerhalb von `src/features/rating` nur `dashboard/page.tsx`, die PROJ-2-Karte (Signal zum Neuladen und Meldung an die Bewertung) und `PrivacyNotice.tsx`. Auth, Proxy, Layouts und `src/lib` sind unverändert.
- [x] **Suites:** 391/391. Alle Testdateien von PROJ-1 und PROJ-2 liefen mit.
- [x] **PROJ-1 AC-13/15 (geschützt → Anmeldung):** `/` und `/dashboard` ohne Sitzung ergeben 307 → `/login`. Anmelde- und Registrierungsseite antworten mit 200, Turnstile ist im Markup.
- [x] **PROJ-1 AC-23 (Datenschutz ohne Anmeldung):** `/privacy` antwortet mit 200. Die Inhalte von PROJ-1 und PROJ-2 sind vorhanden; PROJ-3 ergänzt nur.
- [x] **PROJ-2 auf der Übersicht:** Die Gegenprobe der Lane lief mit 11/11. Im Browser:
  - Ort ändern mit Suche „Neukirchen“, Treffer wählen, „Ort gespeichert“.
  - Vorhersage mit drei Tagen, Quelle und Abrufzeit, „Aktualisieren“, „Ort entfernen“ mit Bestätigung.
  - Leerzustand „Noch kein Ort gespeichert.“.
  - Am Ende ist der ursprüngliche Ort wiederhergestellt („Neukirchen — Kreis Ostholstein · 54,22° N, 10,55° O“), mit denselben Vorhersagewerten wie vorher.
- [x] **App-Shell:** 1 `header`, 1 `h1`, 0 `nav`. PROJ-3 legt keine eigene Navigation an.
- [ ] **BUG-6 (Low):** Bei einem Fehler der Vorhersage verlängert die zusätzliche, nacheinander ausgeführte Datenbankabfrage die Wartezeit von PROJ-2. Siehe unten.
- [!] NOT VERIFIED: Registrierung und Kontolöschung zur Laufzeit. Keine Kontoanlage erlaubt; den Code von PROJ-1 ändert dieser Branch nicht.
- Lücke (kein Bug): `dashboard/page.test.tsx` deckt nur den Fall „kein Ort“ ab.

### Unit-Tests aus diesem Lauf
- `src/features/rating/rating.qa.test.ts`: 10 Tests. Sie decken ab:
  - EC-1 bei 0 %
  - negative und dezimale Grenzen mit Rundung
  - deutscher Grundtext bei negativen Werten
  - Schema: Minus-Zeichen, Reihenfolge bei Gleichheit, ungültige Zahlformate, ganze Zahl bei km/h, Bereichsgrenzen
  - „Geprüft am“ über Mitternacht und Hinweis zur letzten Prüfung am 31.12.
- `src/features/privacy/PrivacyNotice.test.tsx`: neuer Block „PrivacyNotice (PROJ-3 AC-16)“ mit 2 Tests. Er prüft die gespeicherten Felder, den Zweck, „keine Koordinaten“, die Ersetzung und die Löschtexte. Die bestehenden Tests sind unverändert.
- **Gegenprobe (Red Check):** Ich habe die Quellen gezielt verändert und danach aus Kopien wiederhergestellt; `git diff` bestätigt die Wiederherstellung.
  - Veränderungen: Grenzen exklusiv, Rundung ohne Vorzeichen, Zeitzone UTC, Minus nicht ersetzt, Bereiche ±1, Zahlformat-Regex gelockert, Nachkommaprüfung aus, Datenschutztext entfernt.
  - Ergebnis: 11 Tests schlugen fehl. Der Test „nicht kälter“ wurde in einer zweiten Runde (`<=` in der Reihenfolgeprüfung) rot.
  - Nach der Wiederherstellung sind beide Dateien grün (15/15).

### E2E-Tests
- Lauf: 2026-12-09, `npx playwright test` (Playwright 1.65.2, Chrome for Testing 159 und WebKit/iPhone 13) gegen `npm run dev` und das gehostete Supabase-Projekt. Ergebnis: **4 von 4 bestanden**.
- Angemeldete Abläufe nutzen die Sitzung von Konto A. Der Nutzer erzeugt sie einmal selbst mit `npm run test:e2e:login` (normales Chrome, Anmeldung und Turnstile von Hand). Gespeichert wird sie in `tests/.auth/` (git-ignoriert). Fehlt die Sitzung, werden diese Abläufe übersprungen. Sie laufen nur in Chrome und nacheinander, weil sie dasselbe Konto ändern.
- [x] **AC-6, AC-7, AC-8** — Angemeldet: drei Bewertungszeilen mit Ampel als Wort, bei Gelb/Rot jede ausgelöste Regel mit Wert und Grenze, „Geprüft am … um HH:MM“ — `tests/PROJ-2-signed-in-overview.spec.ts`, **bestanden** (`signed-in-overview`).
- [x] **AC-2, AC-4** — Dialog zeigt die gespeicherten Werte. „Wind beachtenswert ab“ wird auf 1 km/h gesetzt und gespeichert. Danach erscheinen „Grenzwerte gespeichert“ und sofort der Grund „Gelb: Wind … km/h, beachtenswert ab 1 km/h“. Der alte Wert wird im `finally` wiederhergestellt und geprüft — `tests/PROJ-3-thresholds-save.spec.ts`, **bestanden** (`signed-in-thresholds`). Fehlschlag-Probe: Grenze „ab 2 km/h“ erwartet → Abbruch in Zeile 40 („element(s) not found“), Wert trotzdem zurückgesetzt, Datei zurückgesetzt.
- Regressionen gegenüber dem QA-Lauf: **keine**.

### In diesem Lauf nicht geprüft
- [!] **Vorhersage-Fehlerzustand zur Laufzeit (AC-9, EC-5) und verspätete Antwort (EC-6):** Ein Ausfall von Open-Meteo hätte einen Eingriff in Server oder Netz gebraucht. Belegt sind sie im Code, durch Komponententests und durch Proben.
- [!] **Konto und Datenbank:**
  - AC-12 mit zweitem Konto und REST-Probe
  - AC-13 Kontolöschung
  - AC-14 und AC-15: die Zeile in der Datenbank direkt ansehen
  - Die Garantien sind jeweils im Code belegt.
- [!] **Grüner Tag zur Laufzeit (AC-7):** Die aktuelle Vorhersage hatte keinen grünen Tag.
- [!] **Mobile Eingabe (EC-7):** `inputMode="decimal"` (`ThresholdForm.tsx:93`) zeigt auf iOS möglicherweise eine Tastatur ohne Minus. Negative Temperaturgrenzen wären dort dann nicht eingebbar. Kein Gerät verfügbar; das gehört zu `/e2e-tests` oder einer manuellen Prüfung am iPhone.
- [!] **Responsive (375 / 768 px) und Dunkelmodus:** nicht geprüft. Nur Chrome bei etwa 1440 px, mit Befund BUG-4.
- [!] **Firefox und Safari:** nicht geprüft.
- [!] **Sicherheit:** Rate Limiting (nicht implementiert, optional) und Autorisierung zur Laufzeit (siehe oben).

### Gefundene Bugs

#### BUG-1: Gespeicherte Prüfung ist per REST direkt beschreibbar
- **Schweregrad:** Medium
- **Status:** Closed (2026-12-09, Lauf 2). Fix in `dccb242`: Nur der Server schreibt; die Migration `20261209130000` ist auf dem gehosteten Projekt eingespielt. Den erneuten Sweep und die Rechte in der gehosteten Datenbank belegt Lauf 2 oben. Vorher: Deferred (vom Nutzer bestätigt 2026-12-09).
- **Fehlerart:** Tabellen, die der Server berechnet, sind für die Client-Rolle direkt beschreibbar.
- **Kontrolle / AC:** SEC-02, SEC-03, AC-8, AC-15; Spec-Frage „nicht vom Browser vorgegeben“ (`spec.md:71`).
- **Sweep:** `grep -nE "^grant [a-z, ]*(insert|update)[a-z, ]* on table public\.[a-z_]+ to authenticated" supabase/migrations/*.sql` ergibt 3 Treffer:
  - `saved_locations` (PROJ-2, eigener Befund für ein späteres Audit)
  - `weather_thresholds` (durch CHECK-Constraints begrenzt)
  - `weather_checks` (`20261209120000_proj3_rating.sql:56`, betroffen)
  - Die Suche nach einer Größenbegrenzung der jsonb-Spalten ergibt 0 Treffer.
- **Reproduktion:** Als angemeldeter Nutzer mit dem eigenen Zugang `PATCH /rest/v1/weather_checks?user_id=eq.<eigene id>` senden. Erfundene Tage und Gründe, Zusatzfelder wie Koordinaten in den JSON-Spalten und ein frei gewähltes `checked_at` werden angenommen. Der Hinweis aus AC-9 zeigt diese Daten danach an.
- **Wirkung:** nur die eigene Zeile. Kein Zugriff auf fremde Daten. Das widerspricht aber der Zusage im Design, dass die gespeicherte Prüfung genau der angezeigten entspricht.
- **Lösungsweg:** INSERT/UPDATE auf `weather_checks` für `authenticated` entziehen und über eine `security definer`-Funktion speichern, die die Struktur prüft. Oder mindestens CHECK-Constraints auf Struktur und Größe der JSON-Spalten setzen.

#### BUG-2: Veralteter Grenzwert-Zustand im zweiten Tab
- **Schweregrad:** Low
- **Status:** Deferred (vom Nutzer bestätigt 2026-12-09)
- **Fehlerart:** Der Client-Zustand wird einmalig aus den Server-Props übernommen und nicht mit dem Ergebnis des Servers abgeglichen.
- **Kontrolle / AC:** EC-3, AC-4
- **Sweep:** `grep -rn "React.useState<Thresholds" src | grep -v test` ergibt 1 Treffer (`RatingCard.tsx:43`).
- **Reproduktion (im Browser belegt):**
  1. Zwei Tabs mit `/dashboard` öffnen.
  2. In Tab A Grenzwerte ändern und speichern.
  3. In Tab B „Aktualisieren“ klicken: Die Gründe nennen die neuen Grenzen.
  4. In Tab B „Grenzwerte bearbeiten“ öffnen: Der Dialog zeigt die alten Werte (`2,5` statt `2`, `28` statt `30`).
  5. Wer dort speichert, überschreibt die neueren Werte.
- **Zweiter Fall (Probe B):** Hatte Tab B anfangs noch keine Grenzwerte, zeigt er nach „Aktualisieren“ weiter Satz und Formular, obwohl der Server bewertet und eine Prüfung gespeichert hat. Nur Neuladen der Seite hilft.

#### BUG-3: Ohne Ort und ohne Grenzwerte fehlt der Satz aus AC-10
- **Schweregrad:** Low
- **Status:** Deferred (vom Nutzer bestätigt 2026-12-09)
- **Fehlerart:** Der Vorrang zwischen zwei gleichzeitig zutreffenden Leerzuständen weicht von der Spec ab. Der Komponentenbaum in `design.md` stellt „[keine Grenzwerte]“ vor „[Grenzwerte, kein Ort]“, die Spec verlangt den Satz aus AC-10 auch dann, wenn noch keine Grenzwerte gespeichert sind.
- **Kontrolle / AC:** AC-10, EC-9
- **Sweep:** `grep -n "if (!thresholds)\|report.kind === 'idle'" src/features/rating/components/RatingCard.tsx` ergibt 2 Treffer (Zeilen 62 und 70).
- **Reproduktion:** Neues Konto ohne Ort und ohne Grenzwerte, `/dashboard` öffnen: Es erscheinen nur der Satz „Lege zuerst …“ und das Formular.
- **Lösungsweg:** Beide Sätze zeigen, oder AC-10 per `/refine` für diesen Fall präzisieren.

#### BUG-4: Überlappende Beschriftung im Dialog „Grenzwerte bearbeiten“
- **Schweregrad:** Low
- **Status:** Deferred (vom Nutzer bestätigt 2026-12-09)
- **Fehlerart:** Die Breite der Feldzeile reicht nicht für die längste Einheit („°C oder kälter“).
- **Kontrolle / AC:** AC-4, AC-1 (Lesbarkeit)
- **Sweep:** `grep -n "oder kälter" src/features/rating/components/ThresholdForm.tsx` ergibt 1 Treffer (`:82`, Einheitenbeschriftung neben dem Feld). Betroffen ist nur die Zeile Tiefsttemperatur; in der Karte (breiter) tritt es nicht auf.
- **Reproduktion:** Chrome, Fenster etwa 1440 px, „Grenzwerte bearbeiten“ öffnen. In der Zeile Tiefsttemperatur überlappt „°C oder kälter“ das Label „kritisch bei“, und der Text reicht bis an den rechten Rand des Dialogs. Screenshot: [qa-dialog-overlap.png](qa-dialog-overlap.png).

#### BUG-5: Lesefehler der Grenzwerte beim Seitenaufbau sperrt die Karte
- **Schweregrad:** Low
- **Status:** Deferred (vom Nutzer bestätigt 2026-12-09)
- **Fehlerart:** Fehlerzustand ohne Ausweg, es gibt keine Aktion zum erneuten Versuch.
- **Kontrolle / AC:** AC-2, AC-4 (App-Shell → Fehlermuster)
- **Sweep:** `grep -n "readFailed" src/features/rating/components/RatingCard.tsx` ergibt 3 Treffer (Zeilen 44, 56, 61).
- **Reproduktion (Probe C):** `getThresholds` in `page.tsx:14` schlägt fehl. Die Karte zeigt dauerhaft „Das hat gerade nicht geklappt. Bitte versuche es erneut.“, ohne Button und ohne Formular, auch wenn der folgende Abruf erfolgreich bewertet hat. Nur Neuladen der Seite hilft.

#### BUG-6: Zusätzliche Wartezeit für PROJ-2 bei einem Fehler
- **Schweregrad:** Low
- **Status:** Deferred (vom Nutzer bestätigt 2026-12-09)
- **Fehlerart:** Abhängige Datenbankabfragen laufen nacheinander nach dem Wetterabruf und haben kein eigenes Zeitlimit.
- **Kontrolle / AC:** PROJ-2 AC-12/AC-15 (Fehlerzustand in angemessener Zeit), PROJ-3 AC-9
- **Sweep:** `grep -nE "await (getLastCheckSummary|getThresholds|saveCheck)" src/features/rating/rating.server.ts` ergibt 3 Treffer (`:26`, `:30`, `:38`).
- **Reproduktion:** Im Code: Hängt die Datenbank, wartet die PROJ-2-Karte nach dem Wetter-Timeout von 10 s noch auf `getLastCheckSummary`. Der Fehlerzustand erscheint dann erst nach etwa 20 s. Zur Laufzeit nicht provoziert.

#### BUG-7: Reihenfolgefehler erst nach Korrektur aller anderen Felder sichtbar
- **Schweregrad:** Low
- **Status:** Deferred (vom Nutzer bestätigt 2026-12-09)
- **Fehlerart:** Die Prüfung über mehrere Felder (`superRefine`) läuft erst, wenn jedes Feld einzeln gültig ist.
- **Kontrolle / AC:** AC-3
- **Sweep:** `grep -n "superRefine" src/features/rating/thresholds.schema.ts` ergibt 1 Treffer.
- **Reproduktion:** Im Formular Wind Gelb 28 / Rot 28 und zusätzlich ein Feld leer lassen, dann speichern: Nur „Bitte gib einen Wert ein.“ erscheint. Erst nach dem Ausfüllen kommt beim nächsten Speichern „Rot muss höher sein als Gelb.“. Gespeichert wird in keinem Fall etwas Falsches.

### Auch bemerkt (außerhalb des Umfangs, nicht als Bug geführt)
- **Letzte Prüfung über zwei Tabs:** Die Prüfung wird ohne Bedingung überschrieben (`checks.data.ts:51`). Ein langsamer Abruf in Tab A kann die neuere Prüfung aus Tab B ersetzen. EC-3 verlangt nur „nie zwei“; das ist erfüllt.
- **Strenge Zahleingabe:** „30,0“ km/h wird als „Bitte eine ganze Zahl.“ abgelehnt, und Gedankenstrich „–“ als Minus ergibt „keine Zahl“. Beides folgt dem Wortlaut der Spec.
- **PROJ-2-Anzeige „-0“:** Das ist PROJ-2 BUG-2 (Deferred). Die Bewertung nennt in diesem Fall „0 °C“.
- **Testkonto A:** Die Grenzwerte stehen am Ende des Laufs auf den Vorschlagswerten. Vor QA hatte das Konto keine Grenzwerte. Der ursprüngliche Ort ist wiederhergestellt.

### Zusammenfassung
- **Akzeptanzkriterien:** 16 von 16 geprüft.
  - Auf Code-, Test- und Probenebene bestanden, mit Einschränkungen durch BUG-1 (AC-15), BUG-2 (AC-4), BUG-3 (AC-10), BUG-4 (AC-4) und BUG-7 (AC-3).
  - Zur Laufzeit mit Sitzung in Chrome: AC-1 bis AC-8, AC-10, AC-11, AC-14 (sichtbares Verhalten) und AC-16 (ohne Sitzung).
  - Nicht zur Laufzeit: AC-9, AC-12 (fremdes Konto), AC-13.
- **Randfälle:** EC-1 bis EC-9 geprüft. Zur Laufzeit: EC-2, EC-3, EC-4, EC-6 (sichtbarer Teil), EC-7 und EC-9. EC-3 mit Befund BUG-2.
- **Bugs:** 7 insgesamt: 0 kritisch, 0 hoch, 1 mittel (BUG-1, in Lauf 2 Closed) und 6 niedrig (BUG-2 bis BUG-7).
- **Sicherheit:** 9 von 12 Prüfungen belegt, davon eine mit Befund (BUG-1). 3 sind NOT VERIFIED: Rate Limiting (nicht implementiert), Brute Force (nicht anwendbar) und Autorisierung zur Laufzeit mit zweitem Konto.
- **Bug-Status:** BUG-1 ist Closed (Lauf 2). BUG-2 bis BUG-7 sind Deferred, vom Nutzer am 2026-12-09 bestätigt. Keiner ist Open.
- **Lauf 2:** keine neuen Bugs. Die Schreibrechte auf `weather_checks` sind in der gehosteten Datenbank entzogen. Speichern über den Server und die Löschweitergabe funktionieren zur Laufzeit.
- **Produktionsreif:** **JA** (0 kritisch, 0 hoch, kein Bug Open, BUG-1 behoben). Offen bleiben die unter „In diesem Lauf nicht geprüft“ und „Nicht in diesem Lauf“ genannten Punkte.
