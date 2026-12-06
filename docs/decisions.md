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
