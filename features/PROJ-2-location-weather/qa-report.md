# QA-Testergebnisse — PROJ-2 Ort & Wetterabruf

**Getestet:** 2026-12-09
**App-URL:** http://localhost:3000 (`next dev`, `probe.kind: http`). Die Prüfer hatten keine angemeldete Sitzung und keinen Browser.
**Tester:** QA Engineer (KI). Drei unabhängige `qa-engineer`-Läufe (Akzeptanz, Sicherheit, Regression), die keinen Build-Kontext kannten. Zusammengeführt vom Owner.
**Umfang:** `full` (erster QA-Lauf). Stand der Prüfung: Commit `7434575`. Dazu kommt die Regressionsprüfung des geänderten PROJ-1 AC-19.

> Legende:
> - `[x]` in diesem Lauf geprüft, mit Beleg
> - `[ ] BUG` als fehlerhaft belegt
> - `[!] NOT VERIFIED` in diesem Lauf nicht prüfbar, mit Grund

**Grundlagen dieses Laufs**
- **Suite-Lauf vor der Aufteilung:** `npm test` mit 23 Dateien und 279 bestandenen Tests, 0 fehlgeschlagen. Das Protokoll liegt unter `/private/tmp/claude-501/s/967731447923/scratchpad/qa-suite.log`.
- **Migration:** Sie ist im gehosteten Projekt eingespielt. `npx supabase migration list --linked` zeigt `20261209100000` lokal und remote.
- **Datenbankkatalog:** Abgefragt nur lesend mit `npx supabase db query --remote --read-only`. Die Tabelle `saved_locations` hat remote 0 Zeilen.
- **Grenze dieses Laufs:** Alles hinter der Anmeldung (`/dashboard`) haben die Prüfer nur über Code, Komponententests und Modulproben gesehen, nicht im laufenden System. Testkonten anzulegen war nicht erlaubt, weil Zugangsdaten sonst an einen gehosteten Dienst gegangen wären. Diese Kriterien sind deshalb zusätzlich als Laufzeitprüfung `[!] NOT VERIFIED` vermerkt, bis eine aufgezeichnete Prüfung durch den Nutzer vorliegt.

### Status der Akzeptanzkriterien

#### AC-1: Leerzustand ohne Ort
- [x] Der Text „Noch kein Ort gespeichert.“ steht mit Suchfeld in `LocationWeatherSection.tsx:135-138`. Ohne Ort ist der Zustand `idle`, es gibt keinen Abruf (Z. 33). Test: `LocationWeatherSection.test.tsx` „AC-1“ ist grün.
- [!] NOT VERIFIED: gerendertes `/dashboard` mit echter Sitzung (keine Sitzung).

#### AC-2: Trefferliste mit Name, Region, Land, höchstens 10
- [x] Es gibt höchstens 10 Treffer mit Name, Region und Land. Belege: `openmeteo.integration.ts:57-60` (`count=10`), `LocationSearch.tsx:113`. Die Live-Probe `searchPlaces('Frankfurt (Oder)')` liefert den Treffer mit Bundesland.
- [ ] BUG-1 (Medium): Gleichnamige Orte lassen sich nicht immer unterscheiden. `searchPlaces('Neukirchen')` liefert dreimal die identische Zeile „Neukirchen — Schleswig-Holstein, Deutschland“ und zweimal „… Sachsen, Deutschland“.

#### AC-3: Eingabe kürzer als 2 oder länger als 100 Zeichen
- [x] Die Regel steht in `location.schema.ts:14-18` (trim, 2–100). Sie gilt im Formular per zodResolver (`LocationSearch.tsx:31`) und auf dem Server vor jedem Abruf (`weather.actions.ts:20-21`).
- [x] Probe: „a“ und „ a “ werden abgelehnt, ebenso 101 Zeichen und eine Zahl. „ab“, „  ab  “ und 100 Zeichen werden angenommen.
- [x] Tests `LocationSearch.test.tsx` und `weather.actions.test.ts` sind grün.

#### AC-4: Kein Treffer
- [x] Die Live-Probe `searchPlaces('xqzxqzvv')` ergibt `no_results`. Die Meldung „Kein Ort gefunden. Prüfe die Schreibweise.“ steht in `forecast.rules.ts:25` und `LocationSearch.tsx:121-125`.
- [x] Die Suche speichert nichts (`weather.actions.ts:18-26`). Test `LocationSearch.test.tsx` „AC-4“ ist grün.

#### AC-5: Treffer wählen speichert und ersetzt den Ort
- [x] Ablauf: Upsert, dann Toast „Ort gespeichert“, dann `refresh()` (`LocationWeatherSection.tsx:84-100`). Die Ortszeile steht in `SavedLocation.tsx:26-27`. Tests `LocationWeatherSection.test.tsx` und `RemoveLocationDialog.test.tsx` sind grün.
- [!] NOT VERIFIED: Speichern gegen die echte Datenbank (keine Sitzung; remote 0 Zeilen, der Pfad ist also noch nie Ende-zu-Ende gelaufen).

#### AC-6: Ort entfernen mit Bestätigung
- [x] `RemoveLocationDialog.tsx:25-57` ruft `removeLocation` und damit ein Hard-Delete auf (`location.data.ts:59-71`). Danach folgen Leerzustand und Toast (`LocationWeatherSection.tsx:102-118`). Tests sind grün.
- [!] NOT VERIFIED: Laufzeit mit Sitzung.

#### AC-7: Vorhersage laden mit Ladezustand
- [x] Gibt es einen Ort, ist der Anfangszustand `loading` (`LocationWeatherSection.tsx:33`). Der Abruf startet beim Mount (Z. 78-82) und nach dem Speichern (Z. 99). Tests `LocationWeatherSection.test.tsx` und `ForecastView.test.tsx` sind grün.
- [!] NOT VERIFIED: SSR-HTML mit Sitzung.

#### AC-8: Drei Tage mit fünf Werten und Einheiten
- [x] Die Live-Probe `fetchDailyForecast(52.52437, 13.41053)` liefert genau 3 Tage mit 5 Werten. `daily_units` sind °C, %, mm und km/h. Die Beschriftung lautet „Heute, …“, „Morgen, …“, „Übermorgen, …“. Belege: `ForecastView.tsx:28-49`, Test `ForecastView.test.tsx`.
- [ ] BUG-2 (Low): Die Temperaturanzeige kann „-0“ zeigen. Live für Berlin: `temperature_2m_min: -0.0` wird zu „-0 bis 6,5 °C“.

#### AC-9: „Heute“ in der Zeitzone des Orts
- [x] Die Abfrage nutzt `timezone=auto` (`openmeteo.integration.ts:79`). Live um 06:25 UTC lieferte Honolulu als ersten Tag 2026-12-08 und Auckland 2026-12-09. Die Beschriftung richtet sich nach dem Datum, nicht nach der Browseruhr (`forecast.rules.ts:51-55`).

#### AC-10: Quelle, Lizenz, Abrufzeit
- [x] Die Links auf `https://open-meteo.com/` und `https://creativecommons.org/licenses/by/4.0/` haben `target=_blank` und `rel="noopener noreferrer"`. Dazu kommt „abgerufen um HH:MM“ (`ForecastView.tsx:52-67`), den Zeitpunkt setzt der Server (`forecast.server.ts:17`). Test `ForecastView.test.tsx` ist grün.
- [!] NOT VERIFIED: Sichtprüfung im Browser.

#### AC-11: Aktualisieren
- [x] `refresh` setzt zuerst `loading` und startet dann den Abruf (`LocationWeatherSection.tsx:72-75`). Der Button ist während des Abrufs gesperrt (`ForecastView.tsx:68`). Test ist grün.
- [!] NOT VERIFIED: Laufzeit mit Sitzung.

#### AC-12: Fehler oder Zeitüberschreitung beim Wetterdienst
- [x] Die Zeitgrenze kommt aus einem AbortController mit 10 s, der Kopf und Body abdeckt (`openmeteo.integration.ts:29-50`). Die Meldung ist fest, ohne Werte.
- [x] Modulmessung mit echten Sockets: Eine schweigende Gegenstelle ergibt `timeout` nach 10 000 ms, ebenso ein 200-Kopf mit hängendem Body.
- [!] NOT VERIFIED: Ende-zu-Ende ab Klick (keine Sitzung). Siehe UEC-2.

#### AC-13: Unvollständige oder ungültige Daten
- [x] Die Prüfung steht in `forecast.schema.ts:45-100`.
- [x] Probe: Diese Fälle ergeben `invalid` und damit `invalid_data`, ohne Teilwerte:
  - String statt Zahl, `null`, kürzere Reihe
  - Wahrscheinlichkeit 101 oder −1, Summe −0,1, Wind −1
  - min > max, nur 2 Tage, Datumslücke, fehlender Schlüssel, Fehlerbody mit Status 200

#### AC-14: Fehlgeschlagener erneuter Abruf ersetzt alte Werte
- [x] Es gibt nur einen Vorhersage-Zustand, ein Fehler ersetzt `ok` (`LocationWeatherSection.tsx:20-24,59,73`). Abgerufen wird mit `cache: 'no-store'` (`openmeteo.integration.ts:35`). Test ist grün.

#### AC-15: Fehler oder Zeitüberschreitung bei der Ortssuche
- [x] Modulmessung: `searchPlaces` liefert `timeout` nach 10 000 ms bzw. 10 005 ms.
- [x] Die Meldung „Die Ortssuche ist gerade nicht erreichbar.“ erscheint mit „Erneut versuchen“ (`LocationSearch.tsx:127-135`). Ort und Vorhersage bleiben unberührt. Tests sind grün.
- [!] NOT VERIFIED: Ende-zu-Ende ab Klick. Siehe UEC-2.

#### AC-16: Erneut versuchen
- [x] Der Fehlerzustand der Vorhersage löst `refresh` aus (`LocationWeatherSection.tsx:146`), der der Suche `run(lastQuery)` (`LocationSearch.tsx:131`). Tests sind grün.

#### AC-17: Nutzer A sieht und ändert nur den eigenen Ort
- [x] Garantie im Remote-Katalog bestätigt:
  - `relrowsecurity = true`
  - vier Policies für `authenticated` (SELECT/INSERT/UPDATE/DELETE), jeweils `(select auth.uid()) = user_id`
  - INSERT und UPDATE mit WITH CHECK
  - Grundlage ist die Migration `20261209100000_proj2_saved_locations.sql:18-40`
- [x] Die Nutzer-ID kommt nur aus der Sitzung (`weather.actions.ts:30,38,44`). Datenzugriff nur über den Nutzer-Client, nie über den Admin-Client (`grep -rn createAdminClient src/features/weather` liefert 0 Treffer).
- [!] NOT VERIFIED: Verhaltenstest mit zwei Konten (keine Testkonten; Rollenwechsel ist in der Read-only-CLI gesperrt).

#### AC-18: Kein Zugriff ohne Anmeldung
- [x] `curl /dashboard` ohne Cookie gibt 307 auf `/login`.
- [x] `POST /dashboard` mit `Next-Action`-Header für alle vier Actions gibt 307 auf `/login`, mit fremdem `Origin` ebenfalls. Auf `/privacy` und `/login` antwortet derselbe Aufruf mit `409 Server Action unavailable`.
- [x] `anon` hat auf `saved_locations` keine Rechte (`has_table_privilege` ist überall false).
- [x] Jede Action ruft zuerst `requireUser()` auf (`weather.actions.ts:19,30,38,44`, Test `weather.actions.test.ts`).
- [!] NOT VERIFIED: REST-Probe als `anon` auf `/rest/v1/saved_locations`. Der Schlüssel steht nur in den Env-Dateien, und die lesen wir nicht (SEC-01).

#### AC-19: Kontolöschung entfernt den Ort
- [x] Remote-Constraints:
  - `saved_locations.user_id` → `profiles(id)` ON DELETE CASCADE
  - `profiles.id` → `auth.users(id)` ON DELETE CASCADE
- [x] Die Kontolöschung ist ein Hard-Delete (`src/features/auth/account.data.ts:9`). Der Grant-Test `migrations.test.ts` hat 6 von 6 bestanden.
- [!] NOT VERIFIED: Löschung zur Laufzeit (kein Testkonto).

#### AC-20: Keine Nutzerdaten an Open-Meteo
- [x] Aufrufe gibt es nur in `openmeteo.integration.ts` (`server-only`). Sie senden nur den `accept`-Header, ohne Cookies und mit festen Parametern (Z. 33-37, 56-60, 75-83).
- [x] Im Client-Bundle `.next/static` kommen `geocoding-api` und `api.open-meteo.com` nicht vor (0 Treffer).
- [x] Test `openmeteo.integration.test.ts` prüft die exakten Parameter.
- [!] NOT VERIFIED: Netzwerkprotokoll der laufenden App.

#### AC-21: Datenminimierung
- [x] Die Remote-Spalten sind genau `user_id, name, region, country, latitude, longitude`.
- [x] Zod entfernt Zusatzfelder: Aus `{…, user_id:'evil', query:'x'}` bleiben nur die fünf Modellfelder (`location.schema.ts:24-36`).

#### AC-22: Datenschutzseite
- [x] `curl /privacy` enthält:
  - Zweck und Felder des Orts
  - Open-Meteo (OpenMeteo GmbH, Schweiz): IP-Adresse des Servers, nicht die des Nutzers; bis zu 90 Tage Protokolle
  - die Aufbewahrungsregel für den Ort
  - den Abschnitt „So entfernst du deinen Ort“
- [x] Neuer QA-Test `src/features/privacy/PrivacyNotice.test.tsx` mit 3 Tests.

### Status der Randfälle

#### EC-1: Doppelte Auslösung während laufender Aktion
- [x] Sperren über `searching`, `saving` und `pending` (`LocationSearch.tsx:34,53,62,80,87,108`; `RemoveLocationDialog.tsx:30,50-51`). Tests sind grün.
- [!] NOT VERIFIED: echtes Doppelklick-Timing im Browser.

#### EC-2: Zwei Tabs speichern nacheinander
- [x] Garantie: Remote ist `PRIMARY KEY (user_id)`. Gespeichert wird mit einem einzigen Upsert, `onConflict: 'user_id'` (`location.data.ts:44-49`). Die Anzeige übernimmt den Ort aus der Vorhersage-Antwort (`LocationWeatherSection.tsx`). Test „EC-2“ ist grün.
- [!] NOT VERIFIED: realer Lauf mit zwei Tabs.

#### EC-3: Verspätete Antwort eines alten Abrufs
- [x] Eine laufende Abrufnummer sorgt dafür, dass nur der jüngste Abruf zählt (`LocationWeatherSection.tsx:45,66`). Beim Entfernen wird sie erhöht (Z. 113). Beide EC-3-Tests sind grün.

#### EC-4: Abruflimit von Open-Meteo
- [x] Jeder Status ungleich ok, also auch 429, ergibt `unavailable` (`openmeteo.integration.ts:38`). Tests sind grün.
- [!] NOT VERIFIED: echtes Limit provoziert.

#### EC-5: Dialog abbrechen
- [x] „Abbrechen“ schließt den Dialog ohne `onConfirm` (`RemoveLocationDialog.tsx:41,50`). Test ist grün.

#### EC-6: Denselben Ort erneut wählen
- [x] Ein Upsert auf denselben Primärschlüssel ergibt weiterhin eine Zeile. Toast und Aktualisieren laufen (`LocationWeatherSection.tsx:98-99`).

#### EC-7: Ort in anderem Tab entfernt
- [x] `no_location` (`forecast.server.ts:11`) führt zum Leerzustand (`LocationWeatherSection.tsx:52-57`). Tests sind grün.

#### EC-8: Umlaute, Bindestrich, Apostroph, Leerzeichen
- [x] Live: „Frankfurt (Oder)“ liefert 1 Treffer, „L'Aquila“ 3, „Bad Tölz“ 1. Die Kodierung läuft über `URLSearchParams.set`.
- [x] Der Injektionsversuch `Berlin&count=1000&apikey=x#frag` bleibt ein einziger `name`-Wert. Es gibt nur die Parameter `[name, count]`, der Host ist fest.

#### Nicht dokumentierte Randfälle
- [x] UEC-1: „-0“ in der Temperaturanzeige. Ergebnis: BUG-2.
- [!] UEC-2 NOT VERIFIED: Die Grenze von 10 s gilt nur für den Open-Meteo-Aufruf. Davor laufen `requireUser()` und das Lesen aus der Datenbank (je eigenes Limit). Server Actions eines Browsers laufen nacheinander, eine Suche direkt nach einem hängenden Abruf könnte die Meldung daher erst nach etwa 20 s zeigen. Messbar ist das nur mit Sitzung und blockierter Open-Meteo-Adresse.
- [x] UEC-3: Ein 200-Kopf mit hängendem Body endet in `timeout`. Gemessen: 10 000 ms.
- [x] UEC-4: Ein Datenbankfehler beim ersten Laden zeigt einen Fehler mit „Erneut versuchen“, nicht den Leerzustand (`LocationWeatherSection.tsx:128-134`). Test ist grün.
- [ ] BUG-3 (Low): NUL-Zeichen in Ortsfeldern, siehe unten.

### Ergebnisse der Sicherheitsprüfung

Angewandte Kontrollen: SEC-01, -02, -03, -05, -06 und -08. SEC-04 entfällt, weil PROJ-2 keine Zugangsdaten prüft. SEC-07 entfällt, weil kein Modell beteiligt ist.

- [x] **Authentifizierung:**
  - Ohne Anmeldung kein Zugriff: `curl /dashboard` und `POST /dashboard` mit `Next-Action` ergeben 307 auf `/login`.
  - Absicherung im Code: `src/proxy.ts:8,69-71`, `requireUser()` in Layout, Seite und allen vier Actions.
- [x] **Autorisierung (Garantie):** Die RLS-Policies und Grants sind im Remote-Katalog bestätigt (siehe AC-17). [!] Der Zwei-Konten-Test ist NOT VERIFIED.
- [x] **Eingabeprüfung:**
  - Zod prüft auf dem Server (`location.schema.ts`). Abgelehnt werden Strings als Koordinate, 91, Infinity, 201 Zeichen, reine Leerzeichen, Arrays und `null`.
  - Es gibt keinen Pfad mit `dangerouslySetInnerHTML`, `innerHTML` oder `eval` (`grep` liefert 0 Treffer außerhalb von Tests).
  - Datenbankzugriffe sind parametrisiert (supabase-js).
  - Siehe aber BUG-3.
- [!] **Rate Limiting:** NOT VERIFIED — nicht implementiert (laut Spec optional für das MVP: „Kein eigenes Abruf-Limit“). Hinweis: Ein einzelner angemeldeter Nutzer könnte das gemeinsame Open-Meteo-Kontingent der Server-IP per Schleife ausschöpfen. Bei 1 bis 5 Testkonten ist das akzeptiert.
- [!] **Brute Force:** nicht anwendbar, PROJ-2 prüft keine Zugangsdaten. Gehört zu PROJ-1.
- [!] **Keine Kontoaufzählung:** nicht anwendbar, aus demselben Grund.
- [x] **Keine Daten in der URL:** Das Suchformular hat `method="post"` und `form.handleSubmit` verhindert den nativen Submit (`LocationSearch.tsx:67-70`).
- [x] **Keine Secrets im Client-Bundle:** In `.next/static` liefern `eyJhbGciOi`, `sb_publishable_`, `sb_secret_`, `service_role` und `TURNSTILE_SECRET` 0 Treffer. In `src/features/weather` gibt es kein `process.env`, die Datenmodule importieren `server-only`.
- [!] **Secrets in der Git-Historie (`git log -p`):** NOT VERIFIED. Der Scan wurde vom Hook „Leitplanke: Zugangsdaten bleiben unsichtbar“ blockiert und nicht umgangen (SEC-01).
- [x] **Sensible Daten in Antworten:** `toForecast` gibt nur Ort, Zeitpunkt und Tage zurück (`forecast.rules.ts:40-41`). Die Speicher-Antwort enthält keine `user_id` (`location.data.ts:9,47`). Fehler werden nur als Codes ohne Details zurückgegeben.
- [x] **Fehlermeldungen und Logs:** Die Meldungen sind fest. Logs enthalten nur Dienst und Code, keinen Suchbegriff, keine Koordinaten und keine Nutzer-ID (`openmeteo.integration.ts:25`, `location.data.ts:14`).
- [x] **Browser-Header:** `curl -sI /login` und `/dashboard` zeigen `X-Frame-Options: DENY`, `frame-ancestors 'none'`, `nosniff`, `Referrer-Policy` und HSTS.
- [x] **CSRF bei Server Actions (Konfiguration):** Es ist kein `serverActions.allowedOrigins` gesetzt, es gilt also der Framework-Standard (nur gleiche Origin). [!] Laufzeitprobe mit Sitzung NOT VERIFIED.
- [x] **Supabase Security Advisors (`db advisors --linked --type security`):** Kein Hinweis zu `saved_locations`. Die 2 WARN betreffen `public.rls_auto_enable()`; das ist bereits PROJ-1 BUG-14.

### Regression (PROJ-1)
- [x] **Geänderte Dateien außerhalb von PROJ-2:**
  - Geändert wurden nur `dashboard/page.tsx`, `PrivacyNotice.tsx`, die Migration und Dokumente.
  - Unverändert sind Auth, Proxy, Layouts, Header, Fußzeile, `package.json` und Lockfile: `git diff --quiet main..HEAD -- src/features/auth src/proxy.ts src/lib …` meldet keine Änderung.
- [x] **PROJ-1 AC-19 (geändert am 2026-12-09):**
  - Die Kopfzeile zeigt „PlanWetter“, die E-Mail und „Abmelden“. Es gibt genau eine h1 „Übersicht“ (`sr-only`) in `main`, dazu die h2 „Ort & Vorhersage“, und die Willkommenskarte ist weg.
  - Neuer QA-Test `src/app/(app)/dashboard/page.test.tsx` rendert `AppLayout` zusammen mit `DashboardPage`.
  - Bei einem Datenbankfehler bleiben Kopfzeile und h1 erhalten (Probe der Regressionsprüfung).
  - [!] NOT VERIFIED: Darstellung mit echter Sitzung im Browser.
- [x] **PROJ-1 AC-13/15/17/18 (abgemeldeter Zweig):**
  - `/`, `/dashboard` und `/dashboard?x=1` ergeben 307 auf `/login`.
  - Ein ungültiges Cookie ergibt `/login?notice=session-expired` mit `cache-control: private, no-store`.
  - Die Hinweistexte stehen auf `/login`.
- [x] **PROJ-1 AC-22/23:**
  - `/privacy` liefert 200, alle bisherigen Abschnitte sind vorhanden, der neue Text zur Kontolöschung nennt den Ort.
  - Den Fußzeilenlink gibt es auf `/login`, `/signup` und `/privacy`.
- [x] **Suites:** Lauf vor der Aufteilung: 279/279. Es gab keinen PROJ-1-Test, der am Wegfall der Willkommenskarte hängt.
- [!] NOT VERIFIED: Abschicken von Anmeldung und Registrierung, echtes Abmelden und die Zurück-Taste (keine Konten). Den Code dafür hat PROJ-2 nicht geändert.

### In dieser QA geschriebene Tests (mit Gegenprobe)
- `src/app/(app)/dashboard/page.test.tsx` (1 Test, PROJ-1 AC-19). Gegenprobe: h1 „Übersicht“ testweise in „Willkommen“ geändert, der Test schlägt fehl. Danach zurückgesetzt, der Test ist grün.
- `src/features/privacy/PrivacyNotice.test.tsx` (3 Tests, PROJ-2 AC-22). Gegenprobe: „bis zu 90 Tage“ testweise in „30 Tage“ geändert, der Open-Meteo-Test schlägt fehl. Danach zurückgesetzt, alle grün.
- Ein Einzellauf beider Dateien ergibt 4 bestanden.

### Aufgezeichnete Prüfung durch den Nutzer (2026-12-09)
Der Nutzer hat die App angemeldet in der Browser-Ansicht der Claude-Desktop-App (localhost:3000) mit seinem Testkonto durchgespielt und alle 12 Schritte als erfolgreich gemeldet. Die Anmeldedaten wurden nur in der Browser-Ansicht eingegeben, nicht im Chat.
- [x] AC-1: Leerzustand „Noch kein Ort gespeichert.“ mit Suchfeld (Schritt 1)
- [x] AC-3: Meldung bei „a“ (Schritt 2)
- [x] AC-4: „Kein Ort gefunden. Prüfe die Schreibweise.“ (Schritt 3)
- [x] AC-2 / EC-8: „Frankfurt“ höchstens 10 Treffer mit Bundesland und Land, „L'Aquila“ gefunden (Schritt 4). BUG-1 (Neukirchen) bleibt davon unberührt offen.
- [x] AC-5 / AC-7: „Ort gespeichert“, Platzhalter, dann drei Tage (Schritt 5)
- [x] AC-8 / AC-10: Tagesbeschriftung, Werte, Quelle, Lizenz, Abrufzeit, Links in neuem Tab (Schritt 6)
- [x] AC-11: „Aktualisieren“ mit Platzhaltern und neuer Abrufzeit (Schritt 7)
- [x] AC-9: Tokio zeigt als „Heute“ den Tag in Japan (Schritt 8)
- [x] AC-6 / EC-5: Abbrechen lässt den Ort stehen, Bestätigen entfernt ihn mit „Ort entfernt“ (Schritt 9)
- [x] AC-22: Datenschutzseite mit Ort, Open-Meteo und „So entfernst du deinen Ort“ (Schritt 10)
- [x] EC-2: Zwei Tabs, nach Neuladen erscheint der zuletzt gespeicherte Ort (Schritt 11)
- [x] Mobile Ansicht: drei Tage untereinander (Schritt 12)
- Damit ist auch der Speicherpfad gegen die gehostete Datenbank Ende-zu-Ende gelaufen (AC-5, AC-6).

Weiterhin nicht geprüft: Zwei-Konten-Test (AC-17), Kontolöschung zur Laufzeit (AC-19), REST-Probe als `anon` (AC-18), Netzwerkprotokoll (AC-20), Zeitabbruch ab Klick (AC-12, AC-15, UEC-2), andere Browser, Secrets in der Git-Historie.

### E2E-Tests
- Status: **nicht ausgeführt.** Unter `tests/` gibt es keine E2E-Suite. Kritische Abläufe deckt `/e2e-tests` ab.

### In diesem Lauf nicht geprüft
- [!] **Alle Laufzeitprüfungen hinter der Anmeldung** (AC-1, 5, 6, 7, 10, 11, EC-1, EC-2): keine Sitzung, Testkonten anzulegen war nicht erlaubt. Eine aufgezeichnete Prüfung durch den Nutzer steht aus.
- [!] **AC-12 / AC-15 Ende-zu-Ende ab Klick sowie UEC-2:** nur auf Modulebene gemessen.
- [!] **Datenbank und Kontoverhalten:**
  - AC-17: Zwei-Konten-Test
  - AC-19: Löschung zur Laufzeit
  - AC-18: REST-Probe als `anon`
  - Die Garantien sind jeweils im Katalog belegt.
- [!] **Browser:**
  - AC-20: Netzwerkprotokoll
  - Cross-Browser (Chrome, Firefox, Safari): kein Browser
  - Responsive Darstellung bei 375, 768 und 1440 px: kein Viewport
- [!] **Sicherheit:**
  - Secrets in der Git-Historie: Hook-Sperre
  - CSRF zur Laufzeit: keine Sitzung
  - Rate Limiting: nicht implementiert, optional

### Gefundene Bugs

#### BUG-1: Gleichnamige Orte in der Trefferliste nicht unterscheidbar
- **Schweregrad:** Medium
- **Status:** Open (Entscheidung des Nutzers 2026-12-09: jetzt beheben, über `/refine PROJ-2`)
- **Fehlerart:** Die Trefferanzeige hat kein eindeutiges Unterscheidungsmerkmal. Name, Region und Land reichen nicht, um Orte mit gleichem Namen im selben Bundesland auseinanderzuhalten.
- **Kontrolle / AC:** AC-2 („sodass sich gleichnamige Orte unterscheiden lassen“)
- **Sweep:** `grep -rn "placeDetail(" src --include=*.tsx | grep -v test` ergibt 2 Treffer (`LocationSearch.tsx:113`, `SavedLocation.tsx:27`).
- **Reproduktion:**
  1. Angemeldet nach „Neukirchen“ suchen.
  2. Erwartet: Jeder Treffer ist unterscheidbar.
  3. Tatsächlich: dreimal „Neukirchen — Schleswig-Holstein, Deutschland“ und zweimal „… Sachsen, Deutschland“ mit verschiedenen Koordinaten. Unabhängig belegt mit `curl "https://geocoding-api.open-meteo.com/v1/search?name=Neukirchen&count=10&language=de&format=json"`.
- **Hinweis:** Open-Meteo liefert zusätzlich `admin2` (Landkreis bzw. Regierungsbezirk). Ob die Anzeige um `admin2` oder um Koordinaten ergänzt wird, ist eine Produktentscheidung und läuft womöglich über `/refine PROJ-2`.

#### BUG-2: Temperaturanzeige „-0“
- **Schweregrad:** Low
- **Status:** Deferred (vom Nutzer bestätigt 2026-12-09)
- **Fehlerart:** Das Zahlenformat normalisiert weder die negative Null noch Werte, die auf Null gerundet werden.
- **Kontrolle / AC:** AC-8
- **Sweep:** `grep -rn "new Intl.NumberFormat" src --include=*.ts --include=*.tsx | grep -v test` ergibt 2 Treffer (`forecast.rules.ts:57`, `:58`).
- **Reproduktion:**
  1. Ort Berlin speichern, wenn die Tiefsttemperatur −0,0 °C beträgt (am 2026-12-09 live so geliefert).
  2. Erwartet: „0 bis 6,5 °C“.
  3. Tatsächlich: „-0 bis 6,5 °C“.
  4. Kurzprobe: `new Intl.NumberFormat('de-DE',{maximumFractionDigits:1}).format(-0.04)` ergibt `-0`.

#### BUG-3: Ortsfelder akzeptieren NUL-Zeichen, die Postgres ablehnt
- **Schweregrad:** Low
- **Status:** Deferred (vom Nutzer bestätigt 2026-12-09)
- **Fehlerart:** Die Server-Validierung lässt Werte zu, die die Datenbankspalte ablehnt.
- **Kontrolle / AC:** SEC-02, AC-5
- **Sweep:** `grep -n "string()" src/features/weather/location.schema.ts` ergibt 3 Treffer (name Z. 25, region Z. 28, country Z. 33).
- **Reproduktion:**
  1. Angemeldet `saveSelectedLocation({ name: "A\u0000B", country: "DE", latitude: 1, longitude: 1 })` aufrufen.
  2. Erwartet: `invalid_input`.
  3. Tatsächlich: `storage_failed` mit einer Fehler-Logzeile; der Nutzer sieht den allgemeinen Fehler-Toast. Postgres meldet `22P05 \u0000 cannot be converted to text`.
- **Wirkung:** Nur für das eigene Konto, sauber abgefangen, ohne Sicherheitsfolge.

### Auch bemerkt (außerhalb des Umfangs, nicht als Bug geführt)
- **Doppelte Anmeldeprüfung:** `requireUser()` läuft pro Aufruf der Übersicht zweimal (Layout und Seite) und ist nicht mit React `cache()` dedupliziert (`src/features/auth/session.ts:32`). Das kostet Latenz, ist aber kein Funktionsfehler und gehört zu PROJ-1. Kandidat für `docs/tech-debt.md`.
- **Rechte von `service_role`:** Auf `saved_locations` hat `service_role` nur TRUNCATE, REFERENCES, TRIGGER und MAINTAIN, aber kein SELECT, INSERT, UPDATE oder DELETE. Für PROJ-2 ist das unschädlich. Ein späterer Admin- oder Cron-Zugriff, etwa in PROJ-3, bekäme aber `permission denied`.
- **`public.rls_auto_enable()`:** Die Funktion ist für `anon` und `authenticated` ausführbar. Bereits als PROJ-1 BUG-14 erfasst.
- **Aufgabe U1 in `tasks.md`:** Die Migration ist remote eingespielt, das Häkchen setzt der Nutzer selbst.

### Zusammenfassung
- **Akzeptanzkriterien:**
  - Bestanden auf Code-, Test- und Modulebene: 21 von 22
  - Fehlgeschlagen: 1 (AC-2, BUG-1)
  - Laufzeit mit Sitzung nicht geprüft: 12 (AC-1, 5, 6, 7, 10, 11, 12, 15, 17, 18, 19, 20)
- **Randfälle:** EC-1 bis EC-8 auf Code- und Garantieebene bestanden. EC-1 und EC-2 sind zur Laufzeit nicht geprüft.
- **Bugs:** 3 insgesamt, davon 0 kritisch, 0 hoch, 1 mittel, 2 niedrig. Offen 1, zurückgestellt 2 (Vorschlag).
- **Sicherheit:** 10 von 15 Prüfungen belegt, 5 NOT VERIFIED:
  - Zwei-Konten-Test
  - Rate Limiting (nicht implementiert)
  - Brute Force und Kontoaufzählung (nicht anwendbar)
  - Secrets in der Git-Historie (Hook-Sperre)
- **Produktionsreif:** **JA nach Fehlerlage** (0 kritisch, 0 hoch; Medium blockiert bei `quality: standard` nicht). Die Laufzeitkriterien hinter der Anmeldung sind durch die aufgezeichnete Prüfung des Nutzers vom 2026-12-09 belegt. Offen bleiben die oben genannten NOT-VERIFIED-Punkte.
- **Entscheidung des Nutzers (2026-12-09):** BUG-1 wird jetzt behoben, über `/refine PROJ-2` und danach `/build`. BUG-2 und BUG-3 bleiben Deferred. Weil sich damit der Vertrag von AC-2 ändert, bleibt PROJ-2 auf **In Review**; die Freigabe folgt mit der Nachprüfung nach dem Fix.
