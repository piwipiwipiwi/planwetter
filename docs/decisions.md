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

## ADR-003 — Open-Meteo direkt über die API statt über einen MCP-Server

- **Status:** Accepted
- **Datum:** 2026-12-09
- **Geltungsbereich:** PROJ-2 (Ortssuche, Vorhersage), PROJ-3 (nutzt die Vorhersage aus PROJ-2)

**Kontext:** Das PRD bevorzugt einen kostenlosen MCP-Server für Open-Meteo und verlangt ein ADR, falls MCP nicht stabil vorführbar ist. Die Prüfung (`docs/Praxisprojekt-Aufgabe.md`) akzeptiert eine API, einen MCP-Server oder einen Webhook gleichermaßen. Geprüft wurde der aktiv gepflegte Community-Server `open-meteo-mcp-server` (npm, Version 2.5.8, Node ≥ 22). Er müsste vom Next.js-Server als Unterprozess gestartet und über das MCP-SDK angesprochen werden. Er bringt eigene Abhängigkeiten (u. a. Express, axios) und einen eigenen Zwischenspeicher mit.

**Entscheidung:** PlanWetter ruft die schlüsselfreie Open-Meteo-API (Geocoding und Forecast) direkt auf, ausschließlich vom eigenen Server, über ein einziges Integrationsmodul mit 10-Sekunden-Limit und ohne Zwischenspeicher. (Nutzerentscheidung in `/architecture PROJ-2`.)

**Alternativen:**
- *MCP-Server als Unterprozess:* verworfen. Mehr bewegliche Teile für die Vorführung (Prozessstart, Paketdownload, Node-Version). Der Fremd-Cache könnte ältere Werte liefern, als die angezeigte Abrufzeit behauptet (PROJ-2 AC-10/AC-14). Die 10-Sekunden-Grenze (AC-12) und Testbarkeit wären schwerer sicherzustellen, und eine zusätzliche Fremdabhängigkeit vergrößert die Angriffsfläche.
- *Abruf direkt aus dem Browser:* verworfen. Open-Meteo sähe die IP-Adresse des Nutzers (PROJ-2 AC-20).

**Konsequenzen:** Die externe Integration der Prüfung ist eine öffentliche API ohne Schlüssel, kostenlos im nicht-kommerziellen Tarif. Alle Nutzer teilen sich das Abruflimit der Server-IP. Ein späterer Wechsel auf MCP betrifft nur das Integrationsmodul (`src/features/weather/openmeteo.integration.ts`).
