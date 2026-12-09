# PROJ-3: Persönliche Wetterbewertung

## Dependencies
- Benötigt: PROJ-1 (Benutzerkonto & Login): angemeldeter Nutzer, Profil, App-Rahmen und Übersicht (`/dashboard`), Kontolöschung (AC-22).
- Benötigt: PROJ-2 (Ort & Wetterabruf): gespeicherter Ort und die geprüfte Vorhersage für drei Tage mit je fünf Werten (PROJ-2 AC-8, AC-13), ihr Lade- und Fehlerzustand (AC-7, AC-12, AC-14) und „Ort entfernen“ (AC-6).

## User Stories
- Als Nutzer möchte ich eigene Grenzwerte für Temperatur, Niederschlag und Wind festlegen, damit die Bewertung zu meiner Aktivität passt und nicht zu einem Durchschnittsmenschen.
- Als Nutzer möchte ich beim ersten Mal sinnvolle Vorschlagswerte sehen, die ich nur prüfen und anpassen muss, damit ich nicht zehn Zahlen aus dem Nichts erfinden muss.
- Als Nutzer möchte ich für heute, morgen und übermorgen je eine Ampel (Grün, Gelb, Rot) sehen, damit ich auf einen Blick erkenne, welcher Tag für meine Pläne passt.
- Als Nutzer möchte ich zu jeder gelben oder roten Ampel den konkreten Grund mit Wert und Grenze sehen, damit ich die Bewertung nachvollziehen und selbst einschätzen kann.
- Als Nutzer möchte ich bei einem Ausfall des Wetterdienstes keine alte Ampel als aktuell sehen, aber erkennen, wann ich zuletzt geprüft habe, damit ich mich nie auf eine veraltete Bewertung verlasse.
- Als Nutzer möchte ich, dass nur ich meine Grenzwerte und Prüfungen sehe und dass sie mit Ort oder Konto verschwinden, damit keine Spur meines Aufenthaltsorts zurückbleibt.

## Out of Scope
- **Einzelne Regeln abschalten** (alle fünf sind Pflicht, siehe Product Decisions)
- **Mehrere Grenzwertsätze** oder Profile pro Aktivität (z. B. „Radtour“, „Gartenarbeit“): ein Satz pro Konto (Datenmodell)
- **Verlauf früherer Prüfungen**: gespeichert wird nur die letzte Prüfung (Datenmodell)
- **Stündliche Bewertung**, Bewertung von mehr als drei Tagen oder von weiteren Werten (Bewölkung, UV, Gewitter): PROJ-2 liefert nur drei Tage mit fünf Werten
- **Gesamtampel über alle drei Tage** und eine Empfehlung („Geh am Mittwoch“): die App bewertet, sie entscheidet nicht (PRD → Nicht-Ziele)
- **Benachrichtigungen**, Hintergrund- oder tägliche automatische Prüfungen (PRD → Nicht-Ziele)
- **Umstellbare Einheiten** (°F, mph, inch); es gelten die festen Einheiten aus PROJ-2
- **Garantie**, dass eine Aktivität bei Grün ungefährlich ist (PRD → Nicht-Ziele)
- Export der eigenen Daten als Datei (Auskunft weiter manuell, siehe `docs/privacy.md`)

## Acceptance Criteria

### Grenzwerte festlegen
- [ ] **AC-1** — Angenommen ein angemeldeter Nutzer hat noch keine Grenzwerte gespeichert, wenn er die Übersicht öffnet, dann sieht er in der Karte „Deine Bewertung“ keine Ampel, sondern den Satz „Lege zuerst deine Grenzwerte fest, dann bewertet PlanWetter die Vorhersage.“ und darunter das Grenzwert-Formular, vorbelegt mit den Vorschlagswerten: Höchsttemperatur Gelb ab 28 °C, Rot ab 33 °C · Tiefsttemperatur Gelb bei 5 °C oder kälter, Rot bei 0 °C oder kälter · Niederschlagswahrscheinlichkeit Gelb ab 40 %, Rot ab 70 % · Niederschlagsmenge Gelb ab 2 mm, Rot ab 10 mm · Wind Gelb ab 30 km/h, Rot ab 50 km/h
- [ ] **AC-2** — Angenommen das Formular enthält gültige Werte für alle zehn Felder, wenn der Nutzer „Grenzwerte speichern“ wählt, dann werden sie als seine Grenzwerte gespeichert und ersetzen bisherige, er sieht die Bestätigung „Grenzwerte gespeichert“, und die Vorhersage wird sofort mit den neuen Grenzwerten bewertet (AC-5 bis AC-8)
- [ ] **AC-3** — Angenommen ein Feld ist leer, keine Zahl, außerhalb seines Bereichs (Temperatur −40 bis 50 °C, Wahrscheinlichkeit 0 bis 100 %, Menge 0 bis 200 mm, Wind 0 bis 200 km/h), hat zu viele Nachkommastellen (°C und mm höchstens eine, % und km/h ganzzahlig) oder die Gelb-Grenze ist nicht milder als die Rot-Grenze (Höchsttemperatur, Wahrscheinlichkeit, Menge, Wind: Gelb kleiner als Rot; Tiefsttemperatur: Gelb größer als Rot; Gleichheit ist nicht erlaubt), wenn der Nutzer speichert, dann erscheint direkt am betroffenen Feld eine verständliche Meldung, nichts wird gespeichert, und die bisher gespeicherten Grenzwerte gelten weiter
- [ ] **AC-4** — Angenommen der Nutzer hat Grenzwerte gespeichert, wenn er in der Karte „Grenzwerte bearbeiten“ wählt, dann öffnet sich ein Dialog mit dem Formular, vorbelegt mit seinen gespeicherten Werten; schließt er den Dialog ohne zu speichern, bleiben Grenzwerte und Bewertung unverändert

### Bewertung anzeigen
- [ ] **AC-5** — Angenommen Grenzwerte und eine gültige Vorhersage liegen vor, wenn ein Tag bewertet wird, dann ergibt jede der fünf Regeln für diesen Tag Rot, Gelb oder Grün nach dieser Regel: Höchsttemperatur, Niederschlagswahrscheinlichkeit, Niederschlagsmenge und Wind sind Rot, wenn der Wert die Rot-Grenze erreicht oder überschreitet, sonst Gelb, wenn er die Gelb-Grenze erreicht oder überschreitet, sonst Grün; die Tiefsttemperatur ist Rot, wenn der Wert die Rot-Grenze erreicht oder unterschreitet, sonst Gelb, wenn er die Gelb-Grenze erreicht oder unterschreitet, sonst Grün. Ein Wert genau auf der Grenze zählt als erreicht. Gleiche Werte und Grenzen ergeben immer dasselbe Ergebnis
- [ ] **AC-6** — Angenommen eine Bewertung liegt vor, wenn die Karte „Deine Bewertung“ angezeigt wird, dann sieht der Nutzer drei Zeilen für heute, morgen und übermorgen, beschriftet wie in der Vorhersage (z. B. „Heute, Mi. 9.12.“), jede mit der Tagesampel als Farbe und als Wort („Grün“, „Gelb“, „Rot“); die Tagesampel ist die schlechteste der fünf Regeln dieses Tages (Rot vor Gelb vor Grün)
- [ ] **AC-7** — Angenommen ein Tag ist Gelb oder Rot, wenn er angezeigt wird, dann steht darunter jede ausgelöste Regel als eigener Grund mit Stufe, Wert und Grenze in den festen Einheiten, rote Gründe vor gelben, z. B. „Rot: Wind 52 km/h, kritisch ab 50 km/h“ und „Gelb: Tiefsttemperatur 4 °C, beachtenswert bei 5 °C oder kälter“; bei einem grünen Tag steht „Alle Werte liegen innerhalb deiner Grenzen.“
- [ ] **AC-8** — Angenommen eine Vorhersage wurde erfolgreich geladen (beim Öffnen, nach Ortswechsel, nach „Aktualisieren“) oder der Nutzer hat neue Grenzwerte gespeichert, wenn die Bewertung entsteht, dann wird sie ohne weiteren Klick angezeigt und als seine letzte Prüfung gespeichert, die eine frühere ersetzt; unter der Ampel steht „Geprüft am“ mit Datum und Uhrzeit dieser Prüfung (z. B. „Geprüft am Mi. 9.12. um 08:45“)

### Zustände
- [ ] **AC-9** — Angenommen der Nutzer hat Grenzwerte, aber die Vorhersage ist nicht verfügbar (Fehlerzustand aus PROJ-2 AC-12, ungültige Daten aus PROJ-2 AC-13 oder fehlgeschlagener erneuter Abruf aus PROJ-2 AC-14), wenn die Karte „Deine Bewertung“ angezeigt wird, dann zeigt sie keine Ampel und keine Gründe, und es wird nichts gespeichert; gibt es eine gespeicherte letzte Prüfung, steht dort ohne Farbe der Hinweis „Keine aktuelle Bewertung möglich. Letzte Prüfung: Mi. 9.12. um 08:45 für <Ortsname>“
- [ ] **AC-10** — Angenommen der Nutzer hat keinen Ort gespeichert, wenn er die Übersicht öffnet, dann zeigt die Karte „Deine Bewertung“ den Satz „Speichere zuerst einen Ort, dann bewertet PlanWetter die Vorhersage.“ und keine Ampel; seine Grenzwerte kann er trotzdem festlegen oder bearbeiten
- [ ] **AC-11** — Angenommen die Vorhersage wird gerade geladen, wenn die Karte „Deine Bewertung“ angezeigt wird, dann zeigt sie einen Ladezustand (Skeleton) in der Karte und keine Ampel aus einem früheren Abruf

### Zugriff und Datenschutz
- [ ] **AC-12** — Angenommen zwei angemeldete Nutzer A und B haben Grenzwerte und eine letzte Prüfung gespeichert, wenn B versucht, die Grenzwerte oder die Prüfung von A zu lesen, zu ändern oder zu löschen (auch direkt über die Datenbank-Schnittstelle mit seinem eigenen Zugang), dann bekommt er sie nicht zu sehen und kann sie nicht ändern; ohne Anmeldung ist kein Zugriff möglich
- [ ] **AC-13** — Angenommen ein Nutzer hat Grenzwerte und eine letzte Prüfung gespeichert, wenn er sein Konto über „Konto löschen“ (PROJ-1 AC-22) löscht, dann sind auch seine Grenzwerte und seine letzte Prüfung sofort aus dem laufenden System gelöscht (Art. 17 DSGVO)
- [ ] **AC-14** — Angenommen ein Nutzer hat eine letzte Prüfung gespeichert, wenn er seinen Ort über „Ort entfernen“ (PROJ-2 AC-6) löscht, dann wird auch seine letzte Prüfung gelöscht, weil sie den Ortsnamen enthält; seine Grenzwerte bleiben erhalten (Art. 5 Abs. 1 lit. c und e, Art. 17 DSGVO)
- [ ] **AC-15** — Angenommen eine Prüfung wird gespeichert, wenn sie in der Datenbank steht, dann enthält sie nur Zeitpunkt, Quelle („Open-Meteo“), Ortsname, Region und Land, die fünf Vorhersagewerte der drei Tage, die verwendeten Grenzwerte sowie Tagesampel und Gründe; keine Koordinaten, keine E-Mail-Adresse und keine IP-Adresse (Art. 5 Abs. 1 lit. c, Art. 25 DSGVO)
- [ ] **AC-16** — Angenommen ein Besucher öffnet die Seite „Datenschutz“, wenn er sie liest, dann erfährt er, dass Grenzwerte und die letzte Prüfung (mit Ortsname) zu seinem Konto gespeichert werden, wozu, dass die Prüfung von der nächsten ersetzt wird und dass beide mit dem Konto gelöscht werden, die Prüfung außerdem mit „Ort entfernen“ (Art. 13 DSGVO)

## Edge Cases
- **EC-1** — Angenommen ein Vorhersagewert liegt genau auf einer Grenze (z. B. Wind genau 50 km/h bei Rot ab 50, Tiefsttemperatur genau 5 °C bei Gelb bei 5 °C oder kälter, Wahrscheinlichkeit genau 0 % bei Gelb ab 0 %), wenn der Tag bewertet wird, dann zählt die Grenze als erreicht (Rot bzw. Gelb); ein Wert knapp darunter bzw. bei der Tiefsttemperatur knapp darüber (z. B. 49,9 km/h, 5,1 °C) löst die Stufe nicht aus
- **EC-2** — Angenommen an einem Tag lösen mehrere Regeln aus, auch in verschiedenen Stufen (z. B. Tiefsttemperatur Gelb, Höchsttemperatur Rot und Wind Gelb), wenn der Tag angezeigt wird, dann ist die Tagesampel Rot, und alle drei Gründe stehen darunter, der rote zuerst
- **EC-3** — Angenommen ein Nutzer hat zwei Tabs offen, wenn er nacheinander in jedem Tab andere Grenzwerte speichert, dann gelten die zuletzt gespeicherten; es gibt nie zwei Grenzwertsätze und nie zwei letzte Prüfungen, und nach „Aktualisieren“ oder Neuladen bewertet auch der andere Tab mit den zuletzt gespeicherten Grenzwerten
- **EC-4** — Angenommen der Nutzer klickt „Grenzwerte speichern“ zweimal schnell hintereinander, wenn das Speichern läuft, dann ist der Button gesperrt, bis es abgeschlossen ist, und es wird genau einmal gespeichert
- **EC-5** — Angenommen die Vorhersage ist im Fehlerzustand, wenn der Nutzer gültige Grenzwerte speichert, dann werden sie gespeichert, es erscheint aber keine Ampel und es wird keine Prüfung gespeichert, bis eine Vorhersage wieder erfolgreich geladen ist (AC-9)
- **EC-6** — Angenommen der Nutzer speichert einen anderen Ort, wenn die Vorhersage für den neuen Ort noch lädt, dann verschwindet die Ampel des alten Orts sofort (AC-11), und eine verspätete Antwort für den alten Ort wird weder bewertet noch unter dem neuen Ortsnamen gespeichert (PROJ-2 EC-3)
- **EC-7** — Angenommen der Nutzer gibt Kommazahlen auf Deutsch ein (z. B. „2,5“ mm, „−3,5“ °C), wenn er speichert, dann werden Komma und Punkt als Dezimaltrennzeichen akzeptiert und negative Temperaturen korrekt übernommen; angezeigt werden Werte und Grenzen im deutschen Zahlenformat
- **EC-8** — Angenommen der Nutzer hat vorher die Vorschlagswerte nicht gespeichert, wenn er die Übersicht verlässt und wiederkommt, dann gilt weiter AC-1: Ohne gespeicherte Grenzwerte wird nie bewertet, auch nicht mit den Vorschlagswerten
- **EC-9** — Angenommen der gespeicherte Ort wird in einem anderen Tab entfernt (AC-14), wenn der Nutzer im ersten Tab „Aktualisieren“ wählt oder die Seite neu lädt, dann zeigt die Karte den Zustand aus AC-10 und keinen Hinweis auf eine letzte Prüfung

## Technical Requirements (optional)
- Deterministische, nachvollziehbare Bewertung (PRD → Erfolgskriterien): AC-5, AC-6, EC-1, EC-2. Die Bewertungsregel wird mit Unit-Tests für jede Regel, jede Grenze (genau auf, knapp darunter, knapp darüber) und für gemischte Stufen abgesichert.
- Keine erfundene oder veraltete Bewertung (PRD → Erfolgskriterien, App-Shell → Fehlermuster): AC-9, AC-11, EC-5, EC-6.
- Eingaben sind nicht vertrauenswürdig (SEC-02): AC-3 und EC-7 werden serverseitig geprüft, nicht nur im Formular.
- Identität und Eigentümerschaft (SEC-03): AC-12. Jede Seite und jede Server-Aktion mit Grenzwerten oder Prüfungen prüft die Anmeldung über die Regel aus `docs/app-shell.md`.
- Für Last und Verfügbarkeit gibt es keine weiteren Ziele: 1 bis 5 Testkonten, kaum gleichzeitige Nutzung (PRD → Betriebsbedingungen).

## Open Questions
- [ ] `/architecture`: Wo entsteht die Bewertung, damit die gespeicherte Prüfung (AC-8, AC-15) genau der angezeigten entspricht und nicht vom Browser vorgegeben werden kann?
- [ ] `/architecture`: Wie wird AC-14 („Ort entfernen“ löscht auch die letzte Prüfung) umgesetzt, ohne die Spec von PROJ-2 zu ändern? Falls doch eine Änderung am Verhalten von PROJ-2 nötig ist, läuft sie über `/refine PROJ-2`.

## Decision Log

### Product Decisions
| Decision | Rationale | Date |
|----------|-----------|------|
| Jeder der drei Tage bekommt eine eigene Ampel, keine Gesamtampel | Man sieht sofort, welcher Tag passt. Eine Gesamtampel verbirgt das. | 2026-12-09 |
| Fünf Regeln (Höchst- und Tiefsttemperatur, Niederschlagswahrscheinlichkeit, Niederschlagsmenge, Wind), je eine Gelb- und eine Rot-Grenze | Passt genau zu den fünf Werten aus PROJ-2. Gelb („beachtenswert“) und Rot („kritisch“) sind beide persönlich, wie im Briefing verlangt. | 2026-12-09 |
| Ohne gespeicherte Grenzwerte keine Ampel; das Formular ist mit Vorschlagswerten vorbelegt (Freizeit-Vorschlag) | Bewertet wird nur mit Werten, die der Nutzer bestätigt hat. Die Vorschläge ersparen das Erfinden von zehn Zahlen. | 2026-12-09 |
| Ein Wert genau auf der Grenze zählt als erreicht („ab 30“, „bei 5 °C oder kälter“) | Leicht zu erklären und eindeutig zu testen. | 2026-12-09 |
| Alle fünf Regeln sind Pflicht, keine Regel abschaltbar | Einfacher zu bauen und zu prüfen. Wer eine Regel nicht braucht, setzt sie großzügig. | 2026-12-09 |
| Gelb muss milder sein als Rot, Gleichheit nicht erlaubt; feste Wertebereiche; °C und mm mit einer Nachkommastelle, % und km/h ganzzahlig | Verhindert widersprüchliche Grenzen und unsinnige Eingaben. Die Genauigkeit entspricht der Anzeige in PROJ-2. | 2026-12-09 |
| Bewertung entsteht automatisch mit jeder erfolgreich geladenen Vorhersage und nach neuen Grenzwerten und wird immer als letzte Prüfung gespeichert | Kein zusätzlicher Klick. Die gespeicherte Prüfung entspricht immer der zuletzt gezeigten. | 2026-12-09 |
| Bei einem Fehler keine Ampel; nur ein farbloser Hinweis auf Zeitpunkt und Ort der letzten Prüfung | Keine veraltete Bewertung (PRD), aber der Nutzer sieht, wann er zuletzt geprüft hat. | 2026-12-09 |
| Begründung: alle ausgelösten Regeln mit Wert und Grenze, Rot vor Gelb; Ampel immer auch als Wort | Nachvollziehbarkeit (Briefing). Das Wort macht die Ampel auch ohne Farbwahrnehmung lesbar. | 2026-12-09 |
| Eine Karte „Deine Bewertung“ unter Ort & Vorhersage, Formular im Dialog „Grenzwerte bearbeiten“, beim ersten Mal direkt in der Karte | Folgt der App-Shell (eigene Karte für PROJ-3, Hauptaktion rechts im Abschnittskopf). Die Seite bleibt kurz. | 2026-12-09 |
| Löschung mit dem Konto (AC-13), letzte Prüfung auch mit „Ort entfernen“ (AC-14), Prüfung ohne Koordinaten (AC-15), Hinweis in den Datenschutzhinweisen (AC-16) | Ergebnis der Datenschutzprüfung (`/dsgvo PROJ-3`, Art. 5, 13, 17, 25 DSGVO). Die Prüfung enthält den Ortsnamen; wer seinen Ort entfernt, erwartet, dass keine Spur bleibt. Koordinaten braucht die Nachvollziehbarkeit nicht. | 2026-12-09 |
