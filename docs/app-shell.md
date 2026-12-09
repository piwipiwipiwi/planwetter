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
| Anmelden / Registrieren (`/login`, `/signup`) | Konto anlegen, sich anmelden | Abgemeldete | PROJ-1 |
| Übersicht, geschützt (`/dashboard`) | Ort, Vorhersage, Grenzwerte und Ampel auf einer Seite | Angemeldete | Rahmen: PROJ-1 · Ort & Wetter: PROJ-2 · Grenzwerte & Ampel: PROJ-3 |
| Datenschutz (`/privacy`) | Datenschutzhinweise lesen | alle, auch ohne Anmeldung | PROJ-1 |

`/` hat keinen eigenen Inhalt und leitet je nach Anmeldestatus zur Übersicht oder zur Anmeldung weiter.

## Layout-Bereiche

- **Kopfzeile (nur angemeldet):** links der Name „PlanWetter“, rechts ein Konto-Menü mit der E-Mail des Nutzers als Auslöser und dem Eintrag „Konto löschen“, daneben der Button „Abmelden“. Es gibt keine Seitenleiste.
- **Fußzeile (alle Seiten):** Link „Datenschutz“.
- **Inhalt:** eine Spalte mit begrenzter Breite. Darin stehen Abschnitte als Karten: Ort & Vorhersage (PROJ-2), „Deine Bewertung“ mit Grenzwerten und Ampel (PROJ-3; Grenzwerte bearbeiten im Dialog, kein eigener Bereich). Die Willkommenskarte aus PROJ-1 entfällt, sobald PROJ-2 seinen Abschnitt einbaut (erlaubt durch `/refine PROJ-1` AC-19 vom 2026-12-09); die Seitenüberschrift „Übersicht“ für Screenreader bleibt.
- **Mobil:** Die Karten stehen untereinander, die Kopfzeile bleibt einzeilig. Ein Burger-Menü ist nicht nötig.

## Seitenmuster

- **Abschnittskopf:** Titel, optional eine Zeile Erklärung, die Hauptaktion rechts (z. B. „Wetter prüfen“).
- **Laden:** Skeleton im betroffenen Abschnitt, nicht als Vollbild.
- **Leer:** ein erklärender Satz und die nächste Aktion, z. B. „Noch kein Ort gespeichert, Ort suchen“.
- **Fehler:** Inline-Hinweis im Abschnitt mit verständlicher Meldung ohne technische Details und mit „Erneut versuchen“. Es werden keine alten Werte als aktuell angezeigt.
- **Rückmeldung:** Toast für „Gespeichert“ und ähnliche Meldungen.

## Anmeldestatus

- **Abgemeldet:** die Seiten zum Anmelden und Registrieren sowie die Datenschutzhinweise. Geschützte Routen leiten zur Anmeldung um.
- **Angemeldet:** die Übersicht und die Datenschutzhinweise. Die Anmeldeseiten leiten zur Übersicht weiter.
- **Rollen:** keine.
- **Hinweise nach Weiterleitung:** Auf `/login` erscheint ein Toast für „abgemeldet“, „Sitzung abgelaufen“ oder „Konto gelöscht“.
- **Regel für PROJ-2 und PROJ-3:** Jede Seite und jede Server Action mit Nutzerdaten prüft die Anmeldung verbindlich über `requireUser()` (`src/features/auth/session.ts`). Die Weiterleitung im Proxy allein reicht nicht.

## Shell-Komponenten

| Komponente | Datei | Zweck |
|---|---|---|
| Root-Layout | `src/app/layout.tsx` | Sprache, Schrift, Hell- und Dunkelmodus, Toaster, Fußzeile mit Link „Datenschutz“ |
| Kopfzeile (App-Header) | `src/features/auth/components/AppHeader.tsx` | App-Name, Konto-Menü (E-Mail, „Konto löschen“), Abmelden |
| Geschütztes Layout | `src/app/(app)/layout.tsx` | Rahmen und verbindlicher Zugriffsschutz (`requireUser()`) für alle geschützten Seiten |
| Weiterleitungen und Sitzung | `src/proxy.ts` | Sitzung auffrischen, Weiterleitungen je Anmeldestatus |
| Fehlerseite | `src/app/error.tsx` | Sichere Meldung bei unerwarteten Fehlern |

---

_Dies ist ein lebendes Dokument. Wenn `/architecture` ein Feature entwirft, das einen Bereich, einen Layout-Bereich oder ein neues Seitenmuster hinzufügt, aktualisiert es zuerst diese Übersicht. Verhaltensänderungen am Rahmen laufen über `/refine` auf dem zuständigen Feature._
