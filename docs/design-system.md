# Designsystem — PlanWetter

> Von `/init` am 2026-12-06 vorgeschlagen und freigegeben. `/build` wendet diese Werte bei jedem Feature an. Die Tokens setzt `/build` von PROJ-1 in `src/app/globals.css` um.

**Anmutung: ruhig und sachlich.** Flächen sind neutral, die Primärfarbe ist ein gedecktes Blau. Die Ampelfarben sind die einzigen kräftigen Farben auf der Seite und dadurch sofort erkennbar.

## Farben

Die Werte sind HSL-Komponenten im Format der Tokens in `src/app/globals.css` (`--token: H S% L%`).

| Token | Hell | Dunkel |
|---|---|---|
| background | `210 20% 98%` | `222 22% 9%` |
| foreground | `222 25% 12%` | `210 20% 94%` |
| card / popover | `210 25% 99%` | `222 20% 12%` |
| card-foreground / popover-foreground | `222 25% 12%` | `210 20% 94%` |
| primary | `213 55% 38%` | `213 70% 62%` |
| primary-foreground | `210 20% 98%` | `222 30% 10%` |
| primary hover | `213 55% 33%` | `213 70% 68%` |
| primary subtle (Hintergrund) | `213 50% 95%` | `213 30% 18%` |
| secondary | `214 20% 93%` | `222 15% 18%` |
| secondary-foreground | `222 25% 15%` | `210 20% 94%` |
| muted | `214 18% 94%` | `222 15% 18%` |
| muted-foreground | `215 14% 38%` | `215 15% 68%` |
| accent | `213 45% 93%` | `213 30% 20%` |
| accent-foreground | `213 55% 25%` | `213 70% 80%` |
| destructive | `0 65% 45%` | `0 70% 60%` |
| destructive-foreground | `0 0% 98%` | `222 30% 10%` |
| border / input | `214 18% 87%` | `222 15% 22%` |
| ring | `213 55% 45%` | `213 70% 62%` |

## Ampel (Status-Tokens)

Eigene Tokens neben den shadcn-Tokens. Die Textfarbe liegt auf der Hintergrundfarbe der Stufe, Kontrast mindestens 4.5:1 in beiden Modi.

| Stufe | Text hell / dunkel | Hintergrund hell / dunkel | Punkt bzw. Rand |
|---|---|---|---|
| Grün — „Unauffällig“ | `145 55% 26%` / `145 50% 65%` | `145 45% 93%` / `145 35% 14%` | `145 55% 38%` |
| Gelb — „Beachtenswert“ | `35 85% 26%` / `42 85% 65%` | `45 90% 92%` / `40 50% 14%` | `40 90% 50%` |
| Rot — „Kritisch“ | `0 65% 38%` / `0 75% 70%` | `0 75% 95%` / `0 45% 15%` | `0 70% 48%` |

**Die Ampel wird nie nur über Farbe vermittelt.** Jede Stufe trägt zusätzlich ihr Textlabel und ein Icon.

## Typografie

- **Schrift:** Inter, eingebunden über `next/font`.
- **Größen:** 12, 14, 16 (Fließtext), 20, 24 und 30 px.
- **Gewichte:** Überschriften 600, Fließtext 400.
- **Zahlen:** Wetter- und Grenzwerte in `tabular-nums`.

## Radius, Abstände, Ebenen

- **Radius:** überall `--radius: 0.5rem`. Es gibt keine abweichenden Eckenradien.
- **Abstände:** 4-px-Raster. Karteninnenraum 24 px, Abstand zwischen Karten 24 px, innerhalb einer Karte 16 px.
- **Ebenen:** Flächen werden durch Rahmenlinien (`border`) statt Schatten getrennt. Nur Popover und Dialoge bekommen `shadow-sm`.

## Komponenten-Konventionen

- **Buttons:** Standardgröße. `default` (primär) gibt es einmal pro Abschnitt für die Hauptaktion, `outline` oder `secondary` für alles andere.
- **Formularfelder:** 40 px hoch (`h-10`), Label immer oberhalb, Fehlermeldung unter dem Feld.
- **Laden, Leer, Fehler:** nach dem Seitenmuster in `docs/app-shell.md`.
- **Hover und Fokus:** Jedes interaktive Element hat einen sichtbaren Hover- und Fokuszustand (Fokusring in `ring`).

## Feste Grundregeln

- Hell- und Dunkelmodus sind von Anfang an definiert.
- Kein reines `#000` oder `#fff` für Hintergrund oder Text.
- Die Primärfarbe hat Hover-, Aktiv- und Subtle-Varianten und wird nicht flächig eingesetzt.
- Text hat in beiden Modi einen Kontrast von mindestens 4.5:1 zu seinem Hintergrund.
