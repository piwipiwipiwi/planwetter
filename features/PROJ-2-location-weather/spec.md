# PROJ-2: Ort & Wetterabruf

## Dependencies
- Benötigt: PROJ-1 (Benutzerkonto & Login): angemeldeter Nutzer, Profil, App-Rahmen und Übersicht (`/dashboard`), Kontolöschung.
- PROJ-3 (Persönliche Wetterbewertung) setzt auf diesem Feature auf: Es bewertet die hier abgerufene Vorhersage.

## User Stories
- Als Nutzer möchte ich meinen Ort per Namen suchen und aus einer Trefferliste auswählen, damit ich gleichnamige Orte sicher unterscheiden kann.
- Als Nutzer möchte ich, dass mein Ort gespeichert bleibt, damit ich ihn nicht bei jedem Besuch neu suchen muss.
- Als Nutzer möchte ich beim Öffnen der Übersicht sofort die Vorhersage für heute und die nächsten zwei Tage sehen, damit ich ohne weiteren Klick planen kann.
- Als Nutzer möchte ich sehen, woher die Wetterdaten stammen und wann sie abgerufen wurden, damit ich einschätzen kann, wie aktuell sie sind.
- Als Nutzer möchte ich bei einem Ausfall des Wetterdienstes eine klare Meldung statt veralteter oder lückenhafter Werte bekommen, damit ich mich nie auf falsche Daten verlasse.
- Als Nutzer möchte ich meinen Ort wieder entfernen können und sicher sein, dass ihn sonst niemand sieht, damit mein möglicherweise privater Ort (z. B. Wohnort) geschützt bleibt.

## Out of Scope
- **Grenzwerte, Ampelbewertung, „Wetter prüfen“ und das Speichern der letzten Prüfung:** PROJ-3
- **Mehrere Orte** oder geteilte Orte (PRD → Nicht-Ziele)
- **Standort per GPS / Browser-Ortung** und **Eingabe von Koordinaten** (siehe Product Decisions)
- **Stündliche Werte**, mehr als drei Tage, Wettersymbole, Bewölkung, Sonnenstunden und weitere Werte, die PROJ-3 nicht bewertet
- **Umstellbare Einheiten** (°F, mph, inch)
- **Speichern oder Zwischenspeichern der Vorhersage**, auch nicht als Ersatz bei einem Ausfall (PRD → Betriebsbedingungen)
- Offline-Modus, Wetterkarten, Radar, Benachrichtigungen, Hintergrundabrufe (PRD → Nicht-Ziele)
- Ein eigenes Abruf-Limit der App (siehe Product Decisions)

## Acceptance Criteria

### Ort suchen und speichern
- [ ] **AC-1** — Angenommen ein angemeldeter Nutzer hat noch keinen Ort gespeichert, wenn er die Übersicht öffnet, dann sieht er im Abschnitt „Ort & Vorhersage“ den Satz „Noch kein Ort gespeichert.“ und direkt darunter das Suchfeld für den Ort, aber keine Vorhersage
- [ ] **AC-2** — Angenommen ein angemeldeter Nutzer gibt einen Ortsnamen mit 2 bis 100 Zeichen ein, wenn er die Suche abschickt, dann sieht er eine Trefferliste mit höchstens 10 Orten, jeweils mit Name, Landkreis bzw. vergleichbarer Verwaltungsebene unter der Region (falls vorhanden), Region/Bundesland (falls vorhanden) und Land, sodass sich gleichnamige Orte unterscheiden lassen; keine zwei Zeilen der Liste sind gleich (siehe EC-9) _(geändert 2026-12-09, QA PROJ-2 BUG-1)_
- [ ] **AC-3** — Angenommen ein angemeldeter Nutzer gibt weniger als 2 Zeichen (nach Entfernen von Leerzeichen am Anfang und Ende) oder mehr als 100 Zeichen ein, wenn er die Suche abschickt, dann erscheint unter dem Suchfeld eine verständliche Meldung und es wird keine Suche ausgeführt
- [ ] **AC-4** — Angenommen ein angemeldeter Nutzer sucht nach einem Ortsnamen ohne Treffer, wenn die Suche abgeschlossen ist, dann sieht er „Kein Ort gefunden. Prüfe die Schreibweise.“ und sein gespeicherter Ort bleibt unverändert
- [ ] **AC-5** — Angenommen ein angemeldeter Nutzer sieht eine Trefferliste, wenn er einen Treffer auswählt, dann wird dieser Ort als sein Ort gespeichert und ersetzt einen bisher gespeicherten Ort, er sieht die Bestätigung „Ort gespeichert“, der Abschnitt zeigt den neuen Ort mit Name, Region und Land, und die Vorhersage für den neuen Ort wird sofort abgerufen (AC-7)
- [ ] **AC-6** — Angenommen ein angemeldeter Nutzer hat einen Ort gespeichert, wenn er „Ort entfernen“ wählt und den folgenden Bestätigungsdialog bestätigt, dann wird der Ort dauerhaft gelöscht, die Vorhersage verschwindet und der Abschnitt zeigt den Leerzustand aus AC-1 (Art. 17 DSGVO)

### Vorhersage anzeigen
- [ ] **AC-7** — Angenommen ein angemeldeter Nutzer hat einen Ort gespeichert, wenn er die Übersicht öffnet oder gerade einen neuen Ort gespeichert hat, dann wird die Vorhersage für diesen Ort automatisch abgerufen, und während des Abrufs zeigt der Abschnitt einen Ladezustand (Skeleton) statt Werten
- [ ] **AC-8** — Angenommen der Abruf war erfolgreich, wenn die Vorhersage angezeigt wird, dann sieht der Nutzer genau drei Tage (heute, morgen, übermorgen), jeden mit Wochentag und Datum beschriftet (z. B. „Heute, Mi. 9.12.“), und für jeden Tag die Tiefst- und Höchsttemperatur in °C, die Niederschlagswahrscheinlichkeit in %, die erwartete Niederschlagsmenge in mm und die maximale Windgeschwindigkeit in km/h
- [ ] **AC-9** — Angenommen der gespeicherte Ort liegt in einer anderen Zeitzone als der Nutzer, wenn die Vorhersage angezeigt wird, dann ist „heute“ der aktuelle Kalendertag am gespeicherten Ort, und die drei Tage sind die drei Kalendertage am Ort ab heute
- [ ] **AC-10** — Angenommen die Vorhersage wird angezeigt, wenn der Nutzer auf den Abschnitt schaut, dann sieht er direkt bei der Vorhersage die Quelle „Open-Meteo.com“ als Link auf open-meteo.com, den Hinweis auf die Lizenz „CC BY 4.0“ als Link auf den Lizenztext (creativecommons.org/licenses/by/4.0/) und den Abrufzeitpunkt mit Uhrzeit in der Zeitzone seines Browsers (z. B. „Wetterdaten: Open-Meteo.com · Lizenz: CC BY 4.0 · abgerufen um 14:32“)
- [ ] **AC-11** — Angenommen die Vorhersage wird angezeigt, wenn der Nutzer „Aktualisieren“ wählt, dann wird die Vorhersage neu abgerufen, währenddessen erscheint der Ladezustand, und danach zeigt der Abschnitt die neuen Werte mit dem neuen Abrufzeitpunkt

### Fehler und unbrauchbare Daten
- [ ] **AC-12** — Angenommen ein Nutzer hat einen Ort gespeichert, wenn der Wetterdienst einen Fehler meldet, nicht erreichbar ist oder nicht innerhalb von 10 Sekunden antwortet, dann sieht er spätestens nach 10 Sekunden im Abschnitt die Meldung „Die Wetterdaten konnten gerade nicht geladen werden.“ ohne technische Details, einen Button „Erneut versuchen“ und keine Vorhersagewerte
- [ ] **AC-13** — Angenommen der Wetterdienst antwortet, wenn für einen der drei Tage einer der fünf Werte fehlt oder ungültig ist (keine Zahl, Wahrscheinlichkeit unter 0 oder über 100 %, negative Niederschlagsmenge oder Windgeschwindigkeit, Tiefst- über Höchsttemperatur) oder weniger als drei Tage geliefert werden, dann behandelt die App die gesamte Vorhersage als fehlgeschlagen und zeigt den Fehlerzustand aus AC-12, nie einzelne Teilwerte
- [ ] **AC-14** — Angenommen eine Vorhersage wird angezeigt, wenn ein erneuter Abruf („Aktualisieren“ oder Neuladen der Seite) fehlschlägt, dann verschwinden die bisherigen Werte und der Fehlerzustand aus AC-12 erscheint; eine frühere Vorhersage wird nie als aktuell angezeigt
- [ ] **AC-15** — Angenommen ein Nutzer sucht einen Ort, wenn die Ortssuche einen Fehler meldet, nicht erreichbar ist oder nicht innerhalb von 10 Sekunden antwortet, dann sieht er eine verständliche Meldung ohne technische Details und einen Button „Erneut versuchen“, und sein gespeicherter Ort sowie dessen Vorhersage bleiben unverändert
- [ ] **AC-16** — Angenommen ein Fehlerzustand wird angezeigt (AC-12 oder AC-15), wenn der Nutzer „Erneut versuchen“ wählt und der Dienst jetzt antwortet, dann erscheinen die Vorhersage bzw. die Trefferliste wie bei einem normalen Abruf

### Datenschutz und Zugriffsschutz
- [ ] **AC-17** — Angenommen es gibt zwei angemeldete Nutzer A und B, die jeweils einen Ort gespeichert haben, wenn A seinen Ort abfragt, dann erhält A genau seinen eigenen Ort; und wenn A versucht, den Ort von B zu lesen, anzulegen, zu ändern oder zu löschen, auch durch eine direkte Datenabfrage an der Oberfläche vorbei, dann erhält A keine Daten von B, und B's Ort bleibt unverändert
- [ ] **AC-18** — Angenommen jemand ist nicht angemeldet, wenn er gespeicherte Orte direkt abfragt oder die Ortssuche bzw. den Vorhersageabruf der App aufruft, dann erhält er keine Ortsdaten und keine Vorhersage
- [ ] **AC-19** — Angenommen ein Nutzer hat einen Ort gespeichert, wenn er sein Konto über „Konto löschen“ (PROJ-1 AC-22) löscht, dann ist auch sein gespeicherter Ort sofort aus dem laufenden System gelöscht (Art. 17 DSGVO)
- [ ] **AC-20** — Angenommen die App sucht einen Ort oder ruft eine Vorhersage ab, wenn die Anfrage an Open-Meteo geht, dann enthält sie nur den Suchbegriff bzw. die Koordinaten des Orts, aber weder E-Mail-Adresse noch Nutzer-ID noch die IP-Adresse des Nutzers (Art. 5 Abs. 1 lit. c, Art. 25 DSGVO)
- [ ] **AC-21** — Angenommen ein Nutzer sucht und wählt einen Ort, wenn der Ort gespeichert wird, dann werden nur Name, Region/Bundesland, Land und Koordinaten des gewählten Treffers gespeichert; der eingegebene Suchbegriff und die Vorhersage werden nicht gespeichert (Art. 5 Abs. 1 lit. c DSGVO)
- [ ] **AC-22** — Angenommen ein Besucher öffnet die Seite „Datenschutz“, wenn er sie liest, dann erfährt er, dass ein gespeicherter Ort (Name, Region, Land, Koordinaten) zum Konto gehört und wozu, wie lange er gespeichert bleibt (bis zum Entfernen, Ersetzen oder zur Kontolöschung), dass Open-Meteo (OpenMeteo GmbH, Schweiz) bei jeder Suche bzw. jedem Abruf die IP-Adresse des PlanWetter-Servers und den Suchbegriff bzw. die Koordinaten des Orts erhält, ohne Kontobezug, dass diese Anfragedaten, etwa die Koordinaten, laut Open-Meteo bis zu 90 Tage in dessen Webserver-Protokollen stehen können, und wie man den Ort entfernt (Art. 13 DSGVO)

## Edge Cases
- **EC-1** — Angenommen ein Ort wird gerade gespeichert, entfernt, gesucht oder eine Vorhersage geladen, wenn der Nutzer den zugehörigen Button erneut klickt (Doppelklick), dann ist der Button bis zum Abschluss gesperrt und die Aktion wird nur einmal ausgeführt
- **EC-2** — Angenommen ein Nutzer hat zwei Tabs offen, wenn er nacheinander in jedem Tab einen anderen Ort speichert, dann ist der zuletzt gespeicherte Ort sein Ort, es gibt nie zwei gespeicherte Orte für ihn, und der andere Tab zeigt nach dem Neuladen den zuletzt gespeicherten Ort
- **EC-3** — Angenommen ein Vorhersageabruf läuft noch, wenn der Nutzer inzwischen einen anderen Ort speichert, dann wird eine verspätete Antwort für den alten Ort verworfen, und angezeigt wird nur die Vorhersage zum aktuell angezeigten Ort
- **EC-4** — Angenommen Open-Meteo lehnt Anfragen ab, weil das Abruflimit des kostenlosen Tarifs erreicht ist, wenn der Nutzer die Vorhersage oder die Ortssuche aufruft, dann sieht er den normalen Fehlerzustand (AC-12 bzw. AC-15)
- **EC-5** — Angenommen der Nutzer bricht den Bestätigungsdialog von „Ort entfernen“ ab, wenn er den Dialog schließt, dann bleiben Ort und Vorhersage unverändert
- **EC-6** — Angenommen der Nutzer wählt in der Trefferliste genau den Ort, der schon gespeichert ist, wenn er ihn auswählt, dann bleibt es bei einem gespeicherten Ort, er sieht „Ort gespeichert“ und die Vorhersage wird neu abgerufen
- **EC-7** — Angenommen der Ort wurde in einem anderen Tab entfernt, wenn der Nutzer im ersten Tab „Aktualisieren“ wählt, dann sieht er den Leerzustand aus AC-1 statt einer Vorhersage
- **EC-8** — Angenommen der Suchbegriff enthält Umlaute, Bindestriche, Apostrophe oder Leerzeichen (z. B. „Frankfurt (Oder)“, „L'Aquila“, „Bad Tölz“), wenn der Nutzer sucht, dann wird die Suche normal ausgeführt; Sonderzeichen werden nie als Code oder Abfragebestandteil ausgeführt
- **EC-9** — Angenommen zwei oder mehr Treffer haben trotz Landkreis dieselbe Anzeige (z. B. zwei Orte „Neukirchen“ im Kreis Ostholstein), wenn die Trefferliste erscheint, dann zeigen genau diese Treffer zusätzlich ihre auf zwei Nachkommastellen gerundeten Koordinaten (z. B. „54,32° N, 11,01° O“); alle anderen Treffer bleiben ohne Koordinaten _(neu 2026-12-09, QA PROJ-2 BUG-1)_

## Technical Requirements (optional)
- Qualitätsszenario Zeitgrenze: AC-12 und AC-15. Reiz: Der Wetterdienst bzw. die Ortssuche antwortet nicht. Umgebung: lokaler Betrieb (`npm run dev`), ein Nutzer. Reaktion: Fehlerzustand mit „Erneut versuchen“. Grenze: spätestens 10 Sekunden nach Beginn des Abrufs. Messung: in `/qa` mit einer simulierten, nicht antwortenden bzw. verzögerten Gegenstelle.
- Externe Daten sind nicht vertrauenswürdig (SEC-02): AC-13 und EC-8. Die Antworten von Open-Meteo werden vor Anzeige und Weitergabe an PROJ-3 vollständig geprüft.
- Identität und Eigentümerschaft (SEC-03): AC-17 und AC-18. Jede Seite und jede Server-Aktion mit Ortsdaten prüft die Anmeldung über die Regel aus `docs/app-shell.md`.
- Keine Kosten: Ortssuche und Vorhersage laufen ohne kostenpflichtige API und ohne kostenpflichtigen Schlüssel (PRD → Rahmenbedingungen).
- Für Last und Verfügbarkeit gibt es keine weiteren Ziele: 1 bis 5 Testkonten, kaum gleichzeitige Nutzung (PRD → Betriebsbedingungen).

## Open Questions
- [x] `/architecture`: Anbindung von Open-Meteo über einen kostenlosen MCP-Server oder direkt über die schlüsselfreie API? Das PRD bevorzugt MCP und verlangt ein ADR, falls MCP nicht stabil vorführbar ist. → direkte API, nur vom Server (ADR-003, `design.md`)
- [x] `/architecture`: Wie bleibt AC-20 (keine IP-Adresse des Nutzers bei Open-Meteo) mit der gewählten Anbindung gewährleistet? → Aufrufe nur vom Server, feste Parameter, keine weitergereichten Header (`design.md`)
- [ ] `/architecture` / vor echten Nutzern: Region der Open-Meteo-Server, Nutzungsbedingungen des kostenlosen Tarifs und Rolle (Auftragsverarbeiter oder eigenständiger Empfänger) klären, siehe `docs/privacy.md`.
- [x] Vor `/build`: `/refine PROJ-1` für AC-19, weil PROJ-2 die dort wörtlich verlangte Willkommenskarte ersetzt (siehe `design.md`) → erledigt: AC-19 prüft Kopfzeile und Überschrift „Übersicht“, Nachprüfung in `/qa PROJ-2` (2026-12-09)

## Decision Log

### Product Decisions
| Decision | Rationale | Date |
|----------|-----------|------|
| Drei Tage (heute, morgen, übermorgen) als Tageswerte, keine stündlichen Werte | PRD begrenzt auf höchstens drei Tage. Tageswerte passen direkt zur Ampel in PROJ-3, bleiben übersichtlich und gut testbar. | 2026-12-09 |
| Genau fünf Werte pro Tag: Temperatur min/max, Niederschlagswahrscheinlichkeit, Niederschlagsmenge, maximale Windgeschwindigkeit | Das sind die Werte, die das Briefing verlangt und PROJ-3 bewertet. Weitere Werte hätten keinen Nutzen für die Bewertung. | 2026-12-09 |
| Ortssuche per Name mit Trefferliste (max. 10, mit Region und Land), kein GPS, keine Koordinateneingabe | Gleichnamige Orte bleiben unterscheidbar. GPS bräuchte eine Berechtigungsabfrage und erhebt mehr personenbezogene Daten, für einen gespeicherten Planungsort ohne Mehrwert. | 2026-12-09 |
| Suchbegriff 2 bis 100 Zeichen | Unter 2 Zeichen sind Treffer nicht sinnvoll. 100 Zeichen decken lange Ortsnamen ab und begrenzen unsinnige Eingaben. | 2026-12-09 |
| Ein Ort pro Nutzer, ein neuer ersetzt den alten | MVP-Rahmen aus PRD und Datenmodell. | 2026-12-09 |
| Vorhersage automatisch beim Öffnen und nach Ortswechsel, zusätzlich „Aktualisieren“; Vorhersage wird nicht gespeichert | Kein zusätzlicher Klick für das Wichtigste. Nicht zu speichern verhindert, dass veraltete Werte als aktuell erscheinen (PRD → Betriebsbedingungen). Gespeichert wird erst die Prüfung in PROJ-3. | 2026-12-09 |
| 10 Sekunden Zeitgrenze, danach Fehlerzustand mit „Erneut versuchen“ | Der Nutzer wartet nie unbestimmt. 10 Sekunden lassen einem langsamen, aber funktionierenden Dienst genug Zeit. | 2026-12-09 |
| Alles oder nichts: Unvollständige oder ungültige Daten gelten als Fehler | PROJ-3 darf nie auf lückenhaften Daten bewerten (PRD: keine erfundene Bewertung). | 2026-12-09 |
| Eine frühere Vorhersage wird nach einem fehlgeschlagenen Abruf nicht weiter angezeigt | Keine veraltete Bewertung (PRD → Erfolgskriterien, App-Shell → Fehlermuster). | 2026-12-09 |
| „Ort entfernen“ mit Bestätigung (AC-6) | Der Ort kann privat sein (z. B. Wohnort). Selbst entfernen zu können ist Datenminimierung und erspart den Umweg über „Konto löschen“. | 2026-12-09 |
| Feste Einheiten °C, mm, %, km/h | Deutsche Oberfläche. PROJ-3 vergleicht mit festen Einheiten. | 2026-12-09 |
| „Heute“ ist der Kalendertag am gespeicherten Ort, die Abrufzeit wird in Browserzeit angezeigt | Die Vorhersage betrifft den Ort, der Abrufzeitpunkt den Nutzer. | 2026-12-09 |
| Kein eigenes Abruf-Limit, nur gesperrte Buttons während des Ladens; zuletzt gespeicherter Ort gewinnt | Bei 1 bis 5 Testkonten genügt das. Ein erreichtes Limit bei Open-Meteo führt zum normalen Fehlerzustand. | 2026-12-09 |
| Quellenangabe mit Link auf Open-Meteo.com und auf die Lizenz CC BY 4.0 direkt bei der Vorhersage (AC-10, nachgezogen in `/architecture`) | Open-Meteo stellt die Daten unter CC BY 4.0 bereit und verlangt Namensnennung, einen Link auf die Lizenz und einen Link neben jeder Stelle, an der die Daten erscheinen. | 2026-12-09 |
| Datenschutzhinweis nennt Server-IP, Anfragedaten und die bis zu 90 Tage in Open-Meteo-Protokollen (AC-22, nachgezogen in `/architecture`) | Laut Nutzungsbedingungen von Open-Meteo können Webserver-Protokolle Koordinaten enthalten und werden nach 90 Tagen gelöscht. Die Information nach Art. 13 muss das nennen, auch wenn kein Kontobezug besteht. | 2026-12-09 |
| Löschung mit dem Konto (AC-19), keine Kontodaten und keine IP-Adresse an Open-Meteo (AC-20), nur der gewählte Treffer wird gespeichert (AC-21), Hinweis in den Datenschutzhinweisen (AC-22) | Ergebnis der Datenschutzprüfung (`/dsgvo PROJ-2`, Art. 5, 13, 17, 25 DSGVO). AC-19 erfüllt die Vorgabe aus `/dsgvo PROJ-1`. | 2026-12-09 |
| Trefferliste zeigt zusätzlich den Landkreis; nur bei danach noch gleichen Zeilen gerundete Koordinaten (AC-2, EC-9). Landkreis wird nur angezeigt, nicht gespeichert; die Ortszeile nach dem Speichern (AC-5) bleibt Name, Region, Land. Keine Postleitzahl. | QA PROJ-2 BUG-1: Bei „Neukirchen“ erschienen drei identische Zeilen, ein falscher Ort ließ sich unbemerkt speichern. Der Landkreis trennt fast alle Fälle, zwei Treffer im Kreis Ostholstein bleiben gleich, eindeutig sind nur Koordinaten. Postleitzahlen liefert Open-Meteo selten (bei Neukirchen keine) und für Großstädte nur zwei beliebige von hunderten, das würde in die Irre führen. Kein Speichern des Landkreises hält AC-21 und die Datenschutzhinweise unverändert. | 2026-12-09 |
