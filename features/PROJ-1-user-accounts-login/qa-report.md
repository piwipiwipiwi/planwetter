# QA-Testergebnisse — PROJ-1 Benutzerkonto & Login

**Getestet:** 2026-12-08 (Nachprüfung; Erstlauf 2026-12-07)
**App-URL:** http://localhost:3000 (`probe.kind: http`, `next dev` 16.5.0)
**Tester:** QA Engineer (KI): Abnahme-, Security- und Regressions-Lane als unabhängige `qa-engineer`-Läufe, zusammengeführt vom QA-Owner. Dazu kommt eine aufgezeichnete Browserprüfung durch den Nutzer.
**Umfang:** Nachprüfung (`re-verification`), Diff `git diff --stat efdd242..HEAD`: Commits `d16a96c` (Fix BUG-1, BUG-2, BUG-4, BUG-5, BUG-6) und `3f83022` (U1–U8 abgehakt). Geänderte Produktionsdateien:
- `next.config.ts`
- `src/proxy.ts`
- `src/features/auth/auth.actions.ts`
- `src/features/auth/throttle.data.ts`
- `src/features/auth/components/LoginForm.tsx`
- `src/features/auth/components/SignupForm.tsx`
- `supabase/migrations/20261208090000_proj1_throttle_grants.sql`
- `supabase/migrations/20261208090100_proj1_signup_attempt_release.sql`

Der Diff berührt Auth, Proxy und Migrationen. Deshalb liefen alle drei Lanes in voller Breite.

> Legende:
> - `[x]` in diesem Lauf geprüft (mit Nachweis)
> - `[x] NUTZER` aus der aufgezeichneten Browserprüfung des Nutzers vom 2026-12-08
> - `[ ] BUG` als fehlerhaft nachgewiesen
> - `[!] NOT VERIFIED` in diesem Lauf nicht prüfbar (mit Grund)
> - `— unverändert seit 2026-12-07` übernommen, nicht neu ausgeführt

**Aufgezeichnete Browserprüfung (Nutzer, 2026-12-08, echter Browser gegen diese App):**

| Schritt | Ergebnis |
|---|---|
| Anmeldung → Übersicht | ✓ |
| Abmelden und Zurück-Taste (AC-17) | ✓ |
| Falsches Passwort (AC-10) | ✓ |
| Sperre nach 5 Fehlversuchen (AC-11) | ✓ |
| Registrierung → Übersicht (AC-1) | ✓ |
| Konto löschen (AC-22) | ✓, in der Datenbank lesend nachgeprüft: Konto und Profileintrag gelöscht |
| Registrierungslimit (AC-8) | ✓, im Betrieb gesehen |

**Testlauf (Owner, vor den Lanes):** `npm test` → 12 Dateien, 145 bestanden, 0 fehlgeschlagen (`/private/tmp/claude-501/s/120895847044/scratchpad/qa-suite.log`).

**Prüfdefinitionen nicht abgeschwächt:**
- `grep -rnE "\.(skip|only|todo)\(" src` → 0 Treffer.
- `package.json`, Vitest-, ESLint- und TS-Konfiguration sind im Diff unverändert.
- In den geänderten Tests wurden nur Mocks um `eventId` erweitert. Keine Assertion wurde entfernt.

**Gegenproben der Fix-Tests (Regressions-Lane):**
- `migrations.test.ts` ohne `…_throttle_grants.sql`: 3 rot, 2 grün; wiederhergestellt: 5 grün.
- `session.test.ts` mit `proxy.ts` aus `efdd242`: der BUG-4-Test wird rot; wiederhergestellt: 15 grün.

**Statische Prüfungen und Build (Diff berührt App-Code):**
- `npm run lint`: Exit 0.
- `npm run typecheck`: Exit 0.
- `npm run check:structure`: 107 Module, 0 Fehler.
- `npm run build`: Exit 0, 7/7 Seiten.

**Migrationen:** `npx supabase migration list --linked` → alle 4 Migrationen lokal = remote.

### Status der Akzeptanzkriterien

#### AC-1: Registrierung führt angemeldet in die Übersicht
- [x] NUTZER: Registrierung → Übersicht.
- [x] Blocker BUG-1 behoben: signUp mit ungültigem Turnstile-Token liefert `captcha_failed` statt EC-1 (curl auf die Server-Action, 0,19 s). Der Zählerschritt läuft durch, Supabase wird erreicht.

#### AC-2: Genau ein Profil pro Konto
- [x] NUTZER (indirekt): Registrierung → Übersicht mit Profil. Beim Löschen wurde der Profileintrag in der DB mitgelöscht.
- Garantie im Code — unverändert seit 2026-12-07: Trigger `…_proj1_profiles.sql:29-47`, PK = Konto-ID.

#### AC-3: Passwortlänge 8–72
- [x] signUp mit 7 Zeichen → „Das Passwort muss mindestens 8 Zeichen lang sein.“ (curl). Test `SignupForm.test.tsx` „AC-3“ grün. Obergrenze: Schema `auth.schema.ts:30-34`, vom Diff nicht berührt.

#### AC-4: Leere Felder / ungültige E-Mail
- [x] signIn mit `not-an-email` und leerem Passwort → beide Feldfehler (curl, 4 ms, ohne Zähler). signUp mit `kein-format` → E-Mail-Fehler. Test `LoginForm.test.tsx` „AC-4“ grün.

#### AC-5: Passwort anzeigen / verbergen
- [x] SSR-HTML von /login und /signup enthält `aria-label="Passwort anzeigen" aria-pressed="false"` (curl). Test `LoginForm.test.tsx` „AC-5“ grün (jsdom).
- [!] NOT VERIFIED — Klick im echten Browser (kein Browser in `/qa`, nicht Teil der Nutzerprüfung).

#### AC-6: Bereits registrierte Adresse
- [!] NOT VERIFIED (Laufzeit). Nicht Teil der Nutzerprüfung, per curl ohne Turnstile-Token nicht erreichbar.
- Code — unverändert seit 2026-12-07: `auth.rules.ts:98-100`, `SignupForm.tsx:64-70`, Test `SignupForm.test.tsx:45`.

#### AC-7: Bot-Prüfung fehlt oder schlägt fehl
- [x] Fehlendes Token: signIn mit `captchaToken:""` → AC-7-Feldmeldung, kein Netzwerkaufruf (curl, 3 ms).
- [x] Ungültiges Token: signIn und signUp → `formError {code:"captcha_failed"}` mit dem AC-7-Text (curl, 0,95 s bzw. 0,19 s). Der Code kommt von Supabase selbst, das CAPTCHA ist dort also aktiv (U3).
- [x] Zählt nicht als Fehlversuch: Anmeldung → `not_counted` (`auth.rules.ts:111-113`). Registrierung → Platz freigegeben (`auth.actions.ts:99`). Laufzeit-Indiz: Nach 2 signUp-Aufrufen mit gefälschtem Token kamen keine neuen `registrierung`-Einträge in `auth_throttle_events` dazu (lesende DB-Abfrage, Security-Lane).
- [!] NOT VERIFIED — Direktaufruf an PlanWetter vorbei. Der Anon-Key steht nur in `.env.local`.

#### AC-8: Registrierungslimit pro Quelle
- [x] NUTZER: Limit im Betrieb gesehen.
- [x] Code: `record_signup_attempt` → `limited` ab 5 Einträgen in 60 min (`20261208090100_…sql:30-42`), Advisory-Lock `:22`, `auth.actions.ts:72` → `signupLimitError()`. Test „AC-8“ grün.
- Nicht selbst provoziert, damit die Registrierung nicht für 60 min gesperrt wird.

#### AC-9: Anmeldung mit richtigen Daten
- [x] NUTZER: Anmeldung → Übersicht.
- [x] signIn erreicht den Zählerschritt und Supabase (`captcha_failed` statt EC-1, curl). Test „AC-9/AC-13“ grün.

#### AC-10: Gleiche Meldung bei unbekannter Adresse und falschem Passwort
- [x] NUTZER: Meldung bei falschem Passwort korrekt.
- Code — unverändert seit 2026-12-07: ein Text für beide Fälle, `auth.rules.ts:94-95,117-118`.
- [!] NOT VERIFIED — Gegenprobe mit unbekannter Adresse (nicht Teil der Nutzerprüfung).

#### AC-11: Sperre nach 5 Fehlversuchen pro Adresse
- [x] NUTZER: Sperre nach 5 Fehlversuchen.
- [x] Der Zähler-RPC ist jetzt erreichbar (BUG-1). Test „AC-11/AC-12: active lock …“ grün.

#### AC-12: Sperre nach 5 Fehlversuchen pro Quelle
- [!] NOT VERIFIED (getrennt von AC-11). Der Quellschlüssel ist fest `'local'` (`throttle.data.ts:15`), lokal ist die Sperre deshalb nicht von AC-11 unterscheidbar. Im Design akzeptiert, Ausnahme-Eintrag offen (BUG-9).

#### AC-13: Geschützte Seiten nur angemeldet
- [x] curl ohne Cookie:
  - `/dashboard` und `/dashboard/x` → 307 `/login`, 0× „Willkommen“.
  - Pfadvarianten `/./dashboard` und `/login/../dashboard` → 307.
  - Header `RSC: 1` und `x-middleware-subrequest` → 307.
  - `/DASHBOARD` und `/dashboard%2f` → 404.
- [x] Gefälschte Cookies (Müll, `alg:none`) → 307 `/login?notice=session-expired`.

#### AC-14: Angemeldet auf /login → Übersicht
- [x] NUTZER (indirekt): Anmeldung → Übersicht.
- [x] Code `proxy.ts:73-87`: Weiterleitung erst nach `getUser()`. Test `session.test.ts` (AC-14-Fall) grün.
- [!] NOT VERIFIED — Aufruf von /login mit bestehender Sitzung zur Laufzeit (keine Sitzung per curl).

#### AC-15: Startseite leitet weiter
- [x] Abgemeldet: `curl /` → 307 `/login`, auch mit Müll-Cookie.
- [!] NOT VERIFIED — angemeldeter Fall zur Laufzeit. Code `proxy.ts:67`, Test grün.

#### AC-16: Sitzung bleibt nach Browser-Neustart
- [!] NOT VERIFIED — kein Browser, nicht Teil der Nutzerprüfung.
- Code — unverändert seit 2026-12-07: Cookie-Lebensdauer 400 Tage, Erneuerung `proxy.ts:47`.

#### AC-17: Abmelden
- [x] NUTZER: Abmelden und Zurück-Taste.
- [x] `/login?notice=signed-out` enthält „Du wurdest abgemeldet“ (curl). Die Weiterleitung von `/dashboard` trägt `cache-control: private, no-store`.

#### AC-18: Abgelaufene Sitzung
- [x] Cookie-Pfad: `curl -L --max-redirs 5` mit Müll-Cookie auf `/dashboard` → genau 1 Weiterleitung, Ziel 200 `/login?notice=session-expired` mit Hinweistext. `/login` und `/signup` mit Müll- bzw. `alg:none`-Cookie → 200, keine Schleife.
- [x] Widerrufene, aber noch gültige Sitzung (BUG-4), nur über Code und Test geprüft:
  - `proxy.ts:78-86`: `getUser()`, bei Ablehnung `signOut({scope:'local'})`, Cookies gelöscht (`GoTrueClient.js:3476-3482`).
  - Test „BUG-4 (AC-18, EC-4)“ grün, gegen den alten Proxy rot.
- [!] NOT VERIFIED — der Widerrufsfall zur Laufzeit (keine widerrufene Sitzung herstellbar).

#### AC-19: Kopfzeile und Übersicht
- [x] NUTZER (indirekt): Übersicht nach Anmeldung und Registrierung erreicht, Abmelden und Konto löschen über die Kopfzeile ausgelöst.
- Einzeltexte — unverändert seit 2026-12-07: `AppHeader.tsx:22,27,41-43`, `dashboard/page.tsx:14-15`.

#### AC-20: Nutzer sieht nur das eigene Profil (RLS)
- [x] Gehostete DB (lesende Katalogabfrage, Security-Lane): RLS auf `profiles` aktiv. Genau eine Policy `profiles_select_own`, SELECT für `authenticated` mit `((SELECT auth.uid()) = id)`, keine Schreib-Policies.
- [!] NOT VERIFIED — Zugriff mit zwei Sitzungen zur Laufzeit.

#### AC-21: Abgemeldet keine Profildaten
- [x] `/dashboard` abgemeldet liefert nur die Weiterleitung (Body 6 Bytes). Gehostet: `anon` hat keine Tabellenrechte auf `profiles` (`has_table_privilege`).
- [!] NOT VERIFIED — REST-Abfrage mit Anon-Key (Key nur in `.env.local`).

#### AC-22: Konto löschen
- [x] NUTZER: Konto gelöscht. In der DB lesend nachgeprüft: Konto und Profileintrag sind weg.
- [x] `/login?notice=account-deleted` enthält „Dein Konto wurde gelöscht.“ (curl).

#### AC-23: Datenschutzhinweis erreichbar
- [x] `/privacy` → 200. Der Text nennt Supabase, Frankfurt, USA, Turnstile, 20/65 Minuten, einen Tag und „Konto löschen“. Footer-Link „Datenschutz“ im SSR-HTML von /login, /signup, /privacy und der 404-Seite (curl).

### Status der Randfälle

#### EC-1: Anmeldesystem nicht erreichbar
- [x] Tests grün: `auth.actions.test.ts` (Supabase nicht erreichbar, 10-s-Zeitlimit, Zähler-DB nicht erreichbar) und `LoginForm.test.tsx` „EC-1“ (Passwort geleert).
- [x] Der Formular-Fix ändert nur `method="post"`. Nach der Hydrierung verhindert `handleSubmit` den nativen Versand.
- [!] NOT VERIFIED — echter Ausfall zur Laufzeit. Siehe auch BUG-13.

#### EC-2: Doppelklick beim Absenden
- [x] Test `LoginForm.test.tsx` „EC-2“ grün (jsdom).
- [!] NOT VERIFIED — echter Doppelklick. Für die Registrierung gibt es weiterhin keinen eigenen EC-2-Test.

#### EC-3: Gleichzeitige Registrierung in zwei Tabs — unverändert seit 2026-12-07, nicht neu ausgeführt (Diff berührt Profil-Migration und `auth.rules.ts` nicht)
- Garantie: eindeutige E-Mail in `auth.users`, Profil-PK = Konto-ID.
- [!] NOT VERIFIED — Meldung im unterlegenen Tab.

#### EC-4: Abmelden in einem von zwei Tabs
- [x] Code: globales Abmelden `auth.actions.ts:143`, verbindliche Prüfung `session.ts:31-43`, Schleife beim Widerruf behoben (`proxy.ts:78-86`), Test „BUG-4“ grün.
- [!] NOT VERIFIED — zwei echte Sitzungen zur Laufzeit.

#### EC-5: Sperre endet nach 15 Minuten
- [!] NOT VERIFIED — der Ablauf der Sperre gehörte nicht zur Nutzerprüfung.
- Code — unverändert seit 2026-12-07: `…_auth_throttle.sql:66-84`. Der Cron-Aufräumjob `proj1-auth-throttle-cleanup` lief in den letzten 2 h 24-mal mit `succeeded` (lesende DB-Abfrage).

#### EC-6: Löschdialog abbrechen — unverändert seit 2026-12-07, nicht neu ausgeführt (Diff berührt den Dialog nicht)
- Tests `DeleteAccountDialog.test.tsx:39,46`, in der Suite dieses Laufs grün.

### Ergebnisse der Sicherheitsprüfung

Geladene Kontrollen aus `docs/kit/guides/security.md`: SEC-01 bis SEC-06, SEC-08. SEC-07 entfällt, weil es kein Modell gibt.

- [x] **Authentifizierung:** kein Zugriff ohne Anmeldung. Siehe AC-13; der neue Proxy-Zweig gibt nur Auth-Seiten frei, nie geschützte.
- [x] **Keine offene Weiterleitung:**
  - Mit `Host: evil.example` und `X-Forwarded-Host: evil.example` bleibt `location: /login`, also relativ.
  - `//evil.example/dashboard` bleibt auf demselben Host.
  - `redirectTo` setzt nur feste Pfade (`proxy.ts:56-65`).
- [x] **Rechte der neuen Migrationen (gehostet geprüft):**
  - Zählertabellen: `anon` und `authenticated` haben keine Rechte, `service_role` hat SELECT, INSERT, UPDATE und DELETE. Die Sequenz ist nur für `service_role`.
  - `record_signup_attempt` und `release_signup_attempt`: nur `service_role` darf sie ausführen, beide mit `search_path=""`.
- [x] **`release_signup_attempt` nicht missbrauchbar:**
  - Die ID kommt vom Server (`auth.actions.ts:73,99`).
  - Das DELETE trifft nur genau diese ID, nur `signup_source`/`registrierung` und nur Einträge unter 1 min (`…_signup_attempt_release.sql:62-66`).
- [!] **Autorisierung zur Laufzeit:** NOT VERIFIED (zwei Sitzungen bzw. Anon-Key nötig). Policies und Rechte sind gehostet belegt, siehe AC-20 und AC-21.
- [x] **CSRF:** signIn mit `Origin: https://evil.example` → 500 „Invalid Server Actions request.“, mit eigenem Origin → 200 (curl).
- [x] **Brute Force:**
  - NUTZER: Sperre nach 5 Fehlversuchen (AC-11) und Registrierungslimit (AC-8) im echten Browser gesehen.
  - Beobachtbar in diesem Lauf: Turnstile-Widget im Chunk, Supabase lehnt gefälschte Tokens ab, leeres Token wird ohne Netzaufruf abgewiesen.
- [x] **Zugangsdaten nicht in der URL:** Beide Formulare haben `method="post"` im SSR-Markup. Ein nativer POST vor der Hydrierung → 200, Zugangsdaten 0× in der Antwort und nicht in der URL. Siehe aber BUG-12.
- [x] **Sicherheits-Header** (curl) auf `/`, `/login`, `/signup`, `/privacy`, `/dashboard`, der 404-Seite, `/_next/static/…` und `/favicon.ico`:
  - `X-Frame-Options: DENY`
  - `Content-Security-Policy: frame-ancestors 'none'`
  - `X-Content-Type-Options: nosniff`
  - `Referrer-Policy: origin-when-cross-origin`
  - `Strict-Transport-Security`

  Alle 25 JS-Chunks von /login laden mit 200. Eine CSP für Skripte fehlt bewusst (`design.md`).
- [x] **Keine Geheimnisse im Client-Bundle:** `.next/static` und 29 ausgelieferte Chunks → 0 Treffer für JWT, `sb_secret_`, `sbp_`, `SERVICE_ROLE`, `service_role`, `supabase.co`. Einziger Treffer `0x4AAA…` ist der öffentliche Turnstile-Site-Key.
- [x] **Keine Geheimnisse in Git:** `git log -p --all` → 0 Treffer für JWT, `sbp_`, langes `0x4AAA…`, `PRIVATE KEY`.
- [!] **Muster `sb_secret_` in der Git-Historie:** NOT VERIFIED — Suche vom Leitplanken-Hook blockiert. Der Diff berührt keine Env-Datei.
- [x] **Keine sensiblen Daten in Antworten:** signIn antwortet nur `{ok, formError}`. Die neue Freigabe loggt nur Codes (`throttle.data.ts:103,105`). BUG-8 (Deferred) besteht weiter.
- [!] **Konto-Erkennung bei der Anmeldung:** NOT VERIFIED zur Laufzeit (ohne echtes CAPTCHA kein `invalid_credentials`). Im Code ein Text für beide Fälle.
- [!] **Rate Limiting auf gewöhnlichen Endpunkten:** NOT VERIFIED — nicht implementiert (optional fürs MVP).
- [x] **`[user]`-Aufgaben:** U1–U8 sind in `tasks.md` abgehakt (Sweep 0). U3 und U8 sind zusätzlich beobachtbar (siehe AC-7 und Migrationen).
- [!] **U1 und U4:** Einstellungen beim Anbieter, per curl nicht beobachtbar:
  - Supabase → Authentication → Sign In / Providers → Email: „Confirm email“ aus, Mindestlänge 8.
  - Supabase → Authentication → Rate Limits: Standardwerte.

  Die Nutzerprüfung (Registrierung führt ohne Bestätigungsmail direkt in die Übersicht) spricht für U1.

### E2E-Tests
- Lauf: 2026-12-09, `npx playwright test` (Playwright 1.65.2, Chrome for Testing 159 und WebKit/iPhone 13) gegen `npm run dev` und das gehostete Supabase-Projekt. Ergebnis: **4 von 4 bestanden**.
- Angemeldete Abläufe nutzen die Sitzung von Konto A. Der Nutzer erzeugt sie einmal selbst mit `npm run test:e2e:login` (normales Chrome, Anmeldung und Turnstile von Hand). Gespeichert wird sie in `tests/.auth/` (git-ignoriert). Fehlt die Sitzung, werden diese Abläufe übersprungen. Sie laufen nur in Chrome und nacheinander, weil sie dasselbe Konto ändern.
- [x] **AC-13, AC-15, AC-23** — Abgemeldet: `/dashboard` und `/` führen zu `/login`, „Datenschutz“ öffnet `/privacy` — `tests/PROJ-1-access-guard.spec.ts`, **bestanden** in Chrome (`public`) und Mobile Safari (`public-mobile`). Fehlschlag-Probe: Ziel `/impressum` statt `/privacy` → Abbruch in Zeile 20 mit Soll/Ist, danach zurückgesetzt.
- [x] **AC-19** — Kopfzeile mit „PlanWetter“, Konto-Menü und „Abmelden“ im angemeldeten Zustand — `tests/PROJ-2-signed-in-overview.spec.ts`, **bestanden** (`signed-in-overview`).
- Nicht als E2E abgedeckt: Registrierung, Anmeldung und Abmeldung selbst. Sie laufen über Turnstile, und eine Abmeldung würde die gespeicherte Sitzung beenden. Belegt sind sie durch die Unit-Tests und die aufgezeichnete Browserprüfung im QA-Lauf.

### Unit-Tests aus diesem Lauf
- Keine neuen. Der Fix hat je Fehlerklasse einen Test mitgebracht: `migrations.test.ts`, `security-headers.test.ts`, BUG-4 in `session.test.ts`, BUG-5 in `auth.actions.test.ts` und `throttle.data.test.ts`. Für `migrations.test.ts` und `session.test.ts` hat die Regressions-Lane in diesem Lauf die Gegenprobe gemacht (oben).
- [!] Gegenprobe zu `security-headers.test.ts`: NOT VERIFIED. Ein Zurücksetzen von `next.config.ts` hätte den laufenden Dev-Server des Nutzers neu gestartet. Die Header sind zur Laufzeit per curl belegt.

### In diesem Lauf nicht geprüft

- [!] **AC-6, AC-16, EC-5 (Laufzeit):** nicht Teil der Nutzerprüfung, per curl ohne Turnstile-Token nicht erreichbar.
- [!] **AC-10:** Gegenprobe mit unbekannter Adresse. **AC-12:** getrennt von AC-11 nicht unterscheidbar.
- [!] **AC-14, AC-15 und AC-18 (Laufzeitfälle mit echter bzw. widerrufener Sitzung), EC-4:** keine Sitzung per curl.
- [!] **AC-7 (Direktaufruf), AC-20/AC-21 (Laufzeit mit zwei Sitzungen bzw. Anon-Key):** Anon-Key nur in `.env.local`.
- [!] **AC-5, EC-2 im echten Browser; EC-3 echter Wettlauf; EC-1 echter Ausfall.**
- [!] **U1, U4:** Provider-Einstellungen, siehe Sicherheitsprüfung.
- [!] **Flags der Sitzungs-Cookies zur Laufzeit:** keine Sitzung. Code: BUG-10.
- [!] **Darstellung:** Chrome/Firefox/Safari, Layout bei 375/768/1440 px, Konsole und CSP-Verstöße. `/qa` läuft ohne Browser.
- [!] **Messungen aus „Quality and Failure Behavior“** (10 parallele Anfragen): nicht provoziert, um die App nutzbar zu halten.

### Gefundene Bugs

#### BUG-1: Zählerschritt scheitert — `service_role` fehlen die Tabellenrechte
- **Severity:** Critical
- **Status:** Closed (2026-12-08)
- **Class:** Tabellen, die nur über `service_role` genutzt werden, ohne ausdrückliche Rechte für `service_role`
- **Control / AC:** SEC-04; AC-1, AC-7, AC-8, AC-9, AC-11, AC-12
- **Sweep:** `grep -n "revoke all on table\|grant .* on table" supabase/migrations/*.sql`. Zu allen 3 `revoke` gibt es ein `grant` (`profiles` → `authenticated`; beide Zählertabellen → `service_role` in `20261208090000_…sql:6-7`), offen bleibt keins. Neu als Dauerprüfung: `src/lib/supabase/migrations.test.ts`.
- **Nachweis:** signIn und signUp mit ungültigem Token liefern `captcha_failed` statt EC-1. Gehostet `has_table_privilege`: `service_role` hat SELECT, INSERT, UPDATE und DELETE.

#### BUG-2: Login- und Registrierungsformular ohne `method="post"`
- **Severity:** High
- **Status:** Closed (2026-12-08)
- **Class:** Formulare mit Zugangsdaten ohne `method="post"` bzw. Server-Action-Ziel im SSR-Markup
- **Control / AC:** SEC-05; AC-1, AC-9
- **Sweep:** `for f in $(grep -rl '<form' src --include='*.tsx' | grep -v components/ui); do grep -q 'method="post"' "$f" || echo "$f"; done`. 1 Treffer, die erlaubte Ausnahme `AppHeader.tsx:40` (`action={signOut}`).
- **Nachweis:** Das SSR-Markup von /login und /signup enthält `method="post"`. Ein nativer POST legt keine Zugangsdaten in die URL.

#### BUG-3: `[user]`-Aufgaben U1–U8 nicht abgehakt
- **Severity:** High
- **Status:** Closed (2026-12-08, vom Nutzer erledigt, Commit `3f83022`)
- **Class:** Provider-Einstellungen auf dem Anmeldepfad nicht als erledigt bestätigt
- **Control / AC:** SEC-04; AC-1, AC-7, AC-8, AC-11, AC-12
- **Sweep:** `grep -cE '^- \[ \] U[0-9]+ \[user\]' features/PROJ-1-user-accounts-login/tasks.md` → 0.

#### BUG-4: Weiterleitungsschleife bei serverseitig widerrufener Sitzung
- **Severity:** Medium
- **Status:** Closed (2026-12-08; über Code und Test, Laufzeit nicht nachstellbar)
- **Class:** Schnelle Prüfung (`getClaims`) und verbindliche Prüfung (`getUser`) widersprechen sich; die Weiterleitungen pendeln
- **Control / AC:** SEC-03; AC-18, EC-4
- **Sweep:** `grep -rn "getClaims" src | grep -v .test.` → 2 Code-Treffer, beide jetzt erlaubte Ausnahmen:
  - `proxy.ts:47`: schnelle Prüfung, die Weiterleitung von den Auth-Seiten steht hinter `getUser()` in `proxy.ts:80-86`.
  - `app/page.tsx:8`: `/` → Übersicht endet über `requireUser` → `/login` → Proxy löscht Cookies.
- **Nachweis:** Test „BUG-4 (AC-18, EC-4)“ grün, gegen den alten `proxy.ts` rot (Gegenprobe der Regressions-Lane).

#### BUG-5: Missbrauchszähler vor der CAPTCHA-Prüfung mit globalem Schlüssel
- **Severity:** Medium
- **Status:** Closed (2026-12-08), mit benannten Ausnahmen
- **Class:** Missbrauchszähler mit globalem Schlüssel, die von nicht verifizierten Anfragen verbraucht werden
- **Control / AC:** SEC-04; AC-7, AC-8, AC-12
- **Sweep:** `grep -n "recordSignupAttempt()\|beginLoginAttempt(email)" src/features/auth/auth.actions.ts; grep -n "SOURCE_KEY = " src/features/auth/throttle.data.ts` → 3 Treffer, alle erlaubte Ausnahmen:
  - `auth.actions.ts:71`: Registrierung zählt vor dem CAPTCHA, gibt den Platz bei `captcha_failed` aber wieder frei (`:99` → `release_signup_attempt`).
  - `auth.actions.ts:112`: Anmeldung, `captcha_failed` → `not_counted`.
  - `throttle.data.ts:15`: fester Schlüssel `'local'`, im Design bewusst beibehalten. Der Ausnahme-Eintrag dafür fehlt noch, siehe BUG-9.
- **Nachweis:** Tests „BUG-5 …“ und „releaseSignupAttempt (BUG-5)“ grün. Nach 2 signUp-Aufrufen mit gefälschtem Token kamen keine neuen Zählereinträge dazu (lesende DB-Abfrage).
- **Restrisiko** (in `design.md` für die Anmeldung notiert; gilt laut Code auch für die Registrierung): Während der etwa 0,2 s Laufzeit belegen nicht verifizierte Anfragen kurz Plätze unter `local`. Wer dauerhaft 5 oder mehr parallel schickt, kann echte Registrierungen kurz mit der AC-8-Meldung abweisen. Das gehört in den Ausnahme-Eintrag von BUG-9.

#### BUG-6: Sicherheits-Header fehlen
- **Severity:** Medium
- **Status:** Closed (2026-12-08)
- **Class:** fehlende Browser-Sicherheitsheader
- **Control / AC:** SEC-06
- **Sweep:** `curl -sI http://localhost:3000/login | grep -ciE 'x-frame-options|content-security-policy|x-content-type-options|referrer-policy|strict-transport'` → 5. `grep -c headers next.config.ts` → 5.

#### BUG-7: Fehlercode wird beim Protokollieren verworfen — unverändert seit 2026-12-07
- **Severity:** Low · **Status:** Deferred
- **Class:** Fehlerdiagnose ohne Code
- **Sweep:** `grep -nE "console.error\('auth\.[a-z.]+', '(throttle|supabase)'\)" src/features/auth/*.ts`. Im Lauf vom 2026-12-07: 4 Treffer; in diesem Lauf nicht neu gezählt.

#### BUG-8: Dev-Server protokolliert E-Mail und Passwort im Klartext — unverändert seit 2026-12-07
- **Severity:** Low · **Status:** Deferred
- **Class:** Zugangsdaten in Logs durch Framework-Standardverhalten
- **Sweep:** none

#### BUG-9: Akzeptierte Abweichungen ohne SEC-08-Ausnahmeeintrag
- **Severity:** Low · **Status:** Deferred
- **Class:** akzeptierte Abweichung von einer Sicherheitskontrolle ohne Ausnahme-Eintrag
- **Control / AC:** SEC-04, SEC-08; AC-6, AC-12
- **Sweep:** `grep -rn "SEC-04" docs/decisions.md features/PROJ-1-user-accounts-login/design.md`. Im Lauf vom 2026-12-07: 0 Ausnahme-Einträge.
- **Ergänzt 2026-12-08:** In den Ausnahme-Eintrag gehört auch das Restrisiko von BUG-5 (kurz belegte Plätze unter `local`, jetzt auch bei der Registrierung).

#### BUG-10: Sitzungs-Cookies ohne `httpOnly` — unverändert seit 2026-12-07
- **Severity:** Low · **Status:** Deferred
- **Class:** Cookie-Optionen auf Bibliotheks-Standard
- **Sweep:** `grep -rn "cookieOptions" src`. Im Lauf vom 2026-12-07: 0 Treffer.

#### BUG-11: 404-Seite englisch
- **Severity:** Low · **Status:** Deferred
- **Class:** Standardseite des Frameworks nicht lokalisiert
- **Sweep:** `ls src/app/not-found.tsx`. Fehlt weiterhin (Regressions-Lane, 2026-12-08).

#### BUG-12: Absenden vor der Hydrierung verwirft die Eingabe ohne Meldung (neu)
- **Severity:** Low
- **Status:** Deferred (vorgeschlagen)
- **Class:** Formulare mit `method="post"`, aber ohne serverseitiges Ziel (kein `action`, kein Fallback ohne JavaScript)
- **Control / AC:** AC-1, AC-9 (Bedienbarkeit); SEC-05 ist erfüllt
- **Sweep:** `grep -rn 'method="post" onSubmit' src --include='*.tsx' | grep -v test | wc -l` → 2 (`LoginForm.tsx:58`, `SignupForm.tsx:59`)
- **Steps to Reproduce:**
  1. `curl -X POST http://localhost:3000/login -H 'Content-Type: application/x-www-form-urlencoded' --data 'email=dummy%40example.invalid&password=dummy-not-real'`
  2. Erwartet: Anmeldung oder eine verständliche Meldung
  3. Tatsächlich: 200 mit leerer Login-Seite. Keine Anmeldung, keine Meldung, die Eingabe ist weg.

  Betrifft nur, wer vor dem Laden des JavaScripts absendet.

#### BUG-13: Ausfall des Auth-Servers meldet angemeldete Nutzer auf /login und /signup lokal ab (neu)
- **Severity:** Low
- **Status:** Deferred (vorgeschlagen)
- **Class:** Ausfall des Auth-Servers wird wie eine abgelehnte Sitzung behandelt; `requireUser` unterscheidet dagegen (`session.ts:37-39`)
- **Control / AC:** SEC-03 (sichere Richtung); AC-14, EC-1
- **Sweep:** `grep -rn "scope: 'local'" src | grep -v .test.` → 1 (`proxy.ts:82`)
- **Steps to Reproduce (aus dem Code, nicht provoziert):**
  1. Angemeldet sein.
  2. Während eines Ausfalls des Auth-Servers `/login` öffnen.
  3. Erwartet: Weiterleitung zur Übersicht oder EC-1-Verhalten.
  4. Tatsächlich: `getUser` liefert `user: null` und `signOut({scope:'local'})` löscht die Cookies. Der Nutzer ist abgemeldet.

#### BUG-14: SECURITY-DEFINER-Funktion `public.rls_auto_enable()` für `anon` und `authenticated` ausführbar (neu)
- **Severity:** Low
- **Status:** Deferred (vorgeschlagen)
- **Class:** von der Plattform angelegte SECURITY-DEFINER-Funktion im exponierten Schema ohne entzogene Ausführungsrechte
- **Control / AC:** SEC-03
- **Sweep:** `npx supabase db advisors --linked --type security` → 2 WARN (`anon_…` und `authenticated_security_definer_function_executable`) für 1 Funktion
- **Herkunft:** nicht aus den Projektmigrationen (`grep -rn rls_auto_enable supabase/` → 0). Vermutlich stammt sie aus der Dashboard-Einstellung „RLS für neue Tabellen automatisch“.
- **Ausnutzbarkeit:** NOT VERIFIED. Die Funktion liefert `event_trigger` und ist in PostgreSQL voraussichtlich nicht direkt aufrufbar.

### Hinweise ohne Bug-Status
- `design.md` → „Offen für den Nutzer: Die beiden neuen Migrationen sind noch nicht im gehosteten Projekt“ ist veraltet: `migration list --linked` zeigt beide remote.
- Aus dem Code vermutet, nicht beobachtet: Mit `flowType: "pkce"` könnte `signUp` ein `…-auth-token-code-verifier`-Cookie setzen, das `hasSessionCookie` (`proxy.ts:19-21`) als Sitzung wertet. Die Nutzerprüfung (Registrierung → Übersicht) zeigte keinen Fehler.
- `X-Powered-By: Next.js` wird gesendet. HSTS wird auch über http://localhost gesendet; Browser ignorieren das dort, es ist also wirkungslos.
- Für PROJ-2/PROJ-3: `service_role` hat auf öffentlichen Tabellen aus den Plattform-Standardrechten nur TRUNCATE, REFERENCES und TRIGGER. SELECT, INSERT, UPDATE und DELETE müssen ausdrücklich vergeben werden; `migrations.test.ts` prüft das.

### Zusammenfassung
- **Akzeptanzkriterien:** 23 AC + 6 EC.
  - Kein Kriterium fehlgeschlagen.
  - Zur Laufzeit belegt (selbst oder durch die aufgezeichnete Nutzerprüfung): AC-1, AC-3, AC-4, AC-7, AC-8, AC-9, AC-10, AC-11, AC-13, AC-15 (abgemeldet), AC-17, AC-18 (Cookie-Pfad), AC-22, AC-23.
  - Nur indirekt oder über Code und Test: AC-2, AC-14, AC-19, AC-20, AC-21, EC-1, EC-4.
  - Ganz offen: AC-6, AC-12, AC-16, EC-5 (Laufzeit).
- **Bugs:** 14 gesamt. Geschlossen in diesem Lauf: BUG-1 bis BUG-6. Offen: 0. Deferred: 8 (BUG-7 bis BUG-14, alle Low; davon 3 neu: BUG-12, BUG-13, BUG-14).
- **Sicherheit:** 13 Prüfpunkte geprüft und bestanden, 6 NOT VERIFIED. Die 6 offenen Punkte: Autorisierung zur Laufzeit, `sb_secret_`-Suche in Git, Konto-Erkennung beim Login, Rate Limiting allgemein, U1/U4, Direktaufruf AC-7.
- **Produktionsreif:** JA — keine Critical/High-Bugs. Die Laufzeitkriterien hinter dem CAPTCHA sind durch die aufgezeichnete Browserprüfung des Nutzers vom 2026-12-08 belegt.

> „Produktionsreif: JA“ heißt nur: keine Critical/High-Bugs gefunden. Jeder NOT-VERIFIED-Punkt oben bleibt offen, vor allem AC-6, AC-12, AC-16, EC-5 und die Darstellung im Browser.
