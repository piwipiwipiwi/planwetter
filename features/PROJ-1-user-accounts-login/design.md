# PROJ-1 — Tech Design: Benutzerkonto & Login

> Das technische Design (das WIE) für PROJ-1. Zwei Leser: der PM (gibt frei) und `/build` (setzt danach um). Kein Code, aber so genau, dass niemand raten muss.
> Owner: `/architecture`. Der Vertrag (WAS) steht in `spec.md`, die Aufgabenliste in `tasks.md`.
> Stand der Recherche: offizielle Doku von Supabase (Auth-Captcha, Rate Limits, Backups, Logs, Audit-Logs, Admin-API), Cloudflare Turnstile (Siteverify, Testschlüssel) und Next.js 16, abgerufen am 2026-12-07.

> **Stand des Vertrags:** `/refine PROJ-1` vom 2026-12-07 ist eingearbeitet. AC-7 deckt die Bot-Prüfung bei Registrierung und Anmeldung ab. AC-11 und AC-12 gelten ausdrücklich für Anmeldeversuche über PlanWetter.

## Antworten auf die offenen Fragen der Spec

| Frage aus `spec.md` | Antwort (Quelle: offizielle Doku) | Folge für das Design |
|---|---|---|
| Welche Limits setzt Supabase selbst durch, passt 5 Registrierungen/Stunde/Quelle? | Supabase begrenzt pro IP-Adresse: Registrieren und Anmelden über `/auth/v1/signup` auf 30 Anfragen pro 5 Minuten, Passwort-Login über `/auth/v1/token` auf 150 pro 5 Minuten. Beides ist anpassbar. Ein Limit **pro Konto** gibt es nicht. | Unsere Anmeldung läuft über den Next.js-Server. Supabase sieht deshalb nur **eine** IP, die des Servers, und seine Limits greifen für alle Nutzer zusammen. Die Spec-Werte (AC-8: 5/Stunde/Quelle, AC-11/12: 5 Fehlversuche/15 Minuten) setzt deshalb die App selbst durch. **AC-8 bleibt bei 5 pro Stunde.** Die Supabase-Limits bleiben als Sicherheitsnetz auf Standard. |
| Wie wirkt sich das eingebaute Supabase-CAPTCHA auf die Anmeldung aus? | Eingeschaltet verlangt Supabase ein gültiges CAPTCHA-Token bei Registrierung, Anmeldung und Passwort-Reset. Nur für die Registrierung lässt es sich nicht einschalten. | Zusätzlich sind die Supabase-Endpunkte mit dem öffentlichen Schlüssel direkt erreichbar, also an unserer Sperre vorbei. Entscheidung des Nutzers: **CAPTCHA auch beim Login**. Damit braucht jeder direkte Rateversuch ein frisches CAPTCHA. Per `/refine PROJ-1` in AC-7 übernommen. |
| CAPTCHA-Anbieter und Datenflüsse? | **Cloudflare Turnstile**, das Supabase direkt unterstützt. Ein Token gilt 300 Sekunden und **nur einmal**. Das Widget läuft im Browser und schickt Browser- und Geräteeigenschaften sowie die IP an Cloudflare. Das Token prüft **Supabase** mit dem Turnstile-Secret bei Cloudflare, unser Code ruft Cloudflare nicht selbst auf. | Siehe Abschnitt „Datenflüsse“. Eingetragen in `docs/privacy.md`. |
| Aufbewahrung von Backups und Sicherheitsprotokollen? | Im Free Plan gibt es **keine abrufbaren Datenbank-Backups**, tägliche Backups erst ab Pro. API- und Datenbank-Logs (auch Auth-Logs mit IP) werden im Free Plan **1 Tag** aufbewahrt. Auth-Audit-Logs liegen im externen Log-Speicher und **optional** zusätzlich in der Tabelle `auth.audit_log_entries`, die sich abschalten lässt. | Das Schreiben der Audit-Logs in die Datenbank wird **abgeschaltet**, damit nach einer Kontolöschung keine Einträge mit IP in unserer Datenbank zurückbleiben. Die Datenschutzhinweise (AC-23) nennen 1 Tag für Protokolle und „keine abrufbaren Backups im Free Plan“. Ob Supabase intern weitere Kopien hält, sagt die Doku nicht. Das ist offen in `docs/privacy.md`. |
| Wie bekommt der Prüfer einen funktionierenden CAPTCHA-Schlüssel? | Cloudflare veröffentlicht **Test-Schlüssel**: ein Paar, das immer besteht, und eines, das immer scheitert. Ein echter Turnstile-Schlüssel ist bei Cloudflare kostenlos. | Im Repo steht kein Schlüssel. Die README erklärt beide Wege: einen eigenen kostenlosen Turnstile-Schlüssel anlegen (echter Bot-Schutz) oder für einen schnellen Test die veröffentlichten Test-Schlüssel nutzen (dann ist der Bot-Schutz faktisch aus, mit Hinweis). Für die automatisierte Prüfung von AC-7 dient das Paar „scheitert immer“. |

## Component Structure

```
Root-Layout (alle Seiten)
+-- Inhalt der Seite
+-- Fußzeile: Link „Datenschutz“ (AC-23)
+-- Toast-Bereich (Rückmeldungen)

/login  (nur für Abgemeldete)
+-- Hinweis-Leiste: „Du wurdest abgemeldet“ / „Deine Sitzung ist abgelaufen …“ / „Dein Konto wurde gelöscht“
+-- Karte „Anmelden“
    +-- Feld E-Mail-Adresse
    +-- Passwortfeld mit Augen-Symbol (AC-5)
    +-- Bot-Prüfung (Turnstile-Widget, meist unsichtbar)
    +-- Formular-Fehlermeldung (AC-10, AC-11/12, EC-1)
    +-- Button „Anmelden“ (Ladezustand, EC-2)
    +-- Link „Noch kein Konto? Registrieren“

/signup  (nur für Abgemeldete)
+-- Karte „Konto anlegen“
    +-- Feld E-Mail-Adresse
    +-- Passwortfeld mit Augen-Symbol und Hinweis „mindestens 8 Zeichen“
    +-- Bot-Prüfung (Turnstile-Widget)
    +-- Formular-Fehlermeldung (AC-6, AC-7, AC-8, EC-1)
    +-- Button „Konto anlegen“ (Ladezustand)
    +-- Link „Schon registriert? Anmelden“ und Satz mit Link zu den Datenschutzhinweisen

/dashboard  (Übersicht, nur für Angemeldete)
+-- Kopfzeile (App-Shell)
|   +-- links: „PlanWetter“
|   +-- rechts: Konto-Menü (E-Mail-Adresse als Auslöser)
|   |   +-- Eintrag „Konto löschen“ → Bestätigungsdialog (AC-22, EC-6)
|   +-- rechts: Button „Abmelden“ (AC-17)
+-- Inhaltsspalte
    +-- Überschrift „Übersicht“ (nur für Screenreader) + Inhaltsbereich; bis PROJ-2 Karte „Willkommen bei PlanWetter …“ (AC-19, seit 2026-12-09 ohne Kartentext)

/privacy  (für alle, ohne Anmeldung)
+-- Datenschutzhinweise (AC-23)

/  (keine eigene Seite) → leitet weiter (AC-15)
```

## Code Structure

| Module / path | Responsibility and interface | Allowed dependencies / reused modules |
| --- | --- | --- |
| `src/proxy.ts` | Läuft bei jeder Anfrage. Frischt die Sitzung auf und erledigt die Weiterleitungen aus AC-13, AC-14 und AC-15. Setzt für geschützte Seiten „nicht zwischenspeichern“ (AC-17). Hängt bei einer ungültig gewordenen Sitzung den Hinweis „Sitzung abgelaufen“ an (AC-18). | `@supabase/ssr`, Next.js |
| `src/features/auth/auth.schema.ts` | Prüfregeln für die Formulare (rein): E-Mail (getrimmt, kleingeschrieben, gültiges Format, höchstens 254 Zeichen), Passwort (8 bis 72 Zeichen), Bot-Prüfungs-Token (Pflicht, höchstens 2048 Zeichen). Gilt im Browser und auf dem Server. | Zod |
| `src/features/auth/auth.rules.ts` | Reine Regeln: E-Mail normalisieren, verbleibende Sperrminuten aufrunden (AC-11), Fehlercodes von Supabase auf die festen deutschen Meldungen abbilden (Tabelle unten). Die Zeit kommt als Eingabe herein, damit sie sich testen lässt. | `auth.schema.ts` |
| `src/features/auth/throttle.data.ts` (server-only) | Zähler für den Anmeldeschutz: Anmeldeversuch beginnen und abschließen, Registrierungsversuch verbuchen. Bildet die Schlüssel als Hash und ruft die Datenbankfunktionen über den Admin-Client auf. | `src/lib/supabase/admin.ts`, Node-`crypto` |
| `src/features/auth/account.data.ts` (server-only) | Löscht ein Konto über die Admin-Schnittstelle von Supabase (AC-22). | `src/lib/supabase/admin.ts` |
| `src/features/auth/auth.actions.ts` (`'use server'`) | Server Actions `signUp`, `signIn`, `signOut`, `deleteAccount`. Prüfen die Eingaben serverseitig, steuern die Zähler, rufen Supabase auf und leiten weiter. Rückgabe: entweder eine Weiterleitung oder ein Ergebnis mit Feldfehlern bzw. einer Formularmeldung. | Die drei Module oben, `src/lib/supabase/server.ts`, `next/headers`, `next/navigation` |
| `src/features/auth/session.ts` (server-only) | `requireUser()`: verbindliche Prüfung für den geschützten Bereich. Fragt den Auth-Server, ob der Nutzer noch existiert und die Sitzung gültig ist. Fehlt der Nutzer, wird zur Anmeldung weitergeleitet (mit Hinweis, wenn eine Sitzung bestand). Wird auch von PROJ-2 und PROJ-3 wiederverwendet. | `src/lib/supabase/server.ts` |
| `src/features/auth/components/LoginForm.tsx`, `SignupForm.tsx` (Client) | Formulare mit react-hook-form und Zod-Resolver, Turnstile-Widget und Ladezustand. Nach jedem Absenden wird das Widget zurückgesetzt, weil Tokens nur einmal gelten. **Bei jeder Ablehnung durch den Server** (EC-1 Dienstausfall, AC-6, AC-7, AC-8, AC-10, AC-11/12) **bleibt die E-Mail-Adresse im Formular stehen, nur das Passwortfeld wird geleert.** Bei Prüffehlern im Browser (AC-3, AC-4) bleibt alles stehen, und es wird nichts gesendet. | `auth.schema.ts`, `auth.actions.ts`, shadcn `form`, `input`, `button`, `card`, `alert` |
| `src/features/auth/components/PasswordInput.tsx` (Client) | Passwortfeld mit Augen-Symbol und zugänglichem Label „Passwort anzeigen/verbergen“ (AC-5) | shadcn `input`, `button`, lucide `Eye`/`EyeOff` |
| `src/features/auth/components/AppHeader.tsx` | Kopfzeile der App-Shell: Name, Konto-Menü mit E-Mail und „Konto löschen“, Button „Abmelden“ | shadcn `dropdown-menu`, `button` |
| `src/features/auth/components/DeleteAccountDialog.tsx` (Client) | Bestätigungsdialog mit Text „Dein Konto und alle deine Daten werden sofort gelöscht. Das kann nicht rückgängig gemacht werden.“ und den Buttons „Abbrechen“ und „Konto endgültig löschen“ (destructive) | shadcn `alert-dialog`, `auth.actions.ts` |
| `src/features/auth/components/AuthNotice.tsx` (Client) | Zeigt auf `/login` den Hinweis zum Parameter `notice` als Toast (`signed-out`, `session-expired`, `account-deleted`). Unbekannte Werte werden ignoriert. | `sonner` |
| `src/features/auth/components/BfcacheGuard.tsx` (Client) | Lädt die Seite neu, wenn der Browser sie per Zurück-Taste aus dem Zwischenspeicher holt. Die Anfrage läuft dann wieder über die Weiterleitung aus AC-17. | — |
| `src/features/privacy/PrivacyNotice.tsx` | Statischer Text der Datenschutzhinweise (Inhalt siehe unten) | shadcn `card` |
| `src/lib/supabase/admin.ts` (server-only, geteilt) | Admin-Client mit dem Service-Role-Schlüssel. **Nur** für die Zähler-Funktionen und die Kontolöschung. Dient nie für Nutzerdaten-Abfragen, die RLS umgehen würden. | `@supabase/supabase-js` |
| `src/app/(public)/login/page.tsx`, `src/app/(public)/signup/page.tsx` | Seiten, die die Formulare einbinden | Feature-Komponenten |
| `src/app/(app)/layout.tsx` | Geschütztes Layout: ruft `requireUser()` auf, zeigt `AppHeader` und `BfcacheGuard` | `session.ts`, `AppHeader` |
| `src/app/(app)/dashboard/page.tsx` | Übersicht: Überschrift „Übersicht“ und Inhaltsbereich (AC-19); die Willkommenskarte ersetzt PROJ-2 | shadcn `card` |
| `src/app/privacy/page.tsx` | Seite „Datenschutz“ | `PrivacyNotice` |
| `src/app/page.tsx` | Ersetzt die Next.js-Startseite. Leitet zu `/dashboard` oder `/login` weiter (AC-15) | `session.ts` |
| `src/app/layout.tsx` | `lang="de"`, Inter über `next/font`, Hell- und Dunkelmodus nach Systemeinstellung, Toaster, Fußzeile mit Link „Datenschutz“ | `next-themes`, shadcn `sonner` |
| `src/app/error.tsx` | Fehlerseite für unerwartete Fehler: „Etwas ist schiefgelaufen. Bitte lade die Seite neu.“ ohne technische Details | — |
| `src/app/globals.css` | Design-Tokens aus `docs/design-system.md`, für Hell und Dunkel | — |

Die URLs sind englisch, weil Pfade laut Projektregel englisch bleiben. Alle sichtbaren Texte sind deutsch.

## Footprint

- **Code and tests:** `src/proxy.ts`; `src/features/auth/**` (Module und Komponenten wie oben, Tests direkt daneben); `src/features/privacy/PrivacyNotice.tsx`; `src/lib/supabase/admin.ts`; `src/app/(public)/login`, `src/app/(public)/signup`, `src/app/(app)/layout.tsx`, `src/app/(app)/dashboard`, `src/app/privacy`, `src/app/page.tsx`, `src/app/layout.tsx`, `src/app/error.tsx`, `src/app/globals.css`
- **Migrations, tables and access policies:** `supabase/migrations/<ts>_proj1_profiles.sql` (Tabelle `profiles`, RLS, Trigger bei Registrierung); `supabase/migrations/<ts>_proj1_auth_throttle.sql` (Tabellen `auth_throttle_events` und `auth_throttle_locks`, RLS ohne Policies, Zähler-Funktionen nur für `service_role`, Erweiterung `pg_cron` mit den Jobs „Zähler aufräumen“ alle 5 Minuten und „Job-Protokoll aufräumen“ täglich); `supabase/config.toml` (von `supabase init`, enthält die Auth-Einstellungen als Spiegel)
- **Environment-variable names:** `NEXT_PUBLIC_SUPABASE_URL`, `NEXT_PUBLIC_SUPABASE_ANON_KEY` (vorhanden); neu: `NEXT_PUBLIC_TURNSTILE_SITE_KEY` (öffentlich), `SUPABASE_SERVICE_ROLE_KEY` (nur Server, **nie** mit `NEXT_PUBLIC_`). Das Turnstile-Secret liegt **nur** im Supabase-Dashboard und kommt in keine Datei.
- **Packages:** `@marsidev/react-turnstile` (Abhängigkeit), `supabase` (CLI, Entwicklungsabhängigkeit)
- **Route, shell and external-service attach points:** Routen `/`, `/login`, `/signup`, `/dashboard`, `/privacy`; App-Shell: Kopfzeile, Fußzeile, geschütztes Layout (siehe `docs/app-shell.md`); externe Dienste: Supabase Auth und Datenbank (eu-central-1), Cloudflare Turnstile

## Data Model

Passt zu `docs/data-model.md`. Neu sind dort die Felder von `profiles` (auf Produkt-Ebene) und die nicht nutzerbezogenen Zähler des Anmeldeschutzes.

```
Konto (auth.users, verwaltet von Supabase Auth — wir legen keine eigene Nutzertabelle an)
- E-Mail-Adresse (eindeutig, von Supabase klein geschrieben gespeichert), Passwort-Hash,
  Zeitpunkte von Registrierung und letzter Anmeldung
- E-Mail gilt als bestätigt, weil „Confirm email“ ausgeschaltet ist (AC-1)

Jedes Profil (Tabelle profiles) hat:
- ID (UUID, Pflicht, Primärschlüssel) = ID des Kontos; Fremdschlüssel auf das Konto,
  wird mit dem Konto gelöscht (Löschweitergabe)
- Registrierungszeitpunkt (Zeitstempel mit Zeitzone, Pflicht, Standard: jetzt)
- sonst nichts (Product Decision: minimal)
- Entsteht automatisch: Ein Datenbank-Trigger legt beim Anlegen eines Kontos genau ein Profil an (AC-2)
- Gehört: genau einem Konto
- Kept until: das Konto gelöscht wird (dann sofort, per Löschweitergabe)

Zugriff (RLS eingeschaltet):
- Lesen: nur angemeldete Nutzer, nur die Zeile mit der eigenen ID (AC-20 Positiv- und Negativfall)
- Anlegen, Ändern, Löschen: für Nutzer gar nicht (nur Trigger bzw. Löschweitergabe)
- Abgemeldete (anon): keinerlei Rechte (AC-21)

Jedes Zähler-Ereignis (Tabelle auth_throttle_events) hat:
- ID (fortlaufende Zahl, Primärschlüssel)
- Bereich (Text, Pflicht, einer von: login_account, login_source, signup_source)
- Schlüssel-Hash (Text, Pflicht, genau 64 Hex-Zeichen = SHA-256 der normalisierten
  E-Mail-Adresse bzw. der Quelle; die E-Mail oder IP selbst wird nicht gespeichert)
- Art (Text, Pflicht, einer von: laufend, fehlgeschlagen, registrierung)
  „laufend“ = ein Anmeldeversuch ist reserviert, die Antwort von Supabase steht noch aus
- Zeitpunkt (Zeitstempel mit Zeitzone, Pflicht, Standard: jetzt)
- Index auf (Bereich, Schlüssel-Hash, Zeitpunkt)
- Kept until (siehe „Aufräumen“ unten): laufend höchstens 30 Sekunden + 5 Minuten,
  fehlgeschlagen höchstens 20 Minuten, registrierung höchstens 65 Minuten

Jede Sperre (Tabelle auth_throttle_locks) hat:
- Bereich + Schlüssel-Hash (zusammen Primärschlüssel)
- Gesperrt bis (Zeitstempel mit Zeitzone, Pflicht)
- Kept until: höchstens 5 Minuten nach Ende der Sperre

Zugriff auf beide Zähler-Tabellen: RLS eingeschaltet, keine Policies, keine Rechte für
anon und authenticated. Nur der Server mit dem Service-Role-Schlüssel ruft die
Zähler-Funktionen auf. Kein Nutzer kann Zähler lesen, setzen oder zurücksetzen.
```

### Aufräumen der Zählerdaten

Die Zählerdaten werden nach festen Fristen gelöscht, **auch wenn keine weiteren Anfragen kommen**:

- Ein **zeitgesteuerter Job in der Datenbank** (Supabase Cron, Erweiterung `pg_cron`, im Free Plan enthalten) ruft **alle 5 Minuten** die Funktion „Zähler aufräumen“ auf. Die Migration richtet den Job ein. Die Funktion löscht:
  - laufende Reservierungen, die älter als 30 Sekunden sind (verwaiste Versuche, etwa nach einem Serverabsturz),
  - Fehlversuche, die älter als 15 Minuten sind (außerhalb des Zeitfensters von AC-11 und AC-12),
  - Registrierungsversuche, die älter als 60 Minuten sind (außerhalb des Zeitfensters von AC-8),
  - Sperren, deren Ende erreicht ist. Das ist sicher, denn alle Fehlversuche, die zu dieser Sperre geführt haben, liegen bei ihrem Ende schon außerhalb des 15-Minuten-Fensters.
- **Daraus folgt die tatsächliche Höchstdauer** (Frist + höchstens 5 Minuten bis zum nächsten Lauf): Login-Zähler höchstens **20 Minuten**, Registrierungs-Zähler höchstens **65 Minuten**, Sperren höchstens 5 Minuten über ihr Ende hinaus, also höchstens 20 Minuten nach dem fünften Fehlversuch.
- Zusätzlich räumen die Zähler-Funktionen bei jedem Aufruf die abgelaufenen Einträge des betroffenen Schlüssels mit auf. Das ist aber nur eine Ergänzung, die Fristen garantiert der Job.
- Supabase hält ein Protokoll der Job-Läufe (`cron.job_run_details`) und räumt es selbst nie auf. Ein zweiter Job löscht es täglich bis auf die letzten 7 Tage. Es enthält nur Zeitpunkt und Erfolg der Läufe, keine Hashes und keine personenbezogenen Daten.
- **Pausiertes Projekt:** Supabase pausiert Free-Projekte erst nach etwa einer Woche mit wenig Aktivität. Bis dahin hat der Job längst alles gelöscht, denn die Zählerdaten sind spätestens 65 Minuten nach der letzten Anfrage weg.

## Behaviors & Access

```
Zähler-Funktionen in der Datenbank (nur service_role darf sie ausführen):
- Anmeldeversuch beginnen (Hash der E-Mail, Hash der Quelle)
  → arbeitet für BEIDE Schlüssel in einer Transaktion und sperrt sie dabei exklusiv,
    immer in derselben Reihenfolge (erst login_account, dann login_source), damit sich
    zwei Aufrufe nicht gegenseitig blockieren. Für jeden Schlüssel:
    a) aktive Sperre → abgelehnt, mit den verbleibenden Sekunden
    b) sonst zählen: Fehlversuche der letzten 15 Minuten (nur die nach dem Ende einer früheren
       Sperre) PLUS laufende Reservierungen, die jünger als 30 Sekunden sind;
       Summe 5 oder mehr → abgelehnt als „Plätze belegt“, ohne Minutenangabe
       (siehe „Parallele Anfragen“)
    Wird einer der beiden Schlüssel abgelehnt, wird nichts eingetragen.
    Sonst wird für beide Schlüssel je eine Reservierung „laufend“ eingetragen
    → erlaubt, mit den beiden Reservierungs-IDs
- Anmeldeversuch abschließen (Reservierungs-IDs, Ergebnis)
  → Ergebnis „erfolgreich“ oder „nicht gezählt“: beide Reservierungen werden gelöscht
  → Ergebnis „fehlgeschlagen“: beide werden zu Fehlversuchen; erreicht ein Schlüssel damit
    5 Fehlversuche und hat er keine aktive Sperre, wird er gesperrt bis „jetzt + 15 Minuten“
    (jetzt = Zeitpunkt des fünften Fehlversuchs, AC-11)
- Registrierungsversuch verbuchen (Hash der Quelle) → in einer Transaktion mit exklusiver
  Sperre auf den Schlüssel: Versuche der letzten 60 Minuten zählen; bei 5 oder mehr abgelehnt,
  mit Sekunden bis zum nächsten freien Versuch; sonst Versuch eintragen und erlauben.
- Zähler aufräumen → siehe „Aufräumen der Zählerdaten“; nur für den Cron-Job

Registrieren (signUp) — jeder Abgemeldete:
1. Eingaben serverseitig prüfen (Schema); Fehler → Feldfehler, nichts wird gezählt (AC-3, AC-4)
2. Registrierungsversuch für die Quelle verbuchen; abgelehnt → AC-8-Meldung
3. Supabase-Registrierung mit E-Mail, Passwort und Bot-Prüfungs-Token
4. Ergebnis:
   - Erfolg mit Sitzung → weiter zu /dashboard (AC-1); Profil entsteht per Trigger (AC-2)
   - „Nutzer existiert bereits“ → neutrale Meldung aus AC-6, keine Anmeldung
   - „CAPTCHA fehlgeschlagen“ → Meldung aus AC-7
   - „Passwort zu schwach/zu kurz“ → Feldfehler am Passwort (AC-3, Sicherheitsnetz)
   - Supabase nicht erreichbar / Zeitüberschreitung nach 10 Sekunden / Serverfehler → EC-1
   - Supabase-eigenes Limit (429) → AC-8-Meldung

Anmelden (signIn) — jeder Abgemeldete:
1. Eingaben serverseitig prüfen; Fehler → Feldfehler, nichts wird gezählt
2. „Anmeldeversuch beginnen“ für login_account (Hash der E-Mail) und login_source (Hash der
   Quelle). Supabase wird bei einer Ablehnung gar nicht aufgerufen:
   - aktive Sperre → AC-11-Meldung mit den aufgerundeten Restminuten (bei zwei Sperren die längere)
   - nur „Plätze belegt“ (keine aktive Sperre) → „Bitte versuche es gleich erneut.“
3. Supabase-Anmeldung mit E-Mail, Passwort und Bot-Prüfungs-Token
4. „Anmeldeversuch abschließen“ mit dem Ergebnis, danach:
   - Erfolg → „erfolgreich“ → weiter zu /dashboard (AC-9, AC-13)
   - „Ungültige Zugangsdaten“ (gleich für unbekannte E-Mail und falsches Passwort) →
     „fehlgeschlagen“ → Meldung aus AC-10
     (auch beim fünften Fehlversuch; die Sperre greift ab dem nächsten Versuch)
   - „CAPTCHA fehlgeschlagen“ → „nicht gezählt“ → Meldung aus AC-7 (AC-7: kein Fehlversuch)
   - Supabase-eigenes Limit (429) → „nicht gezählt“ → „Zu viele Anmeldeversuche. Bitte versuche es in einigen Minuten erneut.“
   - nicht erreichbar / Zeitüberschreitung / Serverfehler → „nicht gezählt“ → EC-1
   Schlägt das Abschließen selbst fehl (Datenbank kurz weg), verfällt die Reservierung nach
   30 Sekunden von allein und zählt nicht als Fehlversuch.

Abmelden (signOut) — nur Angemeldete:
- Beendet alle Sitzungen des Nutzers (Bereich „global“), damit auch andere Tabs bei der
  nächsten Aktion abgemeldet sind (EC-4) → weiter zu /login?notice=signed-out (AC-17)

Konto löschen (deleteAccount) — nur Angemeldete, nur das eigene Konto:
1. requireUser() ermittelt die eigene Konto-ID beim Auth-Server; es wird nie eine ID aus
   dem Formular übernommen
2. Konto über die Admin-Schnittstelle endgültig löschen (keine „weiche“ Löschung);
   das Profil verschwindet per Löschweitergabe (AC-22)
3. Sitzungs-Cookies im Browser entfernen → weiter zu /login?notice=account-deleted
4. Schlägt die Löschung fehl → Meldung im Dialog „Das Konto konnte gerade nicht gelöscht
   werden. Bitte versuche es erneut.“, der Nutzer bleibt angemeldet, nichts ist halb gelöscht
   (es gibt nur den einen Löschaufruf, der Rest folgt per Löschweitergabe)

Geschützter Bereich (/dashboard und alles unter dem geschützten Layout):
- Die Weiterleitung (proxy) prüft schnell anhand des Sitzungs-Tokens.
- Verbindlich prüft requireUser() beim Auth-Server — auch ein noch nicht abgelaufenes Token
  eines inzwischen gelöschten oder abgemeldeten Kontos wird so abgelehnt (EC-4).
- Abgelehnt → /login, mit notice=session-expired, wenn vorher Sitzungs-Cookies da waren (AC-18).

Abgelehnt wird: jede Aktion ohne gültige Anmeldung; jeder Zugriff auf ein fremdes Profil
(RLS liefert keine Zeile); jeder direkte Aufruf der Zähler-Funktionen ohne Service-Role-Schlüssel.
```

### Parallele Anfragen

Ohne Vorkehrung würden zehn gleichzeitig abgeschickte Anmeldeversuche alle die Prüfung „noch keine Sperre“ passieren, bevor der erste Fehlversuch verbucht ist. Dann kämen mehr als fünf Passwortprüfungen bei Supabase an. Deshalb wird **vor** dem Aufruf von Supabase ein Platz reserviert, und zwar atomar:

- „Anmeldeversuch beginnen“ sperrt die Zeilen beider Schlüssel exklusiv für die Dauer der Transaktion. Gleichzeitige Anfragen für dieselbe E-Mail-Adresse oder Quelle laufen dadurch **nacheinander** durch diese Prüfung, nicht gleichzeitig.
- **Die Grenze von 5 gilt für laufende Versuche und bereits gezählte Fehlversuche zusammen.** Sind es zusammen schon 5, wird abgelehnt. **Garantie:** Pro E-Mail-Adresse und pro Quelle erreichen in einem 15-Minuten-Fenster höchstens 5 Passwortprüfungen über PlanWetter Supabase, auch bei gleichzeitigen Anfragen.
- **Zwei verschiedene Meldungen:**
  - **Sperre aktiv** (5 Fehlversuche sind verbucht): „Zu viele Anmeldeversuche. Bitte versuche es in X Minuten erneut.“ mit den Restminuten (AC-11, AC-12). Nur in diesem Fall nennt die App Minuten.
  - **Plätze nur belegt** (die Grenze ist durch laufende Versuche erreicht, aber es gibt noch keine Sperre): „Bitte versuche es gleich erneut.“ Ob eine Sperre entsteht, entscheidet sich erst, wenn die laufenden Versuche zurückkommen. Werden sie zu Fehlversuchen, beginnt die Sperre, und der nächste Versuch bekommt die Meldung mit Restminuten. Gehen sie gut aus, ist der nächste Versuch sofort möglich.
- Eine Reservierung, die nie abgeschlossen wird (Absturz, Abbruch), zählt nach 30 Sekunden nicht mehr mit. Das ist mehr als das Zeitlimit von 10 Sekunden für Supabase.
- **Erfolgreiche Anmeldungen geben ihren Platz sofort wieder frei.** Dasselbe gilt für nicht gezählte Ergebnisse (CAPTCHA, Dienstausfall).

**Bestimmung der Quelle:** Die Quelle ist die Client-Adresse aus dem Kopfeintrag `x-forwarded-for` beziehungsweise `x-real-ip`. Fehlt sie, gilt der feste Wert `unknown`. Die App läuft nur lokal und ohne vorgeschalteten Proxy. Damit sind alle Tester eine einzige Quelle, und ein Angreifer könnte den Kopfeintrag selbst setzen. Der Zähler pro Quelle ist deshalb eine zusätzliche Bremse. Den eigentlichen Schutz bilden die Sperre pro Konto und das CAPTCHA, das jeden Versuch einzeln prüft. `/build` prüft mit einem gezielten Test, welchen Wert `next dev`/`next start` liefert, und nimmt den vom Server gesetzten (letzten) Eintrag, nicht den vom Client gelieferten (siehe Open Questions).

### Feste Meldungen (Abbildung in `auth.rules.ts`)

| Situation | Meldung | AC/EC |
|---|---|---|
| Ungültige Zugangsdaten | „E-Mail-Adresse oder Passwort ist falsch.“ | AC-10 |
| Sperre aktiv | „Zu viele Anmeldeversuche. Bitte versuche es in X Minuten erneut.“ (X aufgerundet, mindestens 1; nur bei aktiver Sperre) | AC-11, AC-12 |
| Plätze durch laufende Versuche belegt, keine Sperre | „Bitte versuche es gleich erneut.“ | AC-11, AC-12 (gleichzeitige Anfragen) |
| E-Mail schon registriert | „Die Registrierung war mit diesen Angaben nicht möglich. Falls du bereits ein Konto hast, melde dich an.“ + Link | AC-6 |
| Bot-Prüfung gescheitert oder fehlt | „Die Sicherheitsprüfung ist fehlgeschlagen. Bitte warte, bis sie abgeschlossen ist, und versuche es erneut.“ | AC-7 |
| Registrierungslimit | „Zu viele Registrierungen. Bitte versuche es später erneut.“ | AC-8 |
| Dienst nicht erreichbar | „Die Anmeldung ist gerade nicht möglich. Bitte versuche es später erneut.“ | EC-1 |
| Hinweis nach Abmelden | „Du wurdest abgemeldet“ | AC-17 |
| Hinweis Sitzung abgelaufen | „Deine Sitzung ist abgelaufen. Bitte melde dich erneut an.“ | AC-18 |
| Hinweis nach Kontolöschung | „Dein Konto wurde gelöscht.“ | AC-22 |

## Quality and Failure Behavior

Für Zeit, Last und Verfügbarkeit verspricht die Spec keine Werte. Die Tabelle nennt deshalb nur, was die zeitkritischen Kriterien absichert.

| AC/EC | Conditions and measurable bound | Mechanism | Planned verification |
| --- | --- | --- | --- |
| AC-11, AC-12, EC-5 | 5 Fehlversuche in 15 Minuten → Sperre genau 15 Minuten ab dem 5. Fehlversuch, Anzeige der aufgerundeten Restminuten | Zähler-Funktionen in der Datenbank, Rundung in `auth.rules.ts` | Unit-Tests für die Rundung mit festgelegter Uhrzeit. `/qa`: Versuchsschleife gegen die laufende App (6× falsches Passwort für ein Konto, 6× für verschiedene Konten), dazu eine Datenbankprüfung, dass die Sperre nach Ablauf endet |
| AC-11, AC-12 (gleichzeitig) | 10 gleichzeitig abgeschickte Anmeldeversuche mit falschem Passwort für **dieselbe** E-Mail-Adresse → genau 5 erhalten die Meldung aus AC-10, die übrigen 5 werden abgelehnt, ohne Supabase zu erreichen. Jede dieser Ablehnungen lautet „Bitte versuche es gleich erneut.“, solange noch keine Sperre aktiv ist, und erst bei aktiver Sperre „… in X Minuten erneut.“. Keine Antwort nennt Minuten, bevor die Sperre in der Datenbank steht. Danach gibt es für diese Adresse genau 5 Fehlversuche, keine laufenden Reservierungen und eine aktive Sperre. Der 11. Versuch, auch mit richtigem Passwort, bekommt die Meldung mit X = 15 bzw. 14. **Freigabe:** 5 gleichzeitige Versuche mit **richtigem** Passwort plus 1 weiterer → alle erfolgreich, keine Sperre, keine Reservierung bleibt übrig. Gleicher Ablauf mit 10 verschiedenen E-Mail-Adressen von derselben Quelle (AC-12). | „Anmeldeversuch beginnen“ reserviert atomar mit exklusiver Sperre pro Schlüssel; Erfolg gibt den Platz frei (siehe „Parallele Anfragen“) | `/qa`: Skript schickt die Anfragen gleichzeitig an die laufende App (Cloudflare-Testschlüssel „besteht immer“), ordnet jede Antwort ihrem Zeitpunkt zu und vergleicht ihn mit dem Zeitpunkt der Sperre in der Datenbank. Zusätzlich ein Datenbanktest, der „Anmeldeversuch beginnen“ aus zwei parallelen Verbindungen aufruft. Ein Unit-Test prüft die Abbildung „Plätze belegt“ → „gleich erneut“ und „Sperre aktiv“ → Restminuten. |
| Löschfrist Login-Zähler | Bei regulär laufendem Cron sind Login-Fehlversuche, Reservierungen und Sperren nach spätestens 20 Minuten gelöscht, auch ohne weitere Anfragen | Cron-Job „Zähler aufräumen“ alle 5 Minuten | `/qa`: (1) Der Job ist eingerichtet und seine letzten Läufe sind erfolgreich (`cron.job`, `cron.job_run_details`). (2) Für eine eigens angelegte Test-E-Mail-Adresse 5 Fehlversuche erzeugen und sich die IDs der Login-Einträge und der Sperre merken. Nach 20 Minuten ohne weitere Anfragen prüfen, dass **genau diese Einträge** fehlen. Registrierungs-Zähler werden in diesem Test nicht geprüft, sie dürfen länger bleiben. (3) Funktionstest: Zurückdatierte Login-Einträge (älter als 15 Minuten bzw. Reservierungen älter als 30 Sekunden) anlegen, die Aufräum-Funktion einmal aufrufen und prüfen, dass genau diese fehlen und jüngere bleiben. |
| Löschfrist Registrierungs-Zähler | Registrierungsversuche sind nach spätestens 65 Minuten gelöscht | derselbe Cron-Job | `/qa`, getrennt vom Login-Test: (1) Funktionstest mit zurückdatierten Registrierungsversuchen (älter bzw. jünger als 60 Minuten), Aufräum-Funktion aufrufen, nur die älteren fehlen. (2) Stichprobe: einen Registrierungsversuch erzeugen, seine ID merken, nach 65 Minuten prüfen, dass er fehlt. |
| AC-8 | 6. Registrierung derselben Quelle in 60 Minuten wird abgelehnt | Registrierungs-Zähler in der Datenbank | `/qa`-Versuchsschleife mit Cloudflare-Testschlüssel „besteht immer“ |
| EC-3 | Zwei gleichzeitige Registrierungen derselben E-Mail → genau 1 Konto, 1 Profil | E-Mail-Eindeutigkeit in Supabase Auth; Profil-Primärschlüssel = Konto-ID | `/qa`: zwei parallele Anfragen, danach genau eine Zeile prüfen |
| EC-2 | Doppelklick → keine zweite Anfrage | Button während des Sendens gesperrt; Registrierung zusätzlich durch die eindeutige E-Mail abgesichert | Komponententest (Button deaktiviert, Aktion einmal aufgerufen) |
| EC-1 | Supabase antwortet nicht innerhalb von 10 Sekunden oder ist nicht erreichbar → feste Meldung, die E-Mail-Adresse bleibt im Formular, nur das Passwortfeld ist leer | Zeitlimit beim Aufruf → feste Meldung; Formular leert nur das Passwortfeld | Unit-Test der Fehlerabbildung mit simuliertem Fehler; Komponententest: Nach der EC-1-Antwort steht die E-Mail-Adresse noch im Feld, das Passwortfeld ist leer |
| AC-20, AC-21 | A liest eigenes Profil, B ebenso; A sieht/ändert B nicht; anon sieht nichts | RLS-Policy „nur eigene Zeile, nur lesen“ | `/qa` mit zwei Testkonten direkt gegen die Datenbank-API (öffentlicher Schlüssel und je ein Nutzer-Token) |

**Fehlerarten:**
- **Erwartete Ablehnung** (Validierung, falsche Zugangsdaten, Sperre, CAPTCHA, E-Mail vergeben): Die Server Action gibt ein Ergebnis mit festem Code und fester deutscher Meldung zurück. Das ist keine Ausnahme und wird nicht protokolliert.
- **Verweigerung** (keine oder ungültige Sitzung): Es geht immer zur Anmeldung, ohne Hinweis darauf, ob ein Konto existiert.
- **Externer Fehler** (Supabase oder Cloudflare nicht erreichbar, Zeitüberschreitung, 5xx): Die Meldung aus EC-1 erscheint. Es gibt keine automatische Wiederholung, weil die Tokens nur einmal gelten. Der Nutzer versucht es selbst erneut. Es wird **eine** Serverlog-Zeile mit Fehlercode geschrieben, **ohne** E-Mail-Adresse, Passwort, Token oder IP.
- **Unerwarteter Fehler:** Er landet in `src/app/error.tsx` und zeigt eine Meldung ohne technische Details. Next.js protokolliert ihn einmal auf dem Server.

## Datenschutzhinweise (Inhalt für AC-23)

Die Seite `/privacy` nennt in einfachen Worten:
1. **Verantwortlicher:** „Studentisches Praxisprojekt. Der Verantwortliche und ein Kontaktweg werden benannt, bevor die App mit echten Nutzern betrieben wird.“
2. **Welche Daten und wozu:** E-Mail-Adresse und Passwort (verschlüsselt gespeichert) für das Konto. Zeitpunkte von Registrierung und Anmeldung. Zum Schutz vor Missbrauch kurzzeitig ein nicht umkehrbar verschlüsselter Fingerabdruck von E-Mail-Adresse und Quelle sowie die Daten der Bot-Prüfung. Ein technisch notwendiges Sitzungs-Cookie.
3. **Dienste:** Supabase (Datenbank und Anmeldung, Server in Frankfurt, US-Unternehmen) und Cloudflare Turnstile (Bot-Prüfung, US-Unternehmen; verarbeitet IP-Adresse sowie Browser- und Geräteeigenschaften). Keine Analyse, kein Tracking, keine Werbung.
4. **Speicherdauer:** Konto und Profil bis zur Löschung, dann sofort. Die Zähler des Missbrauchsschutzes werden automatisch gelöscht: beim Login nach höchstens 20 Minuten, bei der Registrierung nach höchstens 65 Minuten. Server- und Anmeldeprotokolle bei Supabase 1 Tag. Im kostenlosen Tarif gibt es keine abrufbaren Datenbank-Backups.
5. **Konto löschen:** Nach der Anmeldung über das Konto-Menü in der Kopfzeile → „Konto löschen“ → bestätigen.
6. **Rechte:** Auskunft, Berichtigung, Löschung, Übertragbarkeit, Widerspruch (Art. 15 bis 21 DSGVO) und Beschwerde bei einer Datenschutzaufsichtsbehörde.

Den Text liefert `/build` nach dieser Vorlage. Ändert sich ein Dienst oder eine Frist, ändert sich auch der Text, und `docs/privacy.md` ist dafür die Quelle.

## Dependencies

- `@marsidev/react-turnstile`: React-Baustein für das Cloudflare-Turnstile-Widget. Liefert das Token, das Supabase prüft, und lässt sich nach jedem Absenden zurücksetzen.
- `supabase` (Entwicklungsabhängigkeit): die Supabase-CLI. Damit werden die Migrationsdateien angelegt und mit `db push` auf das Projekt übertragen. Die CLI ist auf dem Rechner bisher nicht installiert.

Alles Weitere ist schon vorhanden: `@supabase/ssr`, `@supabase/supabase-js`, `zod`, `react-hook-form`, `@hookform/resolvers`, `next-themes`, `sonner`, `lucide-react` und die shadcn-Bausteine.

## Settings the user makes

| Setting | Where | When | Value | Why | → AC |
| --- | --- | --- | --- | --- | --- |
| E-Mail-Bestätigung aus | Supabase → Authentication → Sign In / Providers → Email → „Confirm email“ | now | aus | Nach der Registrierung sofort angemeldet | AC-1 |
| Registrierung erlaubt | Supabase → Authentication → Sign In / Providers → „Allow new users to sign up“ | now | an | Ohne diese Einstellung ist keine Registrierung möglich | AC-1 |
| Passwortregeln | Supabase → Authentication → Sign In / Providers → Email | now | Mindestlänge 8, keine Zeichenklassen-Pflicht | Sicherheitsnetz zur App-Prüfung | AC-3 |
| Prüfung gegen geleakte Passwörter | Supabase → Authentication → Attack Protection | now | aus (nur im bezahlten Plan) | Product Decision „keine Kosten“ | — |
| Turnstile-Widget anlegen | Cloudflare-Dashboard → Turnstile → Add widget | now | Hostname `localhost`, Modus „Managed“. Site-Key in `.env.local` als `NEXT_PUBLIC_TURNSTILE_SITE_KEY` | Bot-Prüfung | AC-7 |
| CAPTCHA einschalten | Supabase → Authentication → Attack Protection → Enable Captcha | now | Anbieter Cloudflare Turnstile, Secret aus dem Cloudflare-Widget (nur hier eintragen) | Prüft das Token bei Registrierung und Anmeldung, auch bei direkten Aufrufen | AC-7, AC-11 |
| Supabase-Limits | Supabase → Authentication → Rate Limits | now | Standardwerte lassen (Anmelden und Registrieren 30 pro 5 Minuten, Passwort-Login 150 pro 5 Minuten, pro IP) | Sicherheitsnetz. Die App-Zähler setzen die Spec-Werte durch | AC-8, AC-11, AC-12 |
| Audit-Logs nicht in der Datenbank | Supabase → Authentication → Audit Logs → „Write audit logs to the database“ | now | aus | Keine IP-Einträge in der eigenen Datenbank, die eine Kontolöschung überdauern | AC-23 |
| Service-Role-Schlüssel eintragen | Supabase → Project Settings → API Keys → `service_role`/Secret key, in `.env.local` als `SUPABASE_SERVICE_ROLE_KEY` | now | — (privat eintragen, nie in den Chat) | Kontolöschung und Zähler-Funktionen | AC-8, AC-11, AC-12, AC-22 |
| Migrationen übertragen | Terminal: `npx supabase login`, `npx supabase link --project-ref <ref>`, `npx supabase db push` | now | — | Tabellen, RLS, Trigger und Funktionen ins Projekt bringen. Es berührt das einzige (Live-)Projekt, deshalb führst du es aus | AC-2, AC-8, AC-11, AC-12, AC-20–22 |
| AVV mit Supabase | Supabase → Organization Settings → Legal Documents | now | annehmen | Art. 28 DSGVO, offener Punkt in `docs/privacy.md` | AC-23 |

Für automatisierte Prüfungen (`/qa`) wird vorübergehend auf die Cloudflare-**Testschlüssel** umgestellt: Site-Key in `.env.local` und Secret in Supabase, entweder „besteht immer“ oder „scheitert immer“. Auch das macht der Nutzer. Danach stellt er wieder auf den echten Schlüssel zurück.

## Technical Decisions

| Decision | Rationale | Alternative considered | Trade-off | Date |
| --- | --- | --- | --- | --- |
| **CAPTCHA (Turnstile über Supabase) bei Registrierung und Anmeldung.** Nutzerentscheidung, per `/refine PROJ-1` in AC-7 übernommen | Laut Doku gilt das Supabase-CAPTCHA immer für beide. Nur so braucht auch ein direkter Aufruf an der App vorbei pro Versuch ein gültiges Token. Sonst ließe sich die Sperre pro Konto (AC-11) mit dem öffentlichen Schlüssel umgehen. | Eigene Turnstile-Prüfung nur bei der Registrierung, öffentliche Registrierung aus, Konten über die Admin-API, Login ohne CAPTCHA | Kleine Reibung beim Login (meist unsichtbar). Dafür fällt die ganze Klasse der automatisierten Rateversuche weg. **Tragend:** Ein späteres Abschalten öffnet die Umgehung wieder. | 2026-12-07 |
| Cloudflare Turnstile statt hCaptcha | Kostenlos, meist ohne Rätsel, offizielle Testschlüssel für „besteht immer“ und „scheitert immer“ (wichtig für AC-7 und `/qa`) | hCaptcha | US-Anbieter (Datenschutzfrage in `docs/privacy.md` offen) | 2026-12-07 |
| Login, Registrierung, Abmelden und Löschen als Server Actions | Der Stack-Pack schreibt den serverseitigen Ablauf vor: Zugangsdaten landen nie in der URL, und die App-Zähler sitzen davor | Aufruf von Supabase direkt aus dem Browser | Supabase sieht nur die Server-IP, deshalb braucht es eigene Zähler (nächste Zeile) | 2026-12-07 |
| Zähler für den Anmeldeschutz in der Supabase-Datenbank (zwei Tabellen und drei Funktionen) | Kein zusätzlicher Dienst, keine zusätzlichen Kosten, kein neuer Auftragsverarbeiter, Daten bleiben in Frankfurt. Die Funktionen arbeiten pro Schlüssel nacheinander, damit parallele Versuche nicht durchrutschen. | Upstash Redis (Empfehlung im Stack-Pack) | Etwas mehr Datenbanklogik. Jede Anmeldung kostet 2 bis 3 zusätzliche Datenbank-Aufrufe, bei 1 bis 5 Testkonten unerheblich. | 2026-12-07 |
| Gezählt werden **Fehlversuche** (Login) und **Versuche** (Registrierung), nicht jede Anfrage. Laufende Login-Versuche zählen nur, solange sie laufen. | So steht es in der Spec: AC-11 sagt „fehlgeschlagene Versuche“, AC-8 sagt „versucht“. Ein erfolgreicher Login verbraucht nichts. Die kurzzeitige Reservierung schützt nur vor gleichzeitigen Anfragen. | Jede Anfrage vor der Prüfung zählen (Pack-Empfehlung) | Ein langsamer Treffer zwischen Fehlversuchen zählt nicht mit. Abgedeckt, weil jeder Versuch ein frisches CAPTCHA braucht. | 2026-12-07 |
| E-Mail-Adresse und Quelle nur als SHA-256-Hash speichern, höchstens 65 Minuten | Datensparsamkeit. Der Zähler braucht nur die Gleichheit, nicht den Klartext. | Klartext speichern | Ein Hash einer IPv4-Adresse ließe sich durch Ausprobieren zurückrechnen. Akzeptiert, weil er nach spätestens 65 Minuten gelöscht wird. | 2026-12-07 |
| Gleichzeitige Anmeldeversuche: Platz vor dem Aufruf von Supabase atomar reservieren. Die Grenze von 5 gilt für laufende Versuche und Fehlversuche zusammen, Erfolg gibt den Platz frei. | Nur so hält die Grenze von 5 Versuchen auch, wenn Anfragen gleichzeitig ankommen. Eine reine Prüfung vor dem Aufruf ließe parallele Anfragen alle durch. Eigene Meldung „Bitte versuche es gleich erneut.“, solange nur Plätze belegt sind (Nutzervorgabe 2026-12-07). Restminuten nennt die App nur bei einer tatsächlich aktiven Sperre, damit die Angabe stimmt. | Erst prüfen, danach verbuchen (vorheriger Entwurf); bei belegten Plätzen „in 15 Minuten“ anzeigen (verworfen: nennt eine Sperre, die es noch nicht gibt) | Ein zweiter Datenbankaufruf pro Anmeldung (Abschließen). Eine Meldung mehr. | 2026-12-07 |
| Zählerdaten per Cron-Job in der Datenbank alle 5 Minuten löschen | Die Fristen in den Datenschutzhinweisen müssen auch gelten, wenn keine Anfragen mehr kommen. `pg_cron` ist im Free Plan enthalten und braucht keinen weiteren Dienst. | Aufräumen nur bei Anfragen (vorheriger Entwurf): Daten blieben ohne Anfragen beliebig lange liegen; externer Zeitplaner (z. B. Vercel Schedules): es gibt kein Hosting | Daten liegen bis zu 5 Minuten über ihrer Frist. Fällt der Job aus, fällt das nur in der Job-Übersicht auf; `/qa` prüft deshalb die Läufe. | 2026-12-07 |
| Bei Fehlern bleibt die E-Mail-Adresse stehen, nur das Passwort wird geleert | So verlangt es EC-1. Für die übrigen Ablehnungen gilt dasselbe, damit sich das Formular einheitlich verhält. Das Passwort steht nie länger als nötig im Formular. | Beide Felder leeren (vorheriger Entwurf, widersprach EC-1) | — | 2026-12-07 |
| Service-Role-Schlüssel nur in `src/lib/supabase/admin.ts`, nur für Zähler und Löschung | Die Kontolöschung braucht laut Doku die Admin-API. Die Zähler dürfen für Abgemeldete nicht aufrufbar sein, sonst könnte jeder fremde Konten sperren. | Datenbank-Funktion „eigenes Konto löschen“ mit erhöhten Rechten, Zähler-Funktionen für anon freigeben | Ein mächtiger Schlüssel auf dem Server. Er ist durch `server-only` abgesichert und hat kein `NEXT_PUBLIC_`. | 2026-12-07 |
| Profil per Datenbank-Trigger, Löschweitergabe vom Konto zum Profil | Supabase-Empfehlung. Garantiert genau ein Profil pro Konto (AC-2, EC-3) und das Löschen in einem Schritt (AC-22). PROJ-2 und PROJ-3 hängen ihre Tabellen genauso an. | Profil in der Server Action anlegen | Der Trigger ist Datenbanklogik. Schlägt er fehl, schlägt die ganze Registrierung fehl, was gewollt ist. **Tragend:** Die Löschweitergabe ist endgültig. | 2026-12-07 |
| Endgültiges Löschen (keine „weiche“ Löschung) | AC-22 verlangt die Löschung aus dem laufenden System. Bei einer weichen Löschung blieben Daten erhalten. | Weiche Löschung | Nicht rückgängig zu machen, dafür gibt es den Bestätigungsdialog | 2026-12-07 |
| Verbindliche Prüfung im geschützten Bereich beim Auth-Server (`requireUser`), die Weiterleitung nur anhand des Tokens | Ein Sitzungs-Token bleibt laut Supabase bis zu seinem Ablauf gültig, auch wenn das Konto inzwischen gelöscht oder global abgemeldet ist. Nur die Rückfrage beim Auth-Server erfüllt EC-4 sofort. | Überall nur das Token prüfen | Pro Seitenaufruf eine zusätzliche Anfrage an Supabase, bei der geringen Last unerheblich | 2026-12-07 |
| Abmelden mit Bereich „global“ | Beendet auch die Sitzungen in anderen Tabs und Browsern (EC-4) | Nur die aktuelle Sitzung beenden | Wer an zwei Geräten angemeldet ist, wird an beiden abgemeldet. Für ein Testprojekt gewollt. | 2026-12-07 |
| Hinweise nach Weiterleitung über den URL-Parameter `notice` mit festen Werten | Einfach, ohne zusätzlichen Speicher. Enthält keine personenbezogenen Daten. Unbekannte Werte werden ignoriert. | Kurzlebiges Cookie für Flash-Meldungen | Der Hinweis erscheint erneut, wenn jemand die URL neu lädt. Harmlos. | 2026-12-07 |
| Zurück-Taste nach dem Abmelden: geschützte Seiten „nicht zwischenspeichern“ und Neuladen beim Wiederherstellen aus dem Browser-Zwischenspeicher | Browser zeigen Seiten sonst ohne neue Anfrage aus dem Zwischenspeicher. Beides zusammen erfüllt AC-17. | Nur der Kopfeintrag | Ein kleiner Client-Baustein im geschützten Layout | 2026-12-07 |
| Zeitlimit 10 Sekunden für Aufrufe an Supabase | Ohne Limit würde ein hängender Dienst das Formular endlos laden lassen. 10 Sekunden reichen bei normaler Verbindung locker. | Kein Limit | Bei sehr langsamer Verbindung kann ein eigentlich erfolgreicher Versuch als Fehler (EC-1) erscheinen. | 2026-12-07 |
| Sitzungsdauer nach Supabase-Standard (Zugriffstoken 1 Stunde, wird automatisch erneuert, kein festes Höchstalter) | AC-16 verlangt eine Anmeldung, die über Browser-Neustarts erhalten bleibt. Zeitlich begrenzte Sitzungen gibt es erst im bezahlten Plan. | Feste Höchstdauer | Eine Sitzung „läuft ab“ (AC-18) in der Praxis vor allem durch globales Abmelden oder Kontolöschung in einem anderen Tab | 2026-12-07 |
| Migrationen mit der Supabase-CLI über `npx` | ADR-001: Das Schema liegt als Dateien im Repo. Die CLI ist nicht installiert, als Entwicklungsabhängigkeit ist sie reproduzierbar. | Statements im SQL-Editor einfügen | `db push` berührt das einzige Projekt und wird deshalb vom Nutzer ausgeführt | 2026-12-07 |
| Design-Tokens, Inter, `lang="de"`, Hell- und Dunkelmodus nach Systemeinstellung (ohne Umschalter) | `docs/design-system.md` sieht vor, dass PROJ-1 die Tokens umsetzt. PROJ-1 baut die App-Shell. | Später mit PROJ-2 | — | 2026-12-07 |

Projektweite Entscheidungen: ADR-001 (ein Supabase-Projekt). Eine neue ADR ist nicht nötig. `requireUser()` und die Löschweitergabe sind wiederverwendbare Muster und werden in `docs/app-shell.md` bzw. `docs/data-model.md` für PROJ-2 und PROJ-3 festgehalten.

## Open Questions

- [x] `/build`: Gezielt prüfen, welchen Wert `x-forwarded-for` bzw. `x-real-ip` unter `next dev` und `next start` liefert. Kann der Client ihn frei setzen, wird der Schlüssel für die Quelle der vom Server gesetzte letzte Eintrag. Gibt es keinen vertrauenswürdigen Eintrag, ist er der feste Wert `local`. Das Ergebnis kommt in dieses Design. → Geklärt: Der Client kann den Wert frei setzen, die Quelle ist `local` (siehe Umsetzungsnotizen, 2026-12-07)
- [ ] Hält Supabase im Free Plan interne Kopien (Backups, Logs) über die dokumentierten Fristen hinaus? Das sagt die Doku nicht. Es steht als offener Punkt in `docs/privacy.md` und betrifft den Text in AC-23.

## Umsetzungsnotizen (`/build`, 2026-12-07)

- **Quelle für den Anmeldeschutz ist der feste Wert `local`.** Next.js setzt `x-forwarded-for` nur, wenn der Client keinen Wert mitschickt (`req.headers['x-forwarded-for'] ??= socket.remoteAddress` in `base-server.js`). Einen mitgeschickten Wert übernimmt es unverändert, ohne vertrauenswürdigen letzten Eintrag. Ohne Proxy davor ist der Kopf also frei fälschbar. AC-12 gilt damit für alle Anfragen über diese lokale Instanz gemeinsam. Das reicht für den lokalen Betrieb ohne Deployment. Bei einem echten Deployment hinter einem vertrauenswürdigen Proxy wird die Quelle aus dessen Kopf bestimmt (`throttle.data.ts` → `SOURCE_KEY`). Der Text der Datenschutzhinweise nennt weiter „E-Mail-Adresse und Quelle“, damit er dann nicht nachgezogen werden muss. Er beschreibt eher mehr als heute gespeichert wird.
- **Supabase-Konfiguration heißt `supabase/config.jsonc`** statt `config.toml`: Die installierte Supabase-CLI legt bei `supabase init` dieses Format an. Inhaltlich gleich. `supabase config push` wird nicht verwendet, die Dashboard-Einstellungen bleiben Nutzer-Aufgaben (U1 bis U7).
- **SQL nur gegen PGlite geprüft.** Die Migrationen wurden lokal mit PGlite ausgeführt (Tabellen, RLS, Funktionen, Rechte). Gegen das gehostete Projekt laufen sie erst mit U8. `pg_cron` gibt es in PGlite nicht, die Jobs prüft erst `/qa` am gehosteten Projekt.
- **Ebene 4 und die Oberfläche sind gegen Test-Doubles getestet.** Echte Aufrufe an Supabase und Turnstile sind erst nach U2, U3, U6 und U8 möglich. Sie gehören in `/qa`.
- **Beispiel-Env nicht bearbeitet.** Ein Hook blockiert jeden Zugriff auf Env-Dateien, auch auf `.env.local.example`. Die Variablennamen `NEXT_PUBLIC_TURNSTILE_SITE_KEY` und `SUPABASE_SERVICE_ROLE_KEY` stehen deshalb im README und in der Übergabe. Der Nutzer trägt sie mit Platzhalterwerten in die Beispieldatei ein.
- **Sperrmeldung immer mit „Minuten“**, auch bei einer Restminute, wörtlich nach AC-11.
- **Abmelden mit Rückfall:** Schlägt das globale Abmelden bei Supabase fehl, löscht die App trotzdem die Sitzungs-Cookies im eigenen Browser und leitet mit dem Hinweis weiter. Die anderen Sitzungen enden dann spätestens mit dem Ablauf des Zugriffstokens (EC-4).
- **Button der Registrierung heißt „Konto anlegen“** wie im Komponentenbaum, die Überschrift „Registrieren“.
- **[P]-Aufgaben inline und nacheinander gebaut**, nicht als parallele Sub-Agenten. Die Aufgaben einer Ebene waren klein und teilten Typen aus `auth.rules.ts`. Eine Gegenprobe (Code absichtlich kaputt, Test wird rot) gibt es für jede Testdatei.


## Umsetzungsnotizen Bugfix (`/build`, 2026-12-07)

Behoben aus `qa-report.md`: BUG-1, BUG-2, BUG-4, BUG-5, BUG-6. Je Fehlerart ein Test, zuerst rot gegen den alten Code, dann grün.

- **BUG-1 – Tabellenrechte für `service_role`.** Die Umgehung von RLS ersetzt keine Tabellenrechte. Die erste Throttle-Migration ist schon im gehosteten Projekt, deshalb wird nach vorn korrigiert: `20261208090000_proj1_throttle_grants.sql` vergibt die Rechte auf beide Zählertabellen und die Sequenz. `src/lib/supabase/migrations.test.ts` prüft künftig jede Migration: Zu jedem `revoke all on table` gehört ein `grant` an eine Rolle.
- **BUG-2 – Formulare senden vor der Hydrierung per POST.** Anmelde- und Registrierungsformular haben `method="post"`. So landen E-Mail und Passwort nie in der URL, auch wenn JavaScript noch nicht geladen ist. Das Abmeldeformular (`action={signOut}`) ist schon POST und überträgt keine Zugangsdaten.
- **BUG-4 – keine Umleitungsschleife bei widerrufener Sitzung.** `getClaims()` prüft das Token nur lokal. Auf `/login` und `/signup` fragt der Proxy deshalb vor der Umleitung zum Dashboard den Auth-Server (`getUser()`). Lehnt der ab, löscht er die Cookies lokal (`signOut({ scope: 'local' })`) und zeigt die Seite. Diese zusätzliche Anfrage gibt es nur für angemeldete Aufrufe der beiden Auth-Seiten.
- **BUG-5 – CAPTCHA-Fehlversuche verbrauchen kein Registrierungskontingent.** `record_signup_attempt` gibt jetzt die ID des gezählten Eintrags zurück. Antwortet Supabase mit `captcha_failed`, löscht `release_signup_attempt` genau diesen Eintrag wieder: Migration `20261208090100_proj1_signup_attempt_release.sql`. Gelöscht werden kann nur ein Registrierungseintrag, der jünger als eine Minute ist. Schlägt die Freigabe fehl, bleibt der Versuch gezählt. Das ist die sichere Richtung. Bei der Anmeldung war ein CAPTCHA-Fehler schon `not_counted`.
  - **Restrisiko:** Die reservierten Anmelde-Slots unter dem gemeinsamen Schlüssel `local` bleiben bis zum Abschluss belegt. Parallele, nicht verifizierte Anfragen können deshalb kurz „gleich erneut“ auslösen, zählen aber nicht als Fehlversuch.
  - **Bewusst beibehalten:** Der feste Quellschlüssel `local` bleibt, siehe Umsetzungsnotizen oben.
- **BUG-6 – Sicherheits-Header.** `next.config.ts` setzt auf jeder Antwort:
  - die Header aus `docs/stacks/framework-nextjs.md` (X-Frame-Options, X-Content-Type-Options, Referrer-Policy, Strict-Transport-Security);
  - dazu `Content-Security-Policy: frame-ancestors 'none'`.

  Eine vollständige CSP für Skripte und Styles ist nicht gesetzt. Sie bräuchte den Report-only-Rollout aus `docs/production/security-headers.md`. Lokal geprüft mit `curl -sI /login`: alle fünf Header vorhanden.
- **Migrationen übertragen (erledigt am 2026-12-08):** Beide neuen Migrationen sind per `npx supabase db push` im gehosteten Projekt, geprüft mit `npx supabase migration list --linked` (siehe `qa-report.md`).
