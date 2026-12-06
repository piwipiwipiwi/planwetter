# Praxisprojekt

Im ersten Teil der Prüfung hast du gezeigt, dass du die Konzepte kennst. Jetzt zeigst du, dass du sie anwenden kannst. Du entwickelst ein eigenes, kleines SaaS-Produkt und zwar ausschließlich mit dem spec-getriebenen Workflow des AI Engineering Kits.

## Was du entwickeln sollst

Ein SaaS-Produkt mit **mindestens drei Features**. Zwei davon sind vorgegeben, das dritte wählst du frei.

### Feature 1 (Pflicht): Sign-up und Login über Supabase

- Nutzer können sich mit E-Mail und Passwort registrieren und anmelden
- Nur angemeldete Nutzer sehen den geschützten Bereich der App
- Nutze dafür eine kostenlose Supabase-Cloud-Instanz ([supabase.com](https://supabase.com), Free Plan)
- Pflicht: Row Level Security auf mindestens einer Tabelle

### Feature 2 (Pflicht): Mindestens eine Integration zu einem externen Tool

Deine App muss mit mindestens einem externen System kommunizieren. Das heißt über eine API, einen MCP-Server oder einen Webhook. Wichtig: **Es dürfen dir dabei keine Kosten entstehen.** Wähle also einen Dienst mit kostenlosem Tarif oder eine öffentliche API ohne Schlüssel. Am besten so, dass ich mir später selber einen Schlüssel für die Prüfung generieren kann.

Beispiele, die kostenlos funktionieren:

- Daten aus einer öffentlichen API anzeigen (z. B. Wetter über Open-Meteo, Feiertage, Wechselkurse, GitHub-Repos eines Nutzers)
- Ein Formular-Ereignis per Webhook an ein anderes Tool schicken (z. B. n8n Cloud Free, Zapier Free oder ein Discord/Slack-Webhook)

Bewusst ausgeklammert: Eine KI-Integration (z. B. Claude API) ist **nicht** gefordert, weil sie in der Regel kostenpflichtig ist. Wenn du trotzdem eine einbauen willst, nutze einen kostenlosen Tarif und achte bitte auf die Limits.

### Feature 3 (frei wählbar): Der eigentliche Nutzen deiner App

**Info:** Wenn Feature 2 bereits den Kernnutzen deiner App abdeckt, kannst du Feature 3 überspringen.

Das ist der Kern deines Produkts – das, was ein Nutzer eigentlich damit macht. Halte es klein. Ein Feature, das in einer einzigen Spec mit 8–12 Akzeptanzkriterien beschrieben werden kann, ist genau richtig.

Beispiele für passende Produktideen (gerne eigene nehmen):

- Ein Habit-Tracker, bei dem Nutzer Gewohnheiten anlegen und täglich abhaken
- Ein einfacher Ausgaben-Tracker mit Monatsübersicht
- Ein Feedback-Board, auf dem Nutzer Ideen einreichen und upvoten
- deine eigene Idee

## Der vorgeschriebene Weg: das AI Engineering Kit

Du installierst das Kit mit `npx create-ai-eng-app` in dein Projekt und durchläufst für **jedes der drei Features** den kompletten Workflow:

1. `/init` – einmalig: PRD und Feature-Map für dein Produkt
2. `/write-spec` – pro Feature: Spezifikation mit Akzeptanzkriterien (AC-IDs) und Edge Cases
3. `/architecture` – pro Feature: technisches Design
4. `/tasks` – pro Feature: Aufgabenliste mit AC-Mapping
5. `/build` – pro Feature: Implementierung
6. `/qa` – pro Feature: getrennte Prüfung gegen die AC-IDs

**Auf einem Webserver deployen musst du die App nicht.**

## Wie du das Projekt einreichst

**Reiche das Projekt hier ein, in dem du mir eine kurze Projektbeschreibung hinterlegst und mir einen Link zu einem öffentlichen Github Repository teilst.**

Im Repository müssen enthalten sein:

- Der `features/`-Ordner mit allen Artefakten pro Feature: `spec.md`, `design.md`, `tasks.md`, `qa-report.md`
- `features/INDEX.md` mit korrekten Status-Einträgen
- Deine `CLAUDE.md` und `.claude/settings.json`
- All deine Code Dateien

## Was ich prüfe

Ich prüfe 2 Dinge, damit das Projekt bestanden ist.

**Workflow-Treue (im Repository)**

- Für jedes der drei Features liegen `spec.md`, `design.md`, `tasks.md` und `qa-report.md` vor
- Die AC-IDs aus der Spec tauchen in `tasks.md` und im `qa-report.md` wieder auf – der rote Faden ist lückenlos
- `features/INDEX.md` steht für alle drei Features auf „Approved“
- Der Git-Verlauf zeigt, dass die Artefakte in der Reihenfolge des Workflows entstanden sind (Spec vor Build, QA nach Build) und nicht nachträglich zusammengeschrieben wurden
- Keine Secrets im Repository

**Funktionsfähigkeit**

- Sign-up und Login über Supabase funktionieren
- Die externe Integration funktioniert und ist nachvollziehbar
- Feature 3 erfüllt die Akzeptanzkriterien aus seiner eigenen Spec

**Bestanden** ist das Projekt, wenn alle drei Features vollständig dokumentiert sind und in der App funktionieren. Fehlt ein Artefakt oder funktioniert ein Feature nicht, gebe ich dir konkretes Feedback und du reichst dann eine geupdatete Version nach.

Viel Erfolg!
