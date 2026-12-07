# QA-Testergebnisse — PROJ-1 Benutzerkonto & Login

**Getestet:** 2026-12-07
**App-URL:** http://localhost:3000 (`probe.kind: http`, `next dev` 16.5.0)
**Tester:** QA Engineer (KI) — Abnahme-, Security- und Regressions-Lane als unabhängige `qa-engineer`-Läufe, zusammengeführt vom QA-Owner
**Umfang:** `full` (erster `/qa`-Lauf für PROJ-1)

> Legende: `[x]` in diesem Lauf geprüft (mit Nachweis) · `[ ] BUG` als fehlerhaft nachgewiesen · `[!] NOT VERIFIED` in diesem Lauf nicht prüfbar (mit Grund)

> **Wichtigster Befund:** Registrierung und Anmeldung über die App scheitern derzeit immer im Zählerschritt (BUG-1). Die Datenbank meldet `42501 permission denied for table auth_throttle_events`. Deshalb und weil echte Turnstile-Tokens per curl nicht erzeugbar sind, konnte in diesem Lauf **kein Konto und keine Sitzung** hergestellt werden. Alle Kriterien, die eine Anmeldung brauchen, sind `[!] NOT VERIFIED` und werden nach dem Fix in einer aufgezeichneten Browserprüfung mit dem Nutzer nachgeholt.

**Testlauf (Owner, vor den Lanes):** `npm test` → 9 Dateien, 131 bestanden, 0 fehlgeschlagen (`/private/tmp/claude-501/s/147391800969/scratchpad/qa-suite.log`). Danach neu: `src/features/auth/components/AuthNotice.test.tsx` → 3 bestanden; Gegenprobe: mit gebrochenem `AuthNotice.tsx` 1 rot, nach Wiederherstellen 3 grün.

### Status der Akzeptanzkriterien

#### AC-1: Registrierung führt angemeldet in die Übersicht
- [ ] BUG: signUp endet immer mit der EC-1-Meldung; Log `auth.signup.unavailable "throttle"` (`auth.actions.ts:65-69`). Ursache: BUG-1.

#### AC-2: Genau ein Profil pro Konto
- [!] NOT VERIFIED — kein Konto herstellbar (BUG-1, CAPTCHA). Garantie im Code gelesen: Trigger `…_proj1_profiles.sql:29-47`, PK = Konto-ID mit cascade `:6`, nur `id` und `created_at`.

#### AC-3: Passwortlänge 8–72
- [x] Server: 7 Zeichen → Feldfehler „…mindestens 8 Zeichen…“, 73 Zeichen → „…höchstens 72 Zeichen…“ (curl auf die signUp-Action); Client sendet nichts: `SignupForm.test.tsx:38`; Schema `auth.schema.ts:30-34`.

#### AC-4: Leere Felder / ungültige E-Mail
- [x] Server: leere Felder → Feldfehler je Feld, `not-an-email` → „Bitte gib eine gültige E-Mail-Adresse ein.“ (curl signUp und signIn); Client: `LoginForm.test.tsx:43`; Anzeige unter dem Feld `LoginForm.tsx:73,86`.

#### AC-5: Passwort anzeigen / verbergen
- [x] SSR-HTML von /login und /signup enthält `aria-label="Passwort anzeigen" aria-pressed="false"`; Umschalten: `LoginForm.test.tsx:116` (jsdom), Komponente `PasswordInput.tsx:10-24`.
- [!] NOT VERIFIED — Verhalten im echten Browser (kein Browser in `/qa`).

#### AC-6: Bereits registrierte Adresse
- [!] NOT VERIFIED (Laufzeit) — kein Konto herstellbar. Code gelesen: trim + lowercase `auth.schema.ts:23-24`; `user_already_exists`/`email_exists` → neutraler Text `auth.rules.ts:98-100`; Link „Zur Anmeldung“ `SignupForm.tsx:64-70`; Test `SignupForm.test.tsx:45`.

#### AC-7: Bot-Prüfung fehlt oder schlägt fehl
- [x] Fehlendes Token: signIn mit `captchaToken:""` → AC-7-Feldmeldung, kein Netzwerkaufruf (curl, 4 ms).
- [ ] BUG: Ungültiges Token → EC-1-Meldung statt AC-7-Meldung (22/22 seriell, 20/20 parallel). Ursache: BUG-1, der Zählerschritt scheitert vor der CAPTCHA-Prüfung.
- [!] NOT VERIFIED — Direktaufruf an PlanWetter vorbei (`/auth/v1/token`, `/auth/v1/signup` ohne Token muss `captcha_failed` liefern): der Anon-Key ist nur in `.env.local`.

#### AC-8: Registrierungslimit pro Quelle
- [ ] BUG (Laufzeit): statt der Limitmeldung kommt EC-1 (BUG-1). Garantie im Code richtig: `…_auth_throttle.sql:244-285` (5 pro 60 min, Advisory-Lock), Test `auth.actions.test.ts:148`. Siehe auch BUG-5.

#### AC-9: Anmeldung mit richtigen Daten
- [ ] BUG: signIn endet immer mit EC-1, Supabase wird nie aufgerufen (`auth.actions.ts:101-107`, Log `auth.signin.unavailable throttle`). Ursache: BUG-1.

#### AC-10: Gleiche Meldung bei unbekannter Adresse und falschem Passwort
- [!] NOT VERIFIED (Laufzeit) — blockiert durch BUG-1 und CAPTCHA. Code: `invalid_credentials` → fester Text `auth.rules.ts:94-95,117-118`, Test `auth.rules.test.ts:87`.

#### AC-11: Sperre nach 5 Fehlversuchen pro Adresse
- [ ] BUG (Laufzeit): durch BUG-1 nicht erreichbar. Code gelesen: Sperre ab dem 5. Fehlversuch für 15 min `…_auth_throttle.sql:221-230`, abgelehnte Versuche verlängern nicht `:135-139,155-157`, Restminuten aufgerundet `auth.rules.ts:50-58`.

#### AC-12: Sperre nach 5 Fehlversuchen pro Quelle
- [ ] BUG (Laufzeit): wie AC-11. Quelle ist fest `'local'` (`throttle.data.ts:15`), AC-11 und AC-12 sind lokal nicht unterscheidbar (im Design akzeptiert). Siehe BUG-5.

#### AC-13: Geschützte Seiten nur angemeldet
- [x] `curl /dashboard` und `/dashboard/x` → 307 `location: /login`, Body ohne „Willkommen“; Pfadvarianten (`/./dashboard`, `/login/../dashboard`, `RSC: 1`, `x-middleware-subrequest`) → 307 bzw. 404; gefälschte Cookies (`alg:none`, falsche Signatur, Müll) → 307 `/login?notice=session-expired`. Verbindliche Prüfung: `(app)/layout.tsx:8` → `session.ts:31-43`.

#### AC-14: Angemeldet auf /login → Übersicht
- [!] NOT VERIFIED — keine Sitzung herstellbar. Code `proxy.ts:73`, Test `session.test.ts:75`.

#### AC-15: Startseite leitet weiter
- [x] Abgemeldet: `curl /` → 307 `/login`.
- [!] NOT VERIFIED — angemeldeter Fall (keine Sitzung). Code `proxy.ts:67`, Test `session.test.ts:81`.

#### AC-16: Sitzung bleibt nach Browser-Neustart
- [!] NOT VERIFIED — kein Browser, keine Sitzung. Code: Cookie-Lebensdauer 400 Tage (`@supabase/ssr` constants), Erneuerung `proxy.ts:47`, Test `session.test.ts:102`.

#### AC-17: Abmelden
- [x] Hinweis: `/login?notice=signed-out` enthält „Du wurdest abgemeldet“ in den SSR-Daten (curl); einmalige Anzeige und Entfernen von `?notice=`: `AuthNotice.test.tsx` (neu, mit Gegenprobe).
- [!] NOT VERIFIED — Abmelden selbst und die Zurück-Taste (kein Browser, keine Sitzung). Code: globales Abmelden `auth.actions.ts:133-140`, `no-store` `proxy.ts:75-78`, `BfcacheGuard`.

#### AC-18: Abgelaufene Sitzung
- [x] Cookie-Pfad: `curl -H "Cookie: sb-abc-auth-token=garbage" /dashboard` → 307 `/login?notice=session-expired`, Text in den SSR-Daten.
- [ ] BUG: Widerrufene, aber noch gültige Zugriffstoken führen zu einer Weiterleitungsschleife (BUG-4, aus dem Code abgeleitet).

#### AC-19: Kopfzeile und Übersicht
- [!] NOT VERIFIED (Laufzeit) — keine Sitzung. Code: `AppHeader.tsx:22,27,41-43`, Kartentext `dashboard/page.tsx:14-15`, Test `DeleteAccountDialog.test.tsx:83`.

#### AC-20: Nutzer sieht nur das eigene Profil (RLS)
- [!] NOT VERIFIED (Laufzeit) — zwei Konten nötig. Code: RLS an, nur `select` für `authenticated` mit `(select auth.uid()) = id`, keine Schreib-Policies (`…_profiles.sql:13-24`).

#### AC-21: Abgemeldet keine Profildaten
- [x] Ohne API-Key antwortet `<projekt>.supabase.co/rest/v1/profiles` mit 401 (curl, Security-Lane).
- [!] NOT VERIFIED — Abfrage mit Anon-Key (nur in `.env.local`). Code: `revoke all … from anon` `…_profiles.sql:17`.

#### AC-22: Konto löschen
- [x] Hinweistext „Dein Konto wurde gelöscht.“ in den SSR-Daten von `/login?notice=account-deleted` (curl); Anzeige `AuthNotice.test.tsx`.
- [!] NOT VERIFIED (Laufzeit) — keine Sitzung. Code: `deleteUser(id,false)` `account.data.ts:9`, ID aus `requireUser` `auth.actions.ts:146`.

#### AC-23: Datenschutzhinweis erreichbar
- [x] Ohne Cookie `/privacy` → 200; Footer-Link „Datenschutz“ im SSR-HTML von /login und /signup und im Root-Layout `layout.tsx:21-30`; Text nennt Daten, Zweck, Supabase (Frankfurt, USA), Turnstile, Fristen (20/65 min, Protokolle 1 Tag) und den Weg zur Löschung (curl).

### Status der Randfälle

#### EC-1: Anmeldesystem nicht erreichbar
- [x] Antwort enthält nur den festen Text, keine technischen Details (curl, siehe BUG-1); E-Mail bleibt, Passwort wird geleert `LoginForm.tsx:44`, `SignupForm.tsx:45`, Test `LoginForm.test.tsx:92`; Zeitlimit 10 s `auth.actions.ts:27-41`, Test `auth.actions.test.ts:114`.

#### EC-2: Doppelklick beim Absenden
- [x] Button und Felder während des Sendens gesperrt `LoginForm.tsx:107`, `SignupForm.tsx:126`, Test `LoginForm.test.tsx:102` (jsdom).
- [!] NOT VERIFIED — echter Doppelklick im Browser; für die Registrierung gibt es keinen eigenen EC-2-Test.

#### EC-3: Gleichzeitige Registrierung in zwei Tabs
- [x] Garantie im Code: eindeutige E-Mail in `auth.users` (Supabase), Profil-PK = Konto-ID (`…_profiles.sql:6`), ein Trigger pro Insert.
- [!] NOT VERIFIED — dass der unterlegene Tab die AC-6-Meldung sieht (ein Unique-Violation-500 würde nach `auth.rules.ts:107` als EC-1 eingeordnet).

#### EC-4: Abmelden in einem von zwei Tabs
- [x] Code: `signOut({scope:'global'})` `auth.actions.ts:133`, verbindliche Prüfung beim Auth-Server `session.ts:33`, Test `session.test.ts:121`.
- [!] NOT VERIFIED (Laufzeit). Geräteübergreifender Fall: BUG-4.

#### EC-5: Sperre endet nach 15 Minuten
- [!] NOT VERIFIED — Laufzeit blockiert (BUG-1). Code: Fehlversuche vor Sperrende zählen nicht `…_auth_throttle.sql:66-84`; kein SQL-Test in der Suite.

#### EC-6: Löschdialog abbrechen
- [x] Abbrechen und Escape löschen nichts: `DeleteAccountDialog.test.tsx:39,46`; `handleOpenChange` `DeleteAccountDialog.tsx:27-31`.

### Ergebnisse der Sicherheitsprüfung

Geladene Kontrollen aus `docs/kit/guides/security.md`: SEC-01 bis SEC-06, SEC-08 (SEC-07 entfällt, kein Modell).

- [x] Authentifizierung: kein Zugriff ohne Anmeldung — siehe AC-13 (curl, Pfadvarianten, gefälschte Cookies).
- [!] Autorisierung: Nutzer sehen keine fremden Daten — NOT VERIFIED zur Laufzeit (keine zwei Sitzungen, kein Anon-Key); Policy gelesen `…_profiles.sql:13-24`.
- [x] Eingabeprüfung: XSS-, SQL- und Typverwechslungs-Payloads werden von Zod mit festen Feldmeldungen abgewiesen (curl, Security-Lane); `auth.schema.ts:21-58`; gespeichert wird nur ein SHA-256-Hash `throttle.data.ts:17-27`.
- [x] CSRF: signIn mit `Origin: https://evil.example` → 500 „Invalid Server Actions request.“, mit eigenem Origin → 200 (curl).
- [!] Rate Limiting auf gewöhnlichen Endpunkten — NOT VERIFIED, nicht implementiert (optional fürs MVP); 30× `/privacy` → 30× 200.
- [ ] BUG: Brute Force — die Sperre nach 5 Fehlversuchen ist im Code vorhanden, aber zur Laufzeit wegen BUG-1 nicht erreichbar. 22 Fehlversuche auf eine Adresse wurden alle abgewiesen (EC-1, keiner erreichte eine Passwortprüfung); die Sperre selbst bleibt NOT VERIFIED.
- [!] Keine Konto-Erkennung bei der Anmeldung — NOT VERIFIED zur Laufzeit; Code liefert einen Text für beide Fälle `auth.rules.ts:94-95,117-118`. Bei der Registrierung ist die Erkennung bewusst akzeptiert (`spec.md` Decision Log), aber ohne SEC-08-Ausnahmeeintrag (BUG-9).
- [ ] BUG: Zugangsdaten können in der URL landen — Formulare ohne `method="post"` (BUG-2).
- [x] Keine Geheimnisse im Client-Bundle: 0 JWTs, 0 × `sb_secret_`, 0 × `SERVICE_ROLE`, 0 × `supabase.co` in den Chunks von /login, /signup und `.next/static`; `admin.ts:4` hat `import 'server-only'`.
- [x] Keine Geheimnisse in Git: `git log -p --all` → 0 Treffer für JWTs, `sb_secret_`, `sbp_`, `0x4AAA…`.
- [x] Keine sensiblen Daten in Antworten und App-Logs: Antworten nur `{ok:false, formError}` bzw. `fieldErrors`; Logzeilen nur Codes (`auth.actions.ts:68,81,89,106,124,137`). Aber: Next.js selbst loggt im Dev-Modus die Action-Argumente (BUG-8).
- [ ] BUG: Sicherheits-Header fehlen (BUG-6).
- [ ] BUG: Missbrauchszähler werden vor der CAPTCHA-Prüfung verbraucht und gelten global (BUG-5).
- [ ] BUG: Die `[user]`-Aufgaben U1–U8 in `tasks.md` sind nicht abgehakt (BUG-3). Beobachtbar erledigt: U2 (echter Turnstile-Site-Key `0x4AAA…` wird ausgeliefert), U8 (`npx supabase migration list --linked`: beide Migrationen lokal = remote), U6 (Diagnose im Terminal: Service-Role-Schlüssel gesetzt, Aufruf erreicht die Datenbank).

### E2E-Tests
- Status: **nicht ausgeführt** (für kritische Abläufe `/e2e-tests` ausführen)

### In diesem Lauf nicht geprüft

- [!] AC-2, AC-6, AC-10, AC-14, AC-16, AC-19, AC-20, AC-22, EC-5 (Laufzeit) — kein Konto und keine Sitzung herstellbar (BUG-1; Turnstile-Tokens per curl nicht erzeugbar). Nachzuholen als aufgezeichnete Browserprüfung mit dem Nutzer nach dem Fix.
- [!] AC-7 Direktaufruf an PlanWetter vorbei, AC-21 Abfrage mit Anon-Key — Anon-Key nur in `.env.local`.
- [!] AC-5, AC-17 (Zurück-Taste), EC-2 (echter Doppelklick) — kein Browser; nur jsdom-Tests.
- [!] EC-3 echter Wettlauf — nur die Garantie geprüft.
- [!] U1 (Confirm email aus, Mindestlänge 8), U3 (CAPTCHA in Supabase aktiv), U4 (Supabase-Rate-Limits) — Provider-Einstellungen, ohne Konto/Anon-Key nicht beobachtbar.
- [!] Cron-Aufräumjobs und Messungen aus „Quality and Failure Behavior“ (10 parallele Anfragen, Löschfristen) — Zähler-RPC scheitert, kein DB-Zugang.
- [!] Flags der Sitzungs-Cookies zur Laufzeit — ohne Anmeldung nicht beobachtbar (Code: BUG-10).
- [!] Browser-Darstellung (Chrome/Firefox/Safari), Layout bei 375/768/1440 px, Konsole/Netzwerk — `/qa` läuft ohne Browser.
- [!] Frischer Produktions-Build — nicht ausgeführt.

### Gefundene Bugs

#### BUG-1: Zählerschritt scheitert — `service_role` fehlen die Tabellenrechte
- **Severity:** Critical
- **Status:** Open
- **Class:** Tabellen, die nur über `service_role` genutzt werden, ohne ausdrückliche Rechte für `service_role` (RLS-Umgehung ersetzt keine Tabellenrechte); PGlite-Tests kennen die Supabase-Rollen nicht und haben es nicht gefunden.
- **Control / AC:** SEC-04; AC-1, AC-7, AC-8, AC-9, AC-11, AC-12 (zur Laufzeit auch alle angemeldeten Abläufe)
- **Sweep:** `grep -n "revoke all on table\|grant .* on table" supabase/migrations/*.sql` — 2 Tabellen (`auth_throttle_events`, `auth_throttle_locks`, `…_auth_throttle.sql:45-46`) ohne `grant … to service_role` · erlaubt: `profiles` (dort `grant select … to authenticated`, Zugriff nicht über `service_role`)
- **Steps to Reproduce:**
  1. `/login` öffnen, beliebige E-Mail und beliebiges Passwort eingeben, absenden (oder curl auf die signIn-Action)
  2. Erwartet: Supabase prüft CAPTCHA und Passwort
  3. Tatsächlich: „Die Anmeldung ist gerade nicht möglich …“; Log `auth.signin.unavailable throttle`; direkter RPC-Aufruf `begin_login_attempt` bzw. `record_signup_attempt` mit `service_role` → `42501 permission denied for table auth_throttle_events`
- **Behebung (Hinweis):** neue Migration mit den nötigen Tabellenrechten für `service_role`; die bestehende, bereits übertragene Migration nicht ändern.

#### BUG-2: Login- und Registrierungsformular ohne `method="post"`
- **Severity:** High
- **Status:** Open
- **Class:** Formulare mit Zugangsdaten ohne `method="post"` bzw. Server-Action-Ziel im SSR-Markup
- **Control / AC:** SEC-05; AC-1, AC-9
- **Sweep:** `for f in $(grep -rl '<form' src --include='*.tsx' | grep -v components/ui); do grep -q 'method="post"' "$f" || echo "$f"; done` — 3 Treffer · erlaubt: `AppHeader.tsx:40` (`action={signOut}`, POST, keine Zugangsdaten)
- **Steps to Reproduce:**
  1. `curl -s http://localhost:3000/login | grep -o '<form[^>]*>'` → `<form noValidate="" class="space-y-4">`
  2. Vor der Hydration (langsamer Dev-Server, Passwort-Manager mit Auto-Submit, JS aus) absenden
  3. Erwartet: kein Versand der Zugangsdaten in der URL
  4. Tatsächlich: nativer GET `/login?email=…&password=…` (Server antwortet 200); Passwort landet in Verlauf, Log und Referer
- Fundstellen: `LoginForm.tsx:58`, `SignupForm.tsx:59`

#### BUG-3: `[user]`-Aufgaben U1–U8 nicht abgehakt
- **Severity:** High
- **Status:** Open — zu erledigen durch den Nutzer (Abhaken nach Bestätigung), nicht durch `/build`
- **Class:** Provider-Einstellungen auf dem Anmeldepfad nicht als erledigt bestätigt
- **Control / AC:** SEC-04; AC-1, AC-7, AC-8, AC-11, AC-12
- **Sweep:** `grep -cE '^- \[ \] U[0-9]+ \[user\]' features/PROJ-1-user-accounts-login/tasks.md` — 8 Treffer
- **Steps to Reproduce:** `tasks.md:16-22,28` zeigen U1–U8 als `[ ]`, obwohl der Nutzer sie als erledigt gemeldet hat.

#### BUG-4: Weiterleitungsschleife bei serverseitig widerrufener Sitzung
- **Severity:** Medium
- **Status:** Open
- **Class:** Schnelle Prüfung (lokales JWT via `getClaims`) und verbindliche Prüfung (Auth-Server via `getUser`) widersprechen sich; die Weiterleitungen pendeln
- **Control / AC:** SEC-03; AC-18, EC-4
- **Sweep:** `grep -rn "getClaims" src | grep -v .test.` — 2 Treffer (`proxy.ts:47`, `app/page.tsx:8`)
- **Steps to Reproduce (aus dem Code abgeleitet, nicht zur Laufzeit nachgestellt):**
  1. In Browser A anmelden, in Browser B global abmelden oder Konto löschen
  2. In A innerhalb der Token-Gültigkeit (bis 1 h) `/dashboard` aufrufen
  3. Erwartet: `/login?notice=session-expired`
  4. Tatsächlich: Proxy hält den Nutzer für angemeldet (ES256, `getClaims` prüft lokal), `requireUser` leitet zu `/login`, der Proxy zurück zu `/dashboard` → ERR_TOO_MANY_REDIRECTS. Cookies kann die Server Component nicht löschen (`server.ts:19-24`).

#### BUG-5: Missbrauchszähler vor der CAPTCHA-Prüfung mit globalem Schlüssel
- **Severity:** Medium
- **Status:** Open
- **Class:** Missbrauchszähler mit globalem Schlüssel, die von nicht verifizierten Anfragen verbraucht werden
- **Control / AC:** SEC-04; AC-8, AC-12
- **Sweep:** `grep -n "recordSignupAttempt()\|beginLoginAttempt(email)" src/features/auth/auth.actions.ts; grep -n "SOURCE_KEY = " src/features/auth/throttle.data.ts` — 3 Treffer (`auth.actions.ts:65`, `:102`, `throttle.data.ts:15`)
- **Steps to Reproduce (aus dem Code; nicht provoziert, um die anderen Lanes nicht zu sperren):**
  1. 5× signUp mit beliebigem Fake-Token per curl
  2. Erwartet: nur echte (CAPTCHA-geprüfte) Versuche zählen
  3. Tatsächlich: Registrierung ist für alle Besucher 60 min gesperrt; parallele signIn-Anfragen mit Fake-Token halten die fünf globalen `login_source`-Plätze belegt. Der Dev-Server lauscht auf `*:3000` (aus dem LAN erreichbar).

#### BUG-6: Sicherheits-Header fehlen
- **Severity:** Medium
- **Status:** Open
- **Class:** fehlende Browser-Sicherheitsheader
- **Control / AC:** SEC-06
- **Sweep:** `curl -sI http://localhost:3000/login | grep -ciE 'x-frame-options|content-security-policy|x-content-type-options|referrer-policy|strict-transport'` — 0 Treffer; `grep -c headers next.config.ts` — 0
- **Steps to Reproduce:** `curl -sI http://localhost:3000/login` → keine der genannten Header; die Login-Seite ist framebar. Da es laut PRD kein Deployment gibt, ist die lokale Instanz der Betrieb; Vorlage in `docs/stacks/framework-nextjs.md` → „Security headers“.

#### BUG-7: Fehlercode wird beim Protokollieren verworfen
- **Severity:** Low
- **Status:** Deferred
- **Class:** Fehlerdiagnose ohne Code (Design verlangt Logzeile mit Fehlercode)
- **Control / AC:** EC-1
- **Sweep:** `grep -nE "console.error\('auth\.[a-z.]+', '(throttle|supabase)'\)" src/features/auth/*.ts` — 4 Treffer
- **Steps to Reproduce:** `throttle.data.ts:50` baut den Code in die Exception, `catch {}` in `auth.actions.ts:67-69,105-107` wirft ihn weg; die Ursache von BUG-1 war deshalb nur per Diagnoseskript sichtbar.

#### BUG-8: Dev-Server protokolliert E-Mail und Passwort im Klartext
- **Severity:** Low
- **Status:** Deferred
- **Class:** Zugangsdaten in Logs durch Framework-Standardverhalten
- **Control / AC:** SEC-01
- **Sweep:** none
- **Steps to Reproduce:** Anmeldung absenden → Terminal des Dev-Servers zeigt `ƒ signIn({"captchaToken":…,"email":…,"password":…})`. Betrifft jede echte Anmeldung, weil die App nur über `npm run dev` läuft.

#### BUG-9: Akzeptierte Abweichungen ohne SEC-08-Ausnahmeeintrag
- **Severity:** Low
- **Status:** Deferred
- **Class:** akzeptierte Abweichung von einer Sicherheitskontrolle ohne Ausnahme-Eintrag
- **Control / AC:** SEC-04, SEC-08; AC-6, AC-12
- **Sweep:** `grep -rn "SEC-04" docs/decisions.md features/PROJ-1-user-accounts-login/design.md` — 0 Ausnahme-Einträge
- **Steps to Reproduce:** Konto-Erkennung bei der Registrierung (`spec.md` Decision Log) und globaler Quellschlüssel `'local'` (`design.md`) sind akzeptiert, aber nicht als Ausnahme mit Control-ID, Zustimmung, Ausgleichsmaßnahme und Review-Auslöser festgehalten.

#### BUG-10: Sitzungs-Cookies ohne `httpOnly`
- **Severity:** Low
- **Status:** Deferred
- **Class:** Cookie-Optionen auf Bibliotheks-Standard
- **Control / AC:** SEC-05
- **Sweep:** `grep -rn "cookieOptions" src` — 0 Treffer
- **Steps to Reproduce:** `@supabase/ssr` setzt standardmäßig `httpOnly: false` (`node_modules/@supabase/ssr/dist/main/utils/constants.js:7`); `src/lib/supabase/server.ts` überschreibt das nicht, obwohl die App den Browser-Client nicht nutzt.

#### BUG-11: 404-Seite englisch
- **Severity:** Low
- **Status:** Deferred
- **Class:** Standardseite des Frameworks nicht lokalisiert
- **Control / AC:** — (PRD: Oberfläche auf Deutsch)
- **Sweep:** `ls src/app/not-found.tsx` — fehlt
- **Steps to Reproduce:** `curl http://localhost:3000/gibtsnicht` → englische Next.js-404-Seite mit zwei `<title>`-Tags.

### Zusammenfassung
- **Akzeptanzkriterien:** 23 AC + 6 EC. Ganz oder teilweise bestanden: AC-3, AC-4, AC-5, AC-13, AC-15, AC-17, AC-18, AC-21, AC-22 (nur Hinweistext), AC-23, EC-1, EC-2, EC-3, EC-4, EC-6. Fehlgeschlagen: AC-1, AC-7, AC-8, AC-9, AC-11, AC-12, AC-18 (Schleifenfall). Ganz nicht geprüft: AC-2, AC-6, AC-10, AC-14, AC-16, AC-19, AC-20, EC-5.
- **Bugs:** 11 (1 Critical, 2 High, 3 Medium, 5 Low) — Open: 6 (BUG-1 bis BUG-6), Deferred: 5 (BUG-7 bis BUG-11)
- **Sicherheit:** 14 Prüfpunkte geprüft (7 bestanden, 6 fehlgeschlagen, 1 teilweise), 13 NOT VERIFIED — Autorisierung/RLS zur Laufzeit, Konto-Erkennung bei der Anmeldung, Sperre nach Fehlversuchen, AC-7-Direktaufruf, Supabase-Limits, U1/U3/U4, RPC- und Tabellenrechte zur Laufzeit (außer BUG-1), Cron-Jobs, Cookie-Flags, Rate Limiting allgemein
- **Produktionsreif:** NEIN
- **Empfehlung:** Zuerst BUG-1 bis BUG-6 mit `/build PROJ-1` beheben; der Nutzer hakt U1–U8 ab (BUG-3). Danach `/qa PROJ-1` als Nachprüfung, mit einer aufgezeichneten Browserprüfung für die Abläufe hinter dem CAPTCHA (Registrieren, Anmelden, falsches Passwort, Sperre, Abmelden mit Zurück-Taste, Konto löschen, RLS).

> „Produktionsreif: JA“ hieße nur: keine Critical/High-Bugs. Jeder NOT-VERIFIED-Punkt oben bleibt offen.
