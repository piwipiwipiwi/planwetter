# App-Shell & Navigation

> Die app-weite Übersicht über **den Rahmen, in dem jedes Feature angezeigt wird**: Navigation, Layout-Bereiche und die Muster, die jede Seite wiederholt.
>
> - Erstellt von `/init` (2026-12-06).
> - Wird von `/architecture` verfeinert, sobald ein Feature entworfen wird.
> - **Ebene:** Struktur, nicht Gestaltung. Farben, Schriften und Komponenten-Styling stehen in `docs/design-system.md`. Die Innenteile einer einzelnen Seite gehören in das `design.md` des jeweiligen Features.

## Zuständiges Feature

Owner: PROJ-1 Benutzerkonto & Login. Die Prüfung verlangt den geschützten Bereich als Teil von Feature 1. PROJ-1 baut deshalb den Rahmen, also Kopfzeile mit App-Name, angemeldetem Nutzer und „Abmelden“, und dazu eine zunächst leere Übersicht. PROJ-2 und PROJ-3 füllen nur den Inhalt. Änderungen am Rahmen laufen über `/refine PROJ-1`.

## Bereiche

Es gibt keine Navigation, nur Routen.

| Bereich | Was der Nutzer dort tut | Sichtbar für | Zuständiges Feature |
|---|---|---|---|
| Anmelden / Registrieren | Konto anlegen, sich anmelden | Abgemeldete | PROJ-1 |
| Übersicht (geschützt) | Ort, Vorhersage, Grenzwerte und Ampel auf einer Seite | Angemeldete | Rahmen: PROJ-1 · Ort & Wetter: PROJ-2 · Grenzwerte & Ampel: PROJ-3 |

## Layout-Bereiche

- **Kopfzeile:** links der Name „PlanWetter“, rechts die E-Mail des Nutzers und „Abmelden“. Es gibt keine Seitenleiste.
- **Inhalt:** eine Spalte mit begrenzter Breite. Darin stehen Abschnitte als Karten: Ort & Vorhersage (PROJ-2), Grenzwerte und Bewertung (PROJ-3).
- **Mobil:** Die Karten stehen untereinander, die Kopfzeile bleibt einzeilig. Ein Burger-Menü ist nicht nötig.

## Seitenmuster

- **Abschnittskopf:** Titel, optional eine Zeile Erklärung, die Hauptaktion rechts (z. B. „Wetter prüfen“).
- **Laden:** Skeleton im betroffenen Abschnitt, nicht als Vollbild.
- **Leer:** ein erklärender Satz und die nächste Aktion, z. B. „Noch kein Ort gespeichert, Ort suchen“.
- **Fehler:** Inline-Hinweis im Abschnitt mit verständlicher Meldung ohne technische Details und mit „Erneut versuchen“. Es werden keine alten Werte als aktuell angezeigt.
- **Rückmeldung:** Toast für „Gespeichert“ und ähnliche Meldungen.

## Anmeldestatus

- **Abgemeldet:** nur die Seiten zum Anmelden und Registrieren. Geschützte Routen leiten zur Anmeldung um.
- **Angemeldet:** die Übersicht. Die Anmeldeseiten leiten zur Übersicht weiter.
- **Rollen:** keine.

## Shell-Komponenten

Die Dateipfade legt `/architecture` für PROJ-1 fest und trägt sie hier ein.

| Komponente | Datei | Zweck |
|---|---|---|
| Kopfzeile (App-Header) | _wird in `/architecture` PROJ-1 festgelegt_ | App-Name, Nutzer-E-Mail, Abmelden |
| Geschütztes Layout | _wird in `/architecture` PROJ-1 festgelegt_ | Rahmen und Zugriffsschutz für die Übersicht |

---

_Dies ist ein lebendes Dokument. Wenn `/architecture` ein Feature entwirft, das einen Bereich, einen Layout-Bereich oder ein neues Seitenmuster hinzufügt, aktualisiert es zuerst diese Übersicht. Verhaltensänderungen am Rahmen laufen über `/refine` auf dem zuständigen Feature._
