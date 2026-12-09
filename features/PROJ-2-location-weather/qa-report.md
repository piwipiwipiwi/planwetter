# QA-Testergebnisse — PROJ-2 Ort & Wetterabruf

**Getestet:** 2026-12-09 (Lauf 2)
**App-URL:** http://localhost:3000 (`next dev`, `probe.kind: http`). Die Prüfer hatten keine angemeldete Sitzung und keinen Browser.
**Tester:** QA Engineer (KI). Drei unabhängige `qa-engineer`-Läufe (Akzeptanz, Sicherheit, Regression), die keinen Build-Kontext kannten. Zusammengeführt vom Owner.
**Umfang:** `full`. Der Vertrag hat sich über `/refine` geändert (AC-2 umformuliert, EC-9 neu). Deshalb ist das keine Nachprüfung in der Breite des Diffs, sondern eine Prüfung in voller Breite. Stand: Commit `89a40f2`.
- Diff seit dem letzten Bericht: `git diff --stat ff3d713..HEAD` umfasst 12 Dateien.
- Geänderte Produktionsdateien:
  - `src/features/weather/forecast.schema.ts`
  - `src/features/weather/forecast.rules.ts`
  - `src/features/weather/openmeteo.integration.ts`
  - `src/features/weather/components/LocationSearch.tsx`

> Legende:
> - `[x]` in diesem Lauf geprüft, mit Beleg
> - `[ ] BUG` als fehlerhaft belegt
> - `[!] NOT VERIFIED` in diesem Lauf nicht prüfbar, mit Grund

**Grundlagen dieses Laufs**
- **Suite-Lauf vor der Aufteilung:** `npm test` lief mit 25 Dateien, 304 Tests bestanden und 0 fehlgeschlagen. Protokoll: `/private/tmp/claude-501/s/967731447923/scratchpad/qa-suite.log`. Die Prüfdefinitionen sind nicht abgeschwächt:
  - `grep -rlE '\b(it|test|describe)\.(skip|only|todo)' src` → 0
  - Auf dem Branch wurden nur Testdateien ergänzt, keine geändert.
- **Einzelläufe der Lanes (Gegenproben):** `forecast.rules.test.ts` 16/16, `LocationSearch.test.tsx` 10/10, `forecast.schema.test.ts` 39/39, `weather.actions.test.ts` 16/16.
- **Live-Proben:** Die echten Repo-Module (`parseGeocoding`, `hitLabels`, `searchPlaces`, `fetchDailyForecast`) liefen gegen die Live-Daten von Open-Meteo, aus Probe-Dateien im Scratch-Ordner (Ausgaben `labels.out`, `live.out`, `probe2.out`). Im Repo wurde nichts geändert.
- **Grenze dieses Laufs:** Die drei Prüf-Lanes haben alles hinter der Anmeldung (`/dashboard`) nur über Code, Komponententests und Modulproben gesehen. Die Laufzeitprüfung mit Sitzung hat danach der Owner in Chrome nachgeholt, nachdem sich der Nutzer dort selbst angemeldet hatte. Testkonten auf dem gehosteten Projekt anzulegen war nicht erlaubt. Die aufgezeichnete Nutzerprüfung aus Lauf 1 (Stand `7434575`) ist unten als Altbeleg aufgeführt; sie wird nicht als Prüfung dieses Laufs gezählt.

### Status der Akzeptanzkriterien

#### AC-1: Leerzustand ohne Ort
- [x] „Noch kein Ort gespeichert.“ steht mit Suchfeld in `LocationWeatherSection.tsx:135-139`. Der Vorhersage-Abschnitt fehlt in diesem Zweig. Test `LocationWeatherSection.test.tsx:43` ist grün.
- [x] Zur Laufzeit (Chrome, Owner, siehe „Browserprüfung durch den Owner“): Nach dem Entfernen steht „Noch kein Ort gespeichert.“ mit Suchfeld, ohne Vorhersage, auch nach Neuladen.

#### AC-2: Trefferliste mit Name, Landkreis, Region, Land, höchstens 10 (geändert)
- [x] Zeilenaufbau in `forecast.rules.ts:93-103`: „Name — Landkreis, Region, Land“. Fehlende Teile entfallen samt Komma.
- [x] Landkreis in `forecast.schema.ts:30-38`:
  - Er kommt aus `admin3` bei `DE`, sonst aus `admin2`.
  - Er entfällt, wenn er dem Namen oder der Region gleicht, kein Text ist oder mehr als 200 Zeichen hat; der Treffer bleibt.
- [x] Höchstens 10 Treffer: `forecast.schema.ts:59`, `openmeteo.integration.ts:57`.
- [x] Live geprüft mit 55 Suchbegriffen, darunter Neukirchen, Lindenberg, Eck, Holz, Reith, Paris, Springfield und Santa Cruz. Nach `hitLabels` gibt es in keiner Liste eine doppelte Zeile: `grep -E "dupLines=[1-9]" labels.out` → 0.
- [x] Neukirchen live:
  - „Neukirchen — Kreis Nordfriesland, Schleswig-Holstein, Deutschland“
  - zwei Zeilen „… Kreis Ostholstein …“, unterschieden durch Koordinaten
  - Hessen, Erzgebirgskreis, Zwickau und Cham als eigene Zeilen
- [x] Komponente: `LocationSearch.tsx:40,113` rendert `hitLabels`. Test `LocationSearch.test.tsx` „Neukirchen“ prüft die exakten Zeilen.
- [ ] BUG-4 (Low): Die absolute Zusage „keine zwei Zeilen der Liste sind gleich“ gilt nicht, wenn auch die gerundeten Koordinaten übereinstimmen. Siehe unten.
- [x] Im Browser mit Sitzung (Chrome, Owner, siehe „Browserprüfung durch den Owner“) und durch den Nutzer: 10 verschiedene Zeilen, Koordinaten nur bei den zwei Ostholstein-Zeilen.

#### AC-3: Eingabe kürzer als 2 oder länger als 100 Zeichen
- [x] Die Regel steht in `location.schema.ts:14-18`. Der Server prüft erneut vor jedem Abruf (`weather.actions.ts:20-21`), die Feldmeldung kommt aus `LocationSearch.tsx:83`. Tests: `LocationSearch.test.tsx:72`, `location.schema.test.ts:11-31`.
- [x] Im Browser (Chrome, Owner, siehe „Browserprüfung durch den Owner“): Eingabe „a“ → Feldmeldung „Bitte gib mindestens 2 Zeichen ein.“, keine Anfrage.
- [x] Schema-Probe der Security-Lane: 101 Zeichen und `" a "` werden abgelehnt, ebenso ein Nicht-String.

#### AC-4: Kein Treffer
- [x] Im Browser (Chrome, Owner, siehe „Browserprüfung durch den Owner“): „xqzxqzxqz“ → „Kein Ort gefunden. Prüfe die Schreibweise.“, Leerzustand bleibt.
- [x] Live liefert `searchPlaces('xqzxqzxqz')` den Code `no_results` (`live.out`). Die Meldung steht in `forecast.rules.ts:25`, angezeigt wird sie in `LocationSearch.tsx:120-124`. Die Suche speichert nichts (`weather.actions.ts:17-26`).

#### AC-5: Treffer wählen speichert und ersetzt den Ort
- [x] Ablauf in `LocationWeatherSection.tsx:84-100`: Speichern, Ort aus der Serverantwort, Toast, `refresh()`.
- [x] Die Ortszeile bleibt „Region, Land“ ohne Landkreis (`SavedLocation.tsx:26-27`).
- [x] Tests: `LocationWeatherSection.test.tsx:64`, `LocationSearch.test.tsx` „AC-5“. Dieser Test prüft, dass „Kreis Ostholstein“ nach dem Speichern nur einmal vorkommt.
- [x] Mit Sitzung (Chrome, Owner, siehe „Browserprüfung durch den Owner“): Toast „Ort gespeichert“, Ortszeile „Schleswig-Holstein, Deutschland“ ohne Kreis und Koordinaten.

#### AC-6: Ort entfernen mit Bestätigung
- [x] `RemoveLocationDialog.tsx:28-56` → `remove()` in `LocationWeatherSection.tsx:102-118` → `deleteLocation` (`location.data.ts:59-71`), danach Leerzustand. Tests: `RemoveLocationDialog.test.tsx:18,39,72`, `LocationWeatherSection.test.tsx:91`.
- [x] Zur Laufzeit (Chrome, Owner, siehe „Browserprüfung durch den Owner“): Dialog „Ort entfernen?“; Abbrechen lässt den Ort stehen, Bestätigen zeigt Toast „Ort entfernt“ und den Leerzustand.

#### AC-7: Vorhersage laden mit Ladezustand
- [x] Anfangszustand `loading` (`LocationWeatherSection.tsx:33`), Abruf beim Mount (`:78-82`), Platzhalter `ForecastSkeleton.tsx`. Test `LocationWeatherSection.test.tsx:52`.
- [x] Zur Laufzeit (Chrome, Owner, siehe „Browserprüfung durch den Owner“): Beim Aktualisieren verschwindet die Vorhersage, ein Platzhalter (Skeleton) erscheint, neue Werte nach 332 ms (MutationObserver).

#### AC-8: Drei Tage mit fünf Werten und Einheiten
- [x] Live für Berlin über `fetchDailyForecast`: „Heute, Mi. 9.12.“, „Morgen, Do. 10.12.“ und „Übermorgen, Fr. 11.12.“, je fünf Werte (`ForecastView.tsx:28-48`).
- [ ] BUG-2 (Low, Deferred) erneut beobachtet: Live erscheint „-0 bis 6,6 °C“.

#### AC-9: „Heute“ in der Zeitzone des Orts
- [x] Live um 07:08 UTC: Honolulu zeigt „Heute, Di. 8.12.“, Kiritimati und Auckland zeigen „Heute, Mi. 9.12.“. Belege: `timezone=auto` (`openmeteo.integration.ts:78`) und Beschriftung nach Ortsdatum (`forecast.rules.ts:51-55`).

#### AC-10: Quelle, Lizenz, Abrufzeit
- [x] `ForecastView.tsx:52-67`: Links auf `https://open-meteo.com/` und `https://creativecommons.org/licenses/by/4.0/` mit `target=_blank` und `rel="noopener noreferrer"`, dazu „abgerufen um HH:MM“. Tests `ForecastView.test.tsx:31,46`.
- [x] Im Browser (Chrome, Owner, siehe „Browserprüfung durch den Owner“): beide Links per DOM geprüft, `target=_blank`, `rel="noopener noreferrer"`, „abgerufen um 08:45“ sichtbar.

#### AC-11: Aktualisieren
- [x] `refresh()` setzt `loading` und startet einen neuen Abruf (`LocationWeatherSection.tsx:72-75`). Die Abrufzeit setzt der Server (`forecast.server.ts:17`). Test `LocationWeatherSection.test.tsx:103`.
- [x] Zur Laufzeit (Chrome, Owner, siehe „Browserprüfung durch den Owner“): Aktualisieren lädt neu, Abrufzeit wechselt von 08:44 auf 08:45.

#### AC-12: Fehler oder Zeitüberschreitung beim Wetterdienst
- [x] Modulmessung in diesem Lauf:
  - Gegenstelle antwortet nie: `timeout` nach 10 003 ms.
  - Echter Socket mit 200-Kopf und hängendem Body: `timeout` nach 10 010 ms (`probe2.out`).
- [x] Die Meldung ist fest (`forecast.rules.ts:23`). Im Fehlerzustand gibt es keine Werte (`ForecastError.tsx`).
- [!] NOT VERIFIED: Ende-zu-Ende ab Klick. Vor der 10-s-Grenze laufen `requireUser()` und der Datenbankzugriff.

#### AC-13: Unvollständige oder ungültige Daten
- [x] Grundlage ist die echte Berlin-Antwort, live mutiert. Jede dieser Mutationen ergibt `ok: false`:
  - null, Text statt Zahl
  - Wahrscheinlichkeit 101 oder −1, Menge −0,1, Wind −1
  - Tiefst- über Höchsttemperatur, nur 2 Tage, kurze Reihe, fehlender Schlüssel, Datumslücke
- [x] Gleiche Tiefst- und Höchsttemperatur bleibt korrekt ok (`forecast.schema.ts:89-129`, `probe2.out`).

#### AC-14: Fehlgeschlagener erneuter Abruf ersetzt alte Werte
- [x] Es gibt nur einen Vorhersage-Zustand, `error` ersetzt `ok` (`LocationWeatherSection.tsx:20-24,59`). Test `LocationWeatherSection.test.tsx:103`.

#### AC-15: Fehler oder Zeitüberschreitung bei der Ortssuche
- [x] `searchPlaces` meldet `timeout` nach 10 003 ms. HTTP 429 und Netzfehler ergeben `unavailable` (`live.out`).
- [x] Meldung mit „Erneut versuchen“: `LocationSearch.tsx:126-135`. Der Ort bleibt unberührt, denn der Suchzustand ist lokal.
- [!] NOT VERIFIED: Ende-zu-Ende ab Klick.

#### AC-16: Erneut versuchen
- [x] Suche: `run(lastQuery)` (`LocationSearch.tsx:130`). Vorhersage: `onRetry={refresh}` (`LocationWeatherSection.tsx:146`). Tests: `LocationSearch.test.tsx:90`, `LocationWeatherSection.test.tsx:117`.

#### AC-17: Nutzer A sieht und ändert nur den eigenen Ort
- [x] Garantie in der Migration `20261209100000_proj2_saved_locations.sql`:
  - RLS aktiv (Z. 18)
  - `revoke all` von public, anon und authenticated, danach Grant nur an authenticated (Z. 22-23)
  - vier Policies, jeweils `(select auth.uid()) = user_id`; Insert und Update mit `with check` (Z. 25-40)
- [x] Datenzugriff nur über den Nutzer-Client (`location.data.ts:4`). `grep -rln 'supabase/admin' src/features/weather` → nur ein Testmock. Die Nutzer-ID kommt aus der Sitzung (`weather.actions.ts:30-32`).
- [x] Verhaltenstest mit zwei Konten (Chrome, 2026-12-09, 08:50–08:54). Konto B hat der Nutzer selbst angelegt; beide Anmeldungen hat er selbst eingetippt:
  - Konto B frisch angemeldet → „Noch kein Ort gespeichert.“, der Ort von Konto A (Neukirchen) ist nicht sichtbar.
  - Konto B speichert „Bad Tölz — Landkreis Bad Tölz-Wolfratshausen, Bayern, Deutschland“, nach Neuladen steht Bad Tölz.
  - Danach Konto A → weiterhin „Neukirchen / Schleswig-Holstein, Deutschland“, „abgerufen um 08:54“. Speichern von B hat den Ort von A weder gelesen noch überschrieben.
  - Kein Action-Aufruf nimmt eine Nutzer- oder Zeilen-ID vom Client an; ein gezielter Fremdzugriff ist über die Oberfläche daher nicht formulierbar. Der direkte REST-Zugriff bleibt bei AC-18 offen.

#### AC-18: Kein Zugriff ohne Anmeldung
- [x] `curl /dashboard`, `/dashboard/x` und `/` ohne Sitzung → 307 auf `/login`, auch bei 30 Anfragen in Folge.
- [x] Alle vier Server Actions (IDs aus `.next/dev/server/server-reference-manifest.json`) ohne Sitzung:
  - über `/dashboard` → 307 `/login`
  - über `/login` und `/privacy` → 200 mit leerem `{}`, ohne Daten
  - eine Fantasie-ID → 409
- [x] `requireUser()` ist jeweils die erste Anweisung (`weather.actions.ts:19,30,38,44`). Test `weather.actions.test.ts:28`. Sweep: 0 `'use server'`-Dateien ohne `requireUser`.
- [!] NOT VERIFIED: REST-Probe als `anon`. Anon-Key und URL stehen in keinem Client-Bundle, Env-Dateien sind gesperrt (SEC-01). Die Absicherung über `revoke … from anon` ist belegt.

#### AC-19: Kontolöschung entfernt den Ort
- [x] Löschkette: `saved_locations.user_id` → `profiles` mit `on delete cascade` (Migration Z. 7), `profiles.id` → `auth.users` mit `on delete cascade` (`20261207182322_proj1_profiles.sql:6`). Hartes Löschen in `src/features/auth/account.data.ts:9` (`deleteUser(id, false)`).
- [x] Löschung zur Laufzeit (Chrome, 2026-12-09, mit ausdrücklicher Freigabe des Nutzers): Konto B mit gespeichertem Ort Bad Tölz → Konto-Menü → „Konto löschen“ → „Konto endgültig löschen“. Danach `/login`; `/dashboard` leitet auf `/login`. Der Nutzer hat anschließend die Anmeldung mit Konto B versucht und „erledigt“ gemeldet (die genaue Fehlermeldung hat er nicht mitgeteilt). Konto A ist unberührt (Neukirchen, siehe AC-17).
- [!] NOT VERIFIED: dass die Zeile von Konto B in `saved_locations` tatsächlich fort ist. Ohne Datenbankzugriff nicht direkt sichtbar; belegt ist die Kaskade im Schema (oben).

#### AC-20: Keine Nutzerdaten an Open-Meteo
- [x] Mitgeschnittene URLs der Live-Probe (`live.out`):
  - Suche nur mit `name`, `count=10`, `language=de`, `format=json`
  - Vorhersage nur mit Koordinaten, `daily`, `timezone=auto`, `forecast_days=3` und den Einheiten
  - Header nur `accept`
- [x] `server-only` in `openmeteo.integration.ts:5`. Im Client-Bundle kommt `open-meteo` nur als Attributionslink vor, API-Hosts 0 Treffer.
- [x] Netzwerkprotokoll im Browser (Chrome, Owner, siehe „Browserprüfung durch den Owner“): Neuladen, Aktualisieren und Suche „Bad Tölz“ ergeben 34 Anfragen, alle an `localhost:3000` (GET-Assets, POST `/dashboard`); keine an Open-Meteo oder andere Hosts. Speicher: `localStorage`/`sessionStorage` leer.

#### AC-21: Datenminimierung
- [x] `locationSchema.safeParse({…, district, query, user_id, forecast})` behält nur `name, region, country, latitude, longitude` (`location.schema.ts:24`, Proben beider Lanes).
- [x] Der Landkreis wird nie gespeichert. Der Client schickt ihn zwar mit (`LocationWeatherSection.tsx:87`), der Server verwirft ihn aber. Die Tabelle hat keine weiteren Spalten (Migration Z. 6-13). Test `location.schema.test.ts` „district dropped“.

#### AC-22: Datenschutzseite
- [x] `curl /privacy` enthält: Felder und Zweck des Orts, „Suchbegriff und die Vorhersage werden nicht gespeichert“, Open-Meteo (Schweiz) mit Server-IP, bis zu 90 Tage, die Aufbewahrungsregel und „So entfernst du deinen Ort“.
- [x] `PrivacyNotice.test.tsx` ist im Suite-Lauf grün. Der Landkreis wird nicht gespeichert, die Seite muss sich daher nicht ändern.

### Status der Randfälle

- [x] **EC-1 (Doppelauslösung):** Sperren über `searching`, `saving` und `pending` (`LocationSearch.tsx:35,54,63,88,109`; `RemoveLocationDialog.tsx:30,50-51`). Tests sind grün. Im Browser (Chrome, Owner, siehe „Browserprüfung durch den Owner“): Doppelklick auf „Suchen“ → 1 POST; Doppelklick auf einen Treffer → 2 POST (1× Speichern, 1× Vorhersage), kein doppeltes Speichern.
- [x] **EC-2 (zwei Tabs):** Garantie `user_id` als Primärschlüssel plus Upsert `onConflict: 'user_id'` (`location.data.ts:46`). Zur Laufzeit (Chrome, Owner, siehe „Browserprüfung durch den Owner“): Tab 2 speichert Bad Tölz, danach Tab 1 Neukirchen; nach Neuladen zeigen beide Tabs nur Neukirchen.
- [x] **EC-3 (verspätete Antwort):** Abrufnummer `latestRequest` (`LocationWeatherSection.tsx:45,66,113`). Tests `:133,150`. Der Ort aus der Antwort wird statt eines Koordinatenvergleichs übernommen; diese Abweichung ist dokumentiert (`design.md:260`).
- [x] **EC-4 (Abruflimit):** HTTP 429 → `unavailable` (live gestubbt, `openmeteo.integration.ts:37`).
- [x] **EC-5 (Dialog abbrechen):** `RemoveLocationDialog.tsx:41,50`, Test `:27`. Zur Laufzeit (Chrome, Owner, siehe „Browserprüfung durch den Owner“): Abbrechen schließt den Dialog, der Ort bleibt.
- [x] **EC-6 (denselben Ort erneut):** Upsert auf dieselbe Zeile, Toast und Aktualisieren (`LocationWeatherSection.tsx:98-99`).
- [x] **EC-7 (Ort in anderem Tab entfernt):** `no_location` → Leerzustand (`forecast.server.ts:11`, `LocationWeatherSection.tsx:52-57`, Test `:163`). Zur Laufzeit (Chrome, Owner, siehe „Browserprüfung durch den Owner“): Ort in Tab 2 entfernt, in Tab 1 „Aktualisieren“ → Leerzustand.
- [x] **EC-8 (Sonderzeichen):**
  - Live gefunden: „Frankfurt (Oder)“, „L'Aquila“, „Bad Tölz“.
  - Kodiert gesendet: `Frankfurt+%28Oder%29`, `L%27Aquila`.
  - `<script>…` und `' OR 1=1 --` gehen kodiert hinaus und ergeben `no_results`.
  - Angezeigt wird nur Text, auch beim Landkreis: Ein Probe-Treffer mit `district: '<img … onerror=…>'` erzeugt kein Element (Security-Lane).
- [x] **EC-9 (neu, Koordinaten bei Gleichstand):**
  - Live bekommen nur die gleichen Zeilen Koordinaten. Neukirchen zeigt „54,32° N, 11,01° O“ und „54,22° N, 10,55° O“, wie im Beispiel der Spec. Ebenso bei Lindenberg, Au, Ried, Dorf, Eck und Holz (Dreier-Gleichstand), Reith und Santa Cruz.
  - Format: zwei Nachkommastellen, deutsches Komma, N/S und O/W ohne Vorzeichen (`forecast.rules.ts:81-87`). Tests `forecast.rules.test.ts:128,132` (Südwesten, −0,001 → „0,00° N“).
  - Restfall gleicher gerundeter Koordinaten: BUG-4.

#### Nicht dokumentierte Randfälle
- [ ] UEC-1: „-0“ in der Temperaturanzeige, weiterhin BUG-2 (Deferred).
- [!] UEC-2 NOT VERIFIED: Eine Suche direkt nach einem hängenden Abruf könnte die Meldung erst nach etwa 20 s zeigen, weil Server Actions nacheinander laufen. Messbar ist das nur mit Sitzung. Die betroffenen Dateien sind seit Lauf 1 unverändert.
- [x] UEC-3: 200-Kopf mit hängendem Body → `timeout` nach 10 010 ms bzw. 10 003 ms (in diesem Lauf neu gemessen).
- [x] UEC-4: Ein Datenbankfehler beim ersten Laden zeigt einen Fehler statt des Leerzustands (`LocationWeatherSection.tsx:128-134`, Test `:181`).
- [x] UEC-5 (neu, Beobachtung): Treffer ohne Land werden übersprungen, wie es `design.md:255` vorsieht. Live betroffen sind Saint-Martin (MF), Georgetown (SH), San Jose (MP) und Victoria (HK): 10 Rohtreffer, 9 angezeigt. Das ist kein Vertragsbruch; ein Rückgriff auf `country_code` wäre eine Produktentscheidung.

### Ergebnisse der Sicherheitsprüfung

Angewandte Kontrollen: SEC-01, -02, -03, -05, -06 und -08. SEC-04 entfällt, weil PROJ-2 keine Zugangsdaten prüft. SEC-07 entfällt, weil kein Modell beteiligt ist.

- [x] **Authentifizierung:** Seite und alle vier Actions ohne Sitzung geprüft (siehe AC-18). Absicherung im Code über `src/proxy.ts` und `requireUser()`.
- [x] **CSRF bei Server Actions:** POST mit `Origin: https://evil.example` und gültiger Action-ID wird abgelehnt (500, Origin-Prüfung von Next). Gleicher Origin ergibt 200.
- [x] **Autorisierung:** RLS, Grants und Policies in der Migration, dazu der Zwei-Konten-Test im Browser (siehe AC-17). Direkter REST-Zugriff als fremder Nutzer nicht geprüft.
- [x] **Eingabe Suchbegriff:** Schema-Probe: SQL- und HTML-Zeichenfolgen sind reine Daten, Weitergabe nur kodiert (`openmeteo.integration.ts:56`), fester Host, kein SSRF-Hebel. Datenbankzugriff nur parametrisiert.
- [x] **Neues Feld Landkreis:**
  - Nur als Text gerendert. Probe-Test mit `<img onerror>` → kein Element. `grep -rn dangerouslySetInnerHTML src` → 0.
  - Länge und Typ begrenzt (`DISTRICT_MAX = 200`, nur Strings, getrimmt). Probe mit 200/201 Zeichen und Objekt statt Text bestätigt das.
  - Wird nie gespeichert (siehe AC-21).
- [x] **Plausible Zahlen beim Speichern:** NaN, Infinity, `'1'` und 1e309 werden von `locationSchema` abgelehnt. Die Datenbank prüft zusätzlich mit CHECK.
- [!] **Rate Limiting:** NOT VERIFIED, nicht implementiert (laut Spec optional: „Kein eigenes Abruf-Limit“). 30 Aufrufe ohne Drosselung. Ein angemeldetes Konto könnte das gemeinsame Open-Meteo-Kontingent der Server-IP ausschöpfen; bei 1 bis 5 Testkonten akzeptiert.
- [!] **Brute Force und Kontoaufzählung:** nicht anwendbar, gehört zu PROJ-1.
- [x] **Keine Secrets im Client-Bundle:** `grep -rlE 'sb_secret_|SERVICE_ROLE|service_role' .next/static .next/dev/static` → 0. Supabase-URL und Anon-Key stehen in keinem Bundle. Der Service-Role-Key wird nur in `src/lib/supabase/admin.ts` gelesen (`server-only`).
- [!] **Secrets in der Git-Historie:** NOT VERIFIED. `git log -p` mit Key-Mustern und `git ls-files | grep .env` wurden vom Hook „Leitplanke: Zugangsdaten bleiben unsichtbar“ blockiert und nicht umgangen (SEC-01).
- [x] **Sensible Daten in Antworten:** Ergebnistypen ohne `user_id` und E-Mail (`forecast.rules.ts:10-20`). `COLUMNS` schließt `user_id` aus (`location.data.ts:9`). Logs enthalten nur Dienst und Code.
- [x] **Keine Daten in der URL:** einziges Formular mit `method="post"` und `handleSubmit` (`LocationSearch.tsx:69-71`). Sweep: 1 von 1.
- [x] **Browser-Header:** `X-Frame-Options: DENY`, `frame-ancestors 'none'`, `nosniff`, `Referrer-Policy` und HSTS auf `/login` und auf den 307-Antworten von `/dashboard`.

### Regression (PROJ-1)
- [x] **Geänderte gemeinsame Dateien:** `git diff --stat main...HEAD` zeigt außerhalb von PROJ-2 nur `dashboard/page.tsx` und `PrivacyNotice.tsx`. Auth, Proxy, Layouts, `src/lib`, `src/components` und `package.json` sind unverändert.
- [x] **AC-13/15 (geschützt → Anmeldung):** `/`, `/dashboard` und `/dashboard?x=1` → 307 `/login`. Gefälschtes Cookie → `/login?notice=session-expired`.
- [x] **Anmelde- und Registrierungsseite:** 200, Felder vorhanden, `method="post"`, Turnstile im Markup, keine Kopfzeile.
- [x] **AC-17/18/22 (Hinweise auf `/login`):** Alle drei Hinweistexte stehen im HTML.
- [x] **AC-23 (Datenschutz ohne Anmeldung):** `/privacy` 200. Alle PROJ-1-Inhalte sind vorhanden, PROJ-2 ergänzt nur.
- [x] **Fußzeile, Sicherheits-Header, 404:** Fußzeilenlink auf allen öffentlichen Seiten, Header unverändert, `/nonexistent-xyz` → 404.
- [x] **AC-19 (Übersicht):** Test `src/app/(app)/dashboard/page.test.tsx` grün. PROJ-2 legt keine zweite Kopfzeile, Navigation oder h1 an: `grep` in `src/features/weather` → 0. Zur Laufzeit (Chrome, Owner, siehe „Browserprüfung durch den Owner“): genau 1 `header`, 1 `h1` („Übersicht“), 0 `nav`.
- [x] **AC-22 (Kontolöschung):** Kaskade auf die neue Tabelle belegt (siehe AC-19 oben).
- [x] **Suites:** 304/304. Alle 11 PROJ-1-Testdateien liefen mit.
- [x] Anmeldung (durch den Nutzer), Abmelden und Zurück-Taste (Chrome, Owner, siehe „Browserprüfung durch den Owner“): Abmelden → `/login`; Zurück bleibt auf `/login`; direkter Aufruf `/dashboard` → `/login`.
- [!] NOT VERIFIED: Registrierung durch den Owner (keine Kontoanlage erlaubt). Der Nutzer hat Konto B selbst angelegt und damit angemeldet; über welchen Weg, ist nicht protokolliert. Code auf diesem Branch unverändert.

### In dieser QA geschriebene Tests
- Keine neuen Tests. Die reine Logik des Fixes (`hitLabels`, `formatCoordinates`, Landkreis-Regel in `parseGeocoding`) hat `/build` bereits mit Gegenprobe abgedeckt (`forecast.rules.test.ts`, `forecast.schema.test.ts`, `location.schema.test.ts`, `LocationSearch.test.tsx`). Die Lanes haben diese Dateien einzeln gegengeprüft.
- Den einzigen neuen Befund (BUG-4) hält bewusst der bestehende Test `forecast.rules.test.ts:118-124` fest. Ein QA-Test dagegen würde nur die offene Spezifikationsfrage festschreiben.

### Aufgezeichnete Prüfung durch den Nutzer
**Lauf 1 (2026-12-09, Stand `7434575`), Altbeleg, in diesem Lauf nicht wiederholt.** Der Nutzer hat 12 Schritte angemeldet im Browser durchgespielt (AC-1, 3, 4, 5, 6, 7, 8, 9, 10, 11, 22, EC-2, EC-5, mobile Ansicht). Die dafür zuständigen Dateien (`LocationWeatherSection.tsx`, `weather.actions.ts`, `location.data.ts`, `ForecastView.tsx`, `RemoveLocationDialog.tsx`) sind seit diesem Stand unverändert. Neu sind nur die Trefferzeilen.

**Lauf 2 (2026-12-09, Stand `89a40f2`):** Der Nutzer hat die beiden Prüfschritte angemeldet in seinem eigenen Browser durchgeführt und als erfolgreich gemeldet. Die Browser-Ansicht der Claude-Desktop-App ließ die Anmeldung nicht zu, weil die Cloudflare-Turnstile-Prüfung dort scheiterte; sie wurde nicht umgangen.
- [x] AC-2 / EC-9: Bei der Suche nach „Neukirchen“ ist jede Zeile unterscheidbar und nennt den Kreis. Nur die zwei Zeilen „Kreis Ostholstein“ tragen zusätzlich Koordinaten.
- [x] AC-5: Nach Wahl eines Ostholstein-Treffers erscheinen „Ort gespeichert“ und die Vorhersage. Die Ortszeile zeigt „Schleswig-Holstein, Deutschland“, ohne Kreis und ohne Koordinaten.

**Lauf 2, Browserprüfung durch den Owner (2026-12-09, 08:38–08:39, Chrome über „Claude in Chrome“).** Der Nutzer hat sich selbst in Chrome angemeldet; die Zugangsdaten hat der Owner nicht gesehen. Danach hat der Owner die Schritte selbst ausgeführt und den Seitentext ausgelesen:
- [x] AC-2 / EC-9: „Ort ändern“, Suche „Neukirchen“. Es erscheinen 10 Zeilen, alle verschieden, jede mit Landkreis bzw. Bezirk. Nur die beiden Zeilen „Neukirchen — Kreis Ostholstein, Schleswig-Holstein, Deutschland“ tragen „· 54,32° N, 11,01° O“ bzw. „· 54,22° N, 10,55° O“. Übrige Zeilen ohne Koordinaten, z. B. „Neukirchen — Kreis Nordfriesland, …“ und „Neukirchen am Großvenediger — Politischer Bezirk Zell am See, Land Salzburg, Österreich“.
- [x] AC-5: Klick auf den Treffer „54,22° N, 10,55° O“ zeigt den Toast „Ort gespeichert“. Die Liste schließt sich. Die Ortszeile lautet „Neukirchen / Schleswig-Holstein, Deutschland“, ohne Kreis und ohne Koordinaten. Die Vorhersage wird neu geladen („abgerufen um 08:39“) und hat andere Werte als für den vorherigen Ort.
- [x] AC-7 / AC-8 / AC-10 nebenbei: drei Tage mit je fünf Werten, Quelle, Lizenz und Abrufzeit sichtbar.

**Weitere Laufzeitprüfungen des Owners (2026-12-09, 08:44–08:50, gleiche Sitzung in Chrome).** Reihenfolge: AC-10/Shell per DOM, AC-11/AC-7 Aktualisieren, EC-5 Abbrechen, AC-6 Entfernen, AC-1 Leerzustand (auch nach Neuladen), AC-3, AC-4, EC-1 Doppelklicks, Wiederherstellen des Orts, EC-7 und EC-2 mit zweitem Tab, AC-20 Netzwerk, Responsive, PROJ-1 Abmelden/Zurück. Ergebnisse stehen bei den jeweiligen AC/EC. Am Ende ist wieder „Neukirchen, Kreis Ostholstein (54,22° N, 10,55° O)“ gespeichert, der Nutzer ist in Chrome abgemeldet.
- [x] Responsive (Chrome, Fenster 375×812, 768×1024, 1440×900, Screenshots angesehen): Bei 375 px stapeln sich Ortszeile, Knöpfe, Suchfeld und Tageskarten untereinander, Trefferzeile bricht um, nichts läuft über. Bei 768 und 1440 px drei Tageskarten nebeneinander, Suchfeld mit Knöpfen in einer Zeile.

### E2E-Tests
- Lauf: 2026-12-09, `npx playwright test` (Playwright 1.65.2, Chrome for Testing 159 und WebKit/iPhone 13) gegen `npm run dev` und das gehostete Supabase-Projekt. Ergebnis: **4 von 4 bestanden**.
- Angemeldete Abläufe nutzen die Sitzung von Konto A. Der Nutzer erzeugt sie einmal selbst mit `npm run test:e2e:login` (normales Chrome, Anmeldung und Turnstile von Hand). Gespeichert wird sie in `tests/.auth/` (git-ignoriert). Fehlt die Sitzung, werden diese Abläufe übersprungen. Sie laufen nur in Chrome und nacheinander, weil sie dasselbe Konto ändern.
- [x] **AC-7, AC-8, AC-10** — Angemeldet: gespeicherter Ort, genau drei Vorhersagetage mit Temperatur, Niederschlag und Wind, Quelle mit Links „Open-Meteo.com“ und „CC BY 4.0“ sowie „abgerufen um HH:MM“ — `tests/PROJ-2-signed-in-overview.spec.ts`, **bestanden** (`signed-in-overview`). Fehlschlag-Probe: vier statt drei Tage erwartet → Abbruch in Zeile 24 („Expected: 4, Received: 3“), danach zurückgesetzt.
- Nicht als E2E abgedeckt: Ortssuche und Ort ändern/entfernen. Sie würden den gespeicherten Ort des Testkontos verändern, belegt sind sie durch die Unit-Tests und den QA-Lauf.

### In diesem Lauf nicht geprüft
- [!] **AC-12 / AC-15 ab Klick, UEC-2:** nur auf Modulebene gemessen. Einen hängenden Wetterdienst im laufenden System zu erzeugen hätte einen Eingriff in Server oder Netz gebraucht.
- [!] **Datenbank und Konto:**
  - AC-18: REST-Probe als `anon` bzw. als fremder Nutzer (Anon-Key gesperrt, SEC-01)
  - AC-19: Löschung der Zeile in der Datenbank direkt nachsehen (kein Datenbankzugriff); die Löschung selbst lief im Browser
  - Die Garantien sind jeweils im Code belegt.
- [!] **Migration remote:** In diesem Lauf nicht erneut geprüft (kein Datenbankzugriff). In Lauf 1 war sie remote eingespielt (`supabase migration list --linked`). Seitdem hat sich am Schema nichts geändert. Die Laufzeitprüfungen in Chrome (Speichern, Entfernen, zwei Tabs) laufen gegen diese Tabelle.
- [!] **Browser:** nur Chrome geprüft. Firefox und Safari nicht.
- [!] **Sicherheit:**
  - Secrets in der Git-Historie: Hook-Sperre
  - Rate Limiting: nicht implementiert, optional
- [!] **Registrierung (PROJ-1-Regression):** keine Kontoanlage erlaubt.
- [!] **Lint, Typecheck, Produktions-Build:** nicht Teil von QA. `/build` hat sie im Abschluss mit `npm run check` grün gemeldet (Commit `89a40f2`).

### Gefundene Bugs

#### BUG-1: Gleichnamige Orte in der Trefferliste nicht unterscheidbar
- **Schweregrad:** Medium
- **Status:** Closed (2026-12-09, Lauf 2)
- **Fehlerart:** Die Trefferanzeige hatte kein eindeutiges Unterscheidungsmerkmal.
- **Kontrolle / AC:** AC-2, EC-9
- **Sweep (neu ausgeführt):** `grep -rn "placeDetail(" src --include=*.tsx | grep -v test` → 1 Treffer, `SavedLocation.tsx:27`. Das ist die vorgesehene Ausnahme: die Ortszeile nach dem Speichern, AC-5.
- **Beleg:** `LocationSearch.tsx` nutzt `hitLabels`. In 55 Live-Suchen gibt es keine doppelte Zeile, Neukirchen ist vollständig unterscheidbar.

#### BUG-2: Temperaturanzeige „-0“
- **Schweregrad:** Low
- **Status:** Deferred (vom Nutzer bestätigt 2026-12-09)
- **Fehlerart:** Das Zahlenformat normalisiert weder die negative Null noch Werte, die auf Null gerundet werden.
- **Kontrolle / AC:** AC-8
- **Sweep:** `grep -rn "new Intl.NumberFormat" src --include=*.ts --include=*.tsx | grep -v test` → 3 Treffer:
  - `forecast.rules.ts:57`, `:58`: betroffen
  - `:78`: neues Koordinatenformat, durch `Math.abs` in `:83` geschützt, also nicht betroffen
- **Reproduktion:** Ort Berlin bei einer Tiefsttemperatur von −0,0 °C. Live am 2026-12-09 kam „-0 bis 6,6 °C“, erwartet ist „0 bis 6,6 °C“.

#### BUG-3: Ortsfelder akzeptieren NUL-Zeichen, die Postgres ablehnt
- **Schweregrad:** Low
- **Status:** Deferred (vom Nutzer bestätigt 2026-12-09)
- **Fehlerart:** Die Server-Validierung lässt Werte zu, die die Datenbankspalte ablehnt.
- **Kontrolle / AC:** SEC-02, AC-5
- **Sweep:** `grep -n "string()" src/features/weather/location.schema.ts` → unverändert 3 Treffer (Z. 25, 28, 33). Die Datei ist im Diff nicht geändert.
- **Reproduktion:** Siehe Lauf 1: `saveSelectedLocation({ name: "A\u0000B", … })` liefert `storage_failed` statt `invalid_input`. Betrifft nur das eigene Konto und ist sauber abgefangen.

#### BUG-4: AC-2 verspricht eindeutige Zeilen, bei gleichen gerundeten Koordinaten bleiben sie gleich
- **Schweregrad:** Low
- **Status:** Deferred (vom Nutzer bestätigt 2026-12-09)
- **Fehlerart:** Eine absolute Zusage der Spec („keine zwei Zeilen der Liste sind gleich“) ist im Design als Ausnahme aufgeweicht (`design.md:155,264`), ohne dass die Spec nachgezogen wurde. EC-9 regelt den Restfall nicht.
- **Kontrolle / AC:** AC-2, EC-9
- **Sweep:** `grep -rn "count.get(line)" src --include=*.ts | grep -v test` → 2 Treffer in einer Funktion (`forecast.rules.ts:99`, `:101`).
- **Reproduktion:** `hitLabels([place(), place({ latitude: 54.3199, longitude: 11.0149 })])` liefert zweimal „Neukirchen — Kreis Ostholstein, Schleswig-Holstein, Deutschland · 54,32° N, 11,01° O“. Festgeschrieben durch den Test `forecast.rules.test.ts:118-124`.
- **Wirkung:** In 55 Live-Suchen nicht aufgetreten. Solche Orte liegen höchstens etwa 1 km auseinander und hätten praktisch dieselbe Vorhersage.
- **Lösungsweg:** Am einfachsten AC-2 per `/refine` anpassen, also den Restfall ausdrücklich zulassen. Alternativ einen weiteren Unterscheider einführen.

#### BUG-5: Ergebnistyp der Suche kennt das Feld Landkreis nicht
- **Schweregrad:** Low
- **Status:** Deferred (vom Nutzer bestätigt 2026-12-09)
- **Fehlerart:** Der Typ ist enger deklariert, als die Daten zur Laufzeit sind. `SearchResult` in `forecast.rules.ts:17` ist als `hits: SavedLocation[]` typisiert, die Treffer tragen aber zusätzlich `district` (`SearchHit`).
- **Kontrolle / AC:** AC-2 (Wartbarkeit). Ohne Sicherheitsfolge, weil der Server beim Speichern alle Zusatzfelder verwirft (AC-21).
- **Sweep:** `grep -rn "hits: SavedLocation\[\]" src --include=*.ts | grep -v test` → 1 Treffer (`forecast.rules.ts:17`).
- **Reproduktion:** Den Typ lesen. Der Typecheck ist grün, weil `SearchHit` zu `SavedLocation` zuweisbar ist. Wer `result.hits[i].district` liest, bekommt einen Typfehler, obwohl der Wert existiert.

### Auch bemerkt (außerhalb des Umfangs, nicht als Bug geführt)
- **Aufgabe U1 in `tasks.md`:** noch ohne Häkchen. Die Migration war in Lauf 1 remote eingespielt; das Häkchen setzt der Nutzer selbst.
- **`migrations.test.ts`** nennt `public.saved_locations` nicht ausdrücklich, erfasst die Tabelle aber dynamisch über das Regex.
- **Doppelte Anmeldeprüfung** (`requireUser()` in Layout und Seite) und **`public.rls_auto_enable()`** (PROJ-1 BUG-14): unverändert aus Lauf 1.

### Zusammenfassung
- **Akzeptanzkriterien:**
  - 22 von 22 auf Code-, Test- und Modulebene bestanden. AC-2 bestanden, mit der Einschränkung BUG-4 (Low).
  - AC-2 und EC-9 sind zusätzlich mit Live-Daten geprüft.
  - Zur Laufzeit mit Sitzung in Chrome geprüft: AC-1 bis AC-8, AC-10, AC-11, AC-20. Mit zwei Konten: AC-17 und AC-19 (Konto B gelöscht). Nicht zur Laufzeit: AC-12/15 ab Klick, AC-18 (REST), die Datenbankzeile nach AC-19.
- **Randfälle:** EC-1 bis EC-9 bestanden. EC-1, EC-2, EC-5 und EC-7 zusätzlich zur Laufzeit in Chrome.
- **Bugs:** 5 insgesamt, davon 0 kritisch, 0 hoch, 1 mittel und 4 niedrig.
  - Geschlossen: BUG-1
  - Deferred: BUG-2, BUG-3
  - Neu, Deferred (vom Nutzer bestätigt): BUG-4, BUG-5
- **Sicherheit:** 12 von 15 Prüfungen belegt. 3 NOT VERIFIED:
  - Rate Limiting (nicht implementiert)
  - Brute Force und Kontoaufzählung (nicht anwendbar)
  - Secrets in der Git-Historie (Hook-Sperre)
- **Produktionsreif:** **JA** (0 kritisch, 0 hoch, kein Bug Open). Die geänderte Trefferliste (AC-2, EC-9) und das Speichern (AC-5) sind im Browser mit Sitzung belegt: vom Nutzer und vom Owner in Chrome. Dazu kommen die übrigen Laufzeitprüfungen des Owners in Chrome. Offen bleiben die unter „In diesem Lauf nicht geprüft“ genannten Punkte.
