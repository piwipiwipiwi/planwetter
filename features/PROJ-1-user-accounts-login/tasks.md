# PROJ-1 Tasks — Benutzerkonto & Login

> Erzeugt von `/tasks` aus `spec.md` und `design.md`. Das ist der geordnete, nachverfolgbare Bauplan zwischen dem Vertrag (WAS) und dem Bau (WIE).
> `[P]` = parallelisierbar: Die Dateien der Aufgabe überschneiden sich mit keiner anderen `[P]`-Aufgabe derselben Ebene, `/build` gibt sie deshalb an einen eigenen Subagenten.
> Ebenen laufen **nacheinander** (jede ist eine Schranke). Aufgaben **innerhalb** einer Ebene laufen parallel, wo `[P]` steht. Jede Aufgabe nennt die AC-IDs aus `spec.md`, die sie erfüllt (Kette AC → Task → Test).
> `[user]` = eine Einstellung, die nur der Nutzer vornehmen kann: `where:` statt `files:`, nie `[P]`, abgehakt vom Nutzer. `/build` übergibt sie, `/deploy` liefert nicht aus, solange sie offen ist.
> Owner: `/tasks` legt diese Datei an, `/build` hakt die Aufgaben ab, außer den `[user]`-Aufgaben, die der Nutzer abhakt.
> Kein Statusfeld hier: Der Status des Features steht nur in `features/INDEX.md`.

Überblick: 14 technische Aufgaben (T1 bis T14) in 6 Ebenen, dazu 8 Nutzer-Aufgaben (U1 bis U8).

## Ebene 1 — Einrichtung

- [x] T1  Pakete und Grundgerüst: `@marsidev/react-turnstile` installieren, Supabase-CLI (`supabase`) als Entwicklungsabhängigkeit, `supabase init`, Variablennamen mit Platzhalterwerten (`NEXT_PUBLIC_TURNSTILE_SITE_KEY`, `SUPABASE_SERVICE_ROLE_KEY`) im Beispiel-Env  · files: package.json, package-lock.json, .env.local.example, supabase/config.toml  · → AC-7, AC-8, AC-11, AC-22
  - Hinweis `/build`: Die CLI 3.5 legt `supabase/config.jsonc` statt `config.toml` an (lokaler Spiegel: Passwortlänge 8, Turnstile). Das Beispiel-Env sperrt die Projekt-Leitplanke auch für Schreibzugriffe; die zwei Zeilen trägt der Nutzer ein.
- [ ] U1 [user]  Supabase-Auth: E-Mail-Bestätigung aus, neue Registrierungen erlaubt, Passwort-Mindestlänge 8 ohne Zeichenklassen-Pflicht  · where: Supabase → Authentication → Sign In / Providers → Email („Confirm email“ aus) und „Allow new users to sign up“ an  · → AC-1, AC-3
- [ ] U2 [user]  Turnstile-Widget anlegen, Site-Key privat in `.env.local` als `NEXT_PUBLIC_TURNSTILE_SITE_KEY` eintragen  · where: Cloudflare-Dashboard → Turnstile → Add widget (Hostname `localhost`, Modus „Managed“)  · → AC-7
- [ ] U3 [user]  CAPTCHA einschalten (Anbieter Cloudflare Turnstile, Secret aus dem Widget nur hier eintragen); Prüfung gegen geleakte Passwörter bleibt aus  · where: Supabase → Authentication → Attack Protection → Enable Captcha  · → AC-7, AC-11
- [ ] U4 [user]  Supabase-Limits auf Standard lassen (Anmelden/Registrieren 30 pro 5 Minuten, Passwort-Login 150 pro 5 Minuten, pro IP)  · where: Supabase → Authentication → Rate Limits  · → AC-8, AC-11, AC-12
- [ ] U5 [user]  Audit-Logs nicht in die Datenbank schreiben  · where: Supabase → Authentication → Audit Logs → „Write audit logs to the database“ aus  · → AC-23
- [ ] U6 [user]  Service-Role-Schlüssel privat in `.env.local` als `SUPABASE_SERVICE_ROLE_KEY` eintragen (nie in den Chat, nie mit `NEXT_PUBLIC_`)  · where: Supabase → Project Settings → API Keys → `service_role` / Secret key  · → AC-8, AC-11, AC-12, AC-22
- [ ] U7 [user]  Auftragsverarbeitungsvertrag (AVV) mit Supabase annehmen  · where: Supabase → Organization Settings → Legal Documents  · → AC-23

## Ebene 2 — Datenbank

- [x] T2 [P]  Migration `profiles`: Tabelle (ID = Konto-ID mit Löschweitergabe, Registrierungszeitpunkt), Trigger legt bei Registrierung genau ein Profil an. RLS eingeschaltet. **Leserecht (SELECT) ausdrücklich für die Rolle `authenticated`**; die RLS-Regel beschränkt es auf das eigene Profil (ID = angemeldeter Nutzer). Keine Rechte für Anlegen, Ändern, Löschen durch Nutzer, keinerlei Rechte für `anon`  · files: supabase/migrations/<ts>_proj1_profiles.sql  · → AC-2, AC-20, AC-21, AC-22, EC-3
- [x] T3 [P]  Migration Anmeldeschutz: Tabellen `auth_throttle_events` und `auth_throttle_locks` (RLS an, keine Policies, keine Rechte für `anon`/`authenticated`); Funktionen „Anmeldeversuch beginnen“, „Anmeldeversuch abschließen“, „Registrierungsversuch verbuchen“, „Zähler aufräumen“. **Ausführungsrecht ausschließlich für `service_role`**: für `public`, `anon` und `authenticated` entzogen. `pg_cron` mit den Jobs „Zähler aufräumen“ (alle 5 Minuten) und „Job-Protokoll aufräumen“ (täglich, 7 Tage behalten)  · files: supabase/migrations/<ts>_proj1_auth_throttle.sql  · → AC-8, AC-11, AC-12, EC-5
- [ ] U8 [user]  Nach T2 und T3: Migrationen ins Projekt übertragen (`npx supabase login`, `npx supabase link --project-ref <ref>`, `npx supabase db push`)  · where: Terminal im Projektordner  · → AC-2, AC-8, AC-11, AC-12, AC-20, AC-21, AC-22

## Ebene 3 — Server-Bausteine

- [ ] T4 [P]  Prüfregeln (E-Mail, Passwort 8 bis 72, Token), Normalisierung, Abbildung der Fehler auf die festen Meldungen (inkl. „Plätze belegt“ → „Bitte versuche es gleich erneut.“, „Sperre aktiv“ → Restminuten), Aufrunden der Restminuten, mit Unit-Tests  · files: src/features/auth/auth.schema.ts, src/features/auth/auth.rules.ts, src/features/auth/auth.schema.test.ts, src/features/auth/auth.rules.test.ts  · → AC-3, AC-4, AC-6, AC-7, AC-8, AC-10, AC-11, AC-12, EC-1
- [ ] T5 [P]  Admin-Client (server-only), Zählerzugriff (SHA-256-Schlüssel, Bestimmung der Quelle, Aufruf der Datenbankfunktionen) und Kontolöschung über die Admin-Schnittstelle, mit Tests  · files: src/lib/supabase/admin.ts, src/features/auth/throttle.data.ts, src/features/auth/throttle.data.test.ts, src/features/auth/account.data.ts, src/features/auth/account.data.test.ts  · → AC-8, AC-11, AC-12, AC-22
- [ ] T6 [P]  Proxy (Sitzung auffrischen, Weiterleitungen, kein Zwischenspeichern geschützter Seiten, Hinweis „Sitzung abgelaufen“) und `requireUser()`, mit Tests  · files: src/proxy.ts, src/features/auth/session.ts, src/features/auth/session.test.ts  · → AC-13, AC-14, AC-15, AC-16, AC-17, AC-18, EC-4

## Ebene 4 — Server Actions

- [ ] T7  Server Actions `signUp`, `signIn` (Platz reservieren, Supabase aufrufen, abschließen), `signOut` (global), `deleteAccount` (eigene ID nur aus `requireUser()`), Zeitlimit 10 Sekunden, mit Tests  · files: src/features/auth/auth.actions.ts, src/features/auth/auth.actions.test.ts  · → AC-1, AC-6, AC-7, AC-8, AC-9, AC-10, AC-11, AC-12, AC-17, AC-22, EC-1, EC-3, EC-4

## Ebene 5 — Oberflächen-Bausteine

- [ ] T8 [P]  Root-Layout (`lang="de"`, Inter, Hell- und Dunkelmodus nach Systemeinstellung, Toaster, Fußzeile mit Link „Datenschutz“), Design-Tokens, Fehlerseite ohne technische Details  · files: src/app/layout.tsx, src/app/globals.css, src/app/error.tsx  · → AC-19, AC-23
- [ ] T9 [P]  Passwortfeld mit Augen-Symbol, Anmelde- und Registrierungsformular (Turnstile, Ladezustand, Widget-Reset nach jedem Absenden; bei Ablehnung durch den Server bleibt die E-Mail-Adresse, nur das Passwort wird geleert), mit Komponententests  · files: src/features/auth/components/PasswordInput.tsx, src/features/auth/components/LoginForm.tsx, src/features/auth/components/SignupForm.tsx, src/features/auth/components/LoginForm.test.tsx, src/features/auth/components/SignupForm.test.tsx  · → AC-1, AC-3, AC-4, AC-5, AC-6, AC-7, AC-8, AC-9, AC-10, AC-11, EC-1, EC-2
- [ ] T10 [P]  Kopfzeile mit Konto-Menü (E-Mail, „Konto löschen“) und „Abmelden“, Bestätigungsdialog zur Kontolöschung, Neuladen bei Zurück-Taste, mit Test  · files: src/features/auth/components/AppHeader.tsx, src/features/auth/components/DeleteAccountDialog.tsx, src/features/auth/components/BfcacheGuard.tsx, src/features/auth/components/DeleteAccountDialog.test.tsx  · → AC-17, AC-19, AC-22, EC-6
- [ ] T11 [P]  Datenschutzhinweise nach der Vorlage im Design und Seite `/privacy`  · files: src/features/privacy/PrivacyNotice.tsx, src/app/privacy/page.tsx  · → AC-23

## Ebene 6 — Seiten und Verdrahtung

- [ ] T12 [P]  Seiten `/login` und `/signup`, Hinweis-Toasts (`signed-out`, `session-expired`, `account-deleted`)  · files: src/app/(public)/login/page.tsx, src/app/(public)/signup/page.tsx, src/features/auth/components/AuthNotice.tsx  · → AC-1, AC-9, AC-14, AC-17, AC-18, AC-22
- [ ] T13 [P]  Geschütztes Layout mit `requireUser()`, Kopfzeile und Zurück-Schutz; Übersicht mit Willkommenskarte; Startseite `/` mit Weiterleitung  · files: src/app/(app)/layout.tsx, src/app/(app)/dashboard/page.tsx, src/app/page.tsx  · → AC-13, AC-15, AC-17, AC-19, EC-4
- [ ] T14 [P]  README: Einrichtung für Prüfer (Variablennamen, eigener Turnstile-Schlüssel oder Cloudflare-Testschlüssel, Migrationen übertragen), kein Schlüssel im Repo  · files: README.md  · → AC-7

## AC-Abdeckung

| AC/EC | Aufgaben |
|---|---|
| AC-1 | T7, T9, T12, U1 |
| AC-2 | T2, U8 |
| AC-3, AC-4 | T4, T9 (AC-3 auch U1) |
| AC-5 | T9 |
| AC-6 | T4, T7, T9 |
| AC-7 | T1, T4, T7, T9, T14, U2, U3 |
| AC-8 | T3, T4, T5, T7, T9, U4 |
| AC-9 | T7, T9, T12 |
| AC-10 | T4, T7, T9 |
| AC-11, AC-12 | T3, T4, T5, T7, T9 (AC-11), U4 |
| AC-13 | T6, T13 |
| AC-14 | T6, T12 |
| AC-15 | T6, T13 |
| AC-16 | T6 |
| AC-17 | T6, T7, T10, T12, T13 |
| AC-18 | T6, T12 |
| AC-19 | T8, T10, T13 |
| AC-20, AC-21 | T2, U8 |
| AC-22 | T5, T7, T10, T12 |
| AC-23 | T8, T11, U5, U7 |
| EC-1 | T4, T7, T9 |
| EC-2 | T9 |
| EC-3 | T2, T7 |
| EC-4 | T6, T7, T13 |
| EC-5 | T3 |
| EC-6 | T10 |

Datenbank- und Laufzeitfälle aus `design.md` → Quality and Failure Behavior prüft `/qa` gegen das laufende Projekt: RLS mit zwei Konten (AC-20, AC-21), parallele Login-Versuche (AC-11, AC-12), getrennte Löschfristen der Zähler und EC-3. Laut ADR-001 gibt es keine lokale Datenbank für `/build`.

## Parallelisierung

- **Ebenen sind Schranken.** Eine Ebene beginnt erst, wenn die vorherige integriert und gegen ihre AC-IDs geprüft ist: Einrichtung → Datenbank → Server-Bausteine → Server Actions → Oberflächen-Bausteine → Seiten.
- **`[P]` verlangt getrennte Dateien.** Keine zwei `[P]`-Aufgaben einer Ebene nennen denselben Pfad unter `files:`.
- **`[user]`-Aufgaben laufen nie parallel und werden nie gebaut.** `/build` gibt bei Erreichen der Ebene die Übergabe aus (was, wo, welcher Wert) und macht weiter; der Haken bleibt offen, bis der Nutzer ihn setzt. Ohne U6 und U8 prüft `/build` Ebene 4 nur gegen Test-Doubles.
- Während `/build` läuft jede `[P]`-Aufgabe der aktiven Ebene in einem eigenen Subagenten mit isoliertem Git-Worktree; der Hauptagent integriert, prüft gegen die AC-IDs der Ebene und hakt hier ab.
