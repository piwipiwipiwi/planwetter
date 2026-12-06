# PlanWetter — persönlicher Wetter-Risikoplaner

Hilf mir, die Web-App **PlanWetter** zu bauen. PlanWetter unterstützt Nutzer dabei, geplante Aktivitäten anhand einer Wettervorhersage und persönlich festgelegter Grenzwerte einzuschätzen. Statt nur Wetterdaten anzuzeigen, bewertet die App, ob die erwarteten Bedingungen für den Nutzer unauffällig, beachtenswert oder kritisch sind.

Das Projekt ist eine Abgabe für ein Praxisprojekt. Es soll bewusst klein, zuverlässig vorführbar und vollständig mit dem spec-getriebenen Workflow des AI Engineering Kits umgesetzt werden.

## Produktidee

Ein angemeldeter Nutzer wählt einen Ort und legt persönliche Grenzwerte für Wetterbedingungen fest. PlanWetter ruft eine Wettervorhersage ab, vergleicht die gelieferten Werte mit diesen Grenzwerten und zeigt eine leicht verständliche Ampelbewertung:

- **Grün:** kein persönlicher Grenzwert überschritten
- **Gelb:** eine Wetterbedingung erfordert Aufmerksamkeit
- **Rot:** eine Wetterbedingung überschreitet einen kritischen Grenzwert

Die Bewertung soll nachvollziehbar sein. Neben der Ampelfarbe zeigt die App die Wetterwerte, die persönlichen Grenzwerte und den Grund für die jeweilige Bewertung.

## Zielgruppe

PlanWetter richtet sich an Personen, die wetterabhängige Aktivitäten planen und nicht jedes Mal eine vollständige Wettervorhersage selbst interpretieren möchten. Beispiele sind Freizeitaktivitäten, Gartenarbeit, Außentermine oder kleinere Veranstaltungen.

Für die erste Version wird keine besondere Berufsgruppe bevorzugt. Die App bleibt ein allgemeiner persönlicher Planungshelfer.

## Geplanter MVP

### 1. Benutzerkonto und geschützter Bereich

- Registrierung mit E-Mail-Adresse und Passwort über Supabase
- Anmeldung und Abmeldung
- Geschützter App-Bereich nur für angemeldete Nutzer
- Nutzerbezogene Speicherung der persönlichen PlanWetter-Daten
- Row Level Security auf mindestens einer Supabase-Tabelle
- Jeder Nutzer darf ausschließlich seine eigenen gespeicherten Daten lesen und verändern

### 2. Wetterdaten über Open-Meteo MCP

- Auswahl beziehungsweise Suche eines Ortes
- Abruf einer Wettervorhersage über einen Open-Meteo-MCP-Server
- Für den MVP werden mindestens diese Werte verarbeitet:
  - minimale und maximale Temperatur
  - Niederschlagswahrscheinlichkeit
  - erwartete Niederschlagsmenge
  - maximale Windgeschwindigkeit
- Die App zeigt verständliche Lade-, Leer- und Fehlerzustände
- Ein fehlgeschlagener Wetterabruf führt nicht zu einer erfundenen oder veralteten Bewertung
- Die Wetterquelle und der Zeitpunkt des Abrufs sollen für den Nutzer erkennbar sein

Die genaue technische Anbindung des MCP-Servers wird erst in `/architecture` festgelegt. Sie muss ohne kostenpflichtige API und ohne kostenpflichtigen API-Schlüssel funktionieren.

### 3. Persönliche Wetterbewertung

- Der Nutzer kann persönliche Grenzwerte für Temperatur, Niederschlag und Wind festlegen
- PlanWetter vergleicht die aktuelle Vorhersage mit diesen Grenzwerten
- Das Ergebnis wird als grüne, gelbe oder rote Bewertung dargestellt
- Für jede auffällige Wetterbedingung wird der konkrete Grund angezeigt
- Die Bewertung muss deterministisch und anhand der angezeigten Werte nachvollziehbar sein
- Persönliche Einstellungen und die letzte Wetterprüfung werden dem angemeldeten Nutzer zugeordnet und in Supabase gespeichert

## Empfohlene Begrenzung der ersten Version

Damit das Projekt klein und zuverlässig prüfbar bleibt, soll der MVP zunächst Folgendes unterstützen:

- einen gespeicherten Ort pro Nutzer
- eine kurze Vorhersage für heute beziehungsweise höchstens die nächsten drei Tage
- Temperatur, Niederschlag und Wind als bewertete Wetterkategorien
- eine übersichtliche Hauptansicht mit Wetterwerten, Grenzwerten und Ampelbewertung

Diese Begrenzung ist ein Vorschlag für `/init` und kann dort gemeinsam bestätigt oder angepasst werden.

## Nicht Bestandteil des MVP

- keine kostenpflichtige KI-Integration
- keine automatischen Anlage-, Gesundheits- oder Sicherheitsentscheidungen
- keine Garantie, dass eine Aktivität gefahrlos durchgeführt werden kann
- keine Push-Benachrichtigungen
- keine automatische tägliche Hintergrundprüfung
- keine Wetterkarten oder Radaransichten
- keine Pollen-, Luftqualitäts-, Hochwasser- oder Waldbrandfunktionen
- keine soziale Plattform und keine gemeinsame Nutzung von Orten
- kein Bezahlsystem und keine Abonnements
- keine native Smartphone-App
- kein erforderliches Deployment auf einem öffentlichen Webserver

## Technischer Rahmen

- Next.js 16 mit App Router und TypeScript
- Tailwind CSS und shadcn/ui
- Supabase für Authentifizierung und nutzerbezogene Speicherung
- Open-Meteo-Daten über einen kostenlosen MCP-Server
- Zod und react-hook-form für Eingaben und Validierung
- Vitest für Unit- und Integrationstests
- Playwright für ausgewählte kritische End-to-End-Abläufe
- deutsche Benutzeroberfläche und deutsche Projektdokumentation

Der vorhandene technische Rahmen des AI Engineering Kits ist zu verwenden. Technische Detailentscheidungen gehören in `/architecture` und sollen nicht in den Feature-Spezifikationen vorweggenommen werden.

## Qualitäts- und Sicherheitsanforderungen

- Keine echten Zugangsdaten oder Secrets im Repository
- Externe Daten werden als nicht vertrauenswürdig behandelt und validiert
- Geschützte Datenzugriffe prüfen Identität und Eigentümerschaft
- Row Level Security schützt nutzerbezogene Supabase-Daten
- Fehlermeldungen sind verständlich und enthalten keine vertraulichen technischen Details
- Die Ampelbewertung ist durch Tests für Grenzwerte und Randfälle abgesichert
- Alle Akzeptanzkriterien sind über `spec.md`, `tasks.md`, Tests und `qa-report.md` nachvollziehbar

## Erfolgskriterien für den Praxistest

PlanWetter ist für den Praxistest erfolgreich, wenn:

- Registrierung und Anmeldung über Supabase funktionieren,
- der geschützte Bereich nur angemeldeten Nutzern zugänglich ist,
- Row Level Security den Zugriff auf fremde Nutzerdaten verhindert,
- Wetterdaten kostenlos über die externe MCP-Integration abgerufen werden,
- persönliche Grenzwerte gespeichert und korrekt ausgewertet werden,
- die Ampelbewertung nachvollziehbar angezeigt wird,
- Fehler beim Wetterabruf kontrolliert behandelt werden,
- alle vorgeschriebenen Workflow-Artefakte pro Feature vollständig vorliegen,
- und der Git-Verlauf die Reihenfolge des AI-Engineering-Kit-Workflows erkennen lässt.

## Vorgesehene Feature-Aufteilung

Die endgültige Feature-Map wird mit `/init` erstellt. Als Ausgangspunkt sind drei Features vorgesehen:

1. **Benutzerkonto und geschützter Bereich** — Supabase-Registrierung, Anmeldung, Abmeldung und Zugriffsschutz einschließlich Row Level Security
2. **Wetterdatenintegration** — Ortseingabe und kostenloser Abruf der benötigten Open-Meteo-Wetterdaten über MCP
3. **Persönliche Wetterbewertung** — Grenzwerte, Ampellogik, Begründung und nutzerbezogene Speicherung

## Arbeitsweise

Für das gesamte Projekt ist der Workflow des AI Engineering Kits verbindlich:

`/init → /write-spec → /architecture → /tasks → /build → /qa`

Jedes Feature wird einzeln spezifiziert, entworfen, geplant, umgesetzt und unabhängig gegen seine Akzeptanzkriterien geprüft. Nutzerfreigaben an den vorgesehenen Prüfpunkten dürfen nicht übersprungen werden.
