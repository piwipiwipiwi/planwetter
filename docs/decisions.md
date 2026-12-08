# Projektweite Entscheidungen

## ADR-001 — Ein einzelnes Supabase-Cloud-Projekt für Entwicklung und Prüfung

- **Status:** Accepted
- **Datum:** 2026-12-06
- **Geltungsbereich:** alle Features mit Supabase (PROJ-1, PROJ-2, PROJ-3)

**Kontext:** Die Prüfung verlangt eine kostenlose Supabase-Cloud-Instanz. Die App wird nicht öffentlich deployt, und es gibt keine echten Nutzer, sondern nur Testkonten von Entwickler und Prüfer.

**Entscheidung:** Ein gehostetes Supabase-Projekt im Free Plan (Region eu-central-1, Frankfurt) dient für Entwicklung und Prüfung (`Environment strategy: single`). Schemaänderungen liegen als `supabase/migrations/*.sql` im Repository.

**Alternativen:**
- *Zwei Cloud-Projekte (dev/prod):* verworfen. Schema und Schlüssel müssten doppelt gepflegt werden, und ohne echte Nutzer gibt es nichts zu schützen.
- *Lokal (Docker) + Cloud:* verworfen. Mehr Setup und ein zusätzlicher Migrationsschritt vor der Abgabe, ohne dass die Prüfung davon profitiert.

**Konsequenzen:** Entwicklung und Prüfung teilen sich eine Datenbank. Testdaten aus der Entwicklung bleiben sichtbar, bis sie gelöscht werden. `.env.local` enthält die Schlüssel dieses einen Projekts und wird nie committet. Kommen echte Nutzer dazu, ist diese Entscheidung zu ersetzen.

## ADR-002 — Features ohne `/deploy` nach `main` übernehmen, Status bleibt „Approved“

- **Status:** Accepted
- **Datum:** 2026-12-08
- **Geltungsbereich:** alle Features (PROJ-1, PROJ-2, PROJ-3)

**Kontext:** Im Kit führt nur `/deploy` einen Feature-Branch in `main` zusammen und setzt den Status in `features/INDEX.md` auf „Deployed“. Die Prüfung (`docs/Praxisprojekt-Aufgabe.md`) verlangt aber, dass alle drei Features in `features/INDEX.md` auf „Approved“ stehen, und sie verlangt kein Deployment. Die App läuft nur lokal (`docs/PRD.md` → Rahmenbedingungen). Gleichzeitig baut jedes Feature auf dem vorigen auf (PROJ-2 braucht PROJ-1), deshalb muss ein abgenommenes Feature in `main` liegen, bevor der nächste Feature-Branch abzweigt.

**Entscheidung:** Nach bestandenem `/qa` (Status „Approved“) wird der Feature-Branch mit `git merge --no-ff` in `main` übernommen und nach GitHub hochgeladen. `/deploy` wird nicht ausgeführt, der Status in `features/INDEX.md` bleibt „Approved“, und unter „Deployments“ wird kein Release eingetragen. Der Feature-Branch bleibt bestehen, damit der Verlauf nachvollziehbar ist.

**Alternativen:**
- *`/deploy` ausführen:* verworfen. Es setzt den Status auf „Deployed“ und verletzt damit eine Prüfungsbedingung. Seine Schritte für Hosting, Live-URL und `/security-check` haben ohne Webserver kein Ziel.
- *Feature-Branches aufeinander stapeln, ohne Merge nach `main`:* verworfen. `main` bliebe bis zur Abgabe auf dem Stand vor dem ersten Build, und der Verlauf wäre schwerer zu prüfen.

**Konsequenzen:** `main` enthält jeweils alle abgenommenen Features. Die Kit-Regel „nur `/deploy` führt zusammen“ gilt für dieses Projekt nicht. Würde die App später doch veröffentlicht, ist diese Entscheidung zu ersetzen und `/deploy` regulär auszuführen.
