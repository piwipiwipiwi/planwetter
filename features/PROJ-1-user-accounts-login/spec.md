# PROJ-1: Benutzerkonto & Login

## Dependencies
- Keine. PROJ-2 und PROJ-3 setzen auf diesem Feature auf (angemeldeter Nutzer, Profil, App-Rahmen).

## User Stories
- Als Besucher möchte ich mit E-Mail-Adresse und Passwort ein Konto anlegen, damit ich PlanWetter sofort nutzen kann, ohne auf eine Bestätigungsmail zu warten.
- Als registrierter Nutzer möchte ich mich anmelden und abmelden, damit nur ich an meine persönliche Planung komme.
- Als Nutzer möchte ich, dass nur ich meine gespeicherten Daten sehen und ändern kann, damit andere Konten keinen Zugriff darauf haben.
- Als Nutzer möchte ich angemeldet bleiben, bis ich mich abmelde, damit ich mich nicht bei jedem Öffnen neu anmelden muss.
- Als Nutzer möchte ich, dass mein Konto vor automatisiertem Passwort-Raten geschützt ist, damit niemand durch massenhaftes Ausprobieren hineinkommt.
- Als Nutzer möchte ich mein Konto selbst löschen können, damit meine Daten nicht dauerhaft gespeichert bleiben.
- Als Besucher möchte ich schon vor der Registrierung nachlesen können, was mit meinen Daten passiert, damit ich entscheiden kann, ob ich ein Konto anlege.

## Out of Scope
- **„Passwort vergessen“ / Zurücksetzen per E-Mail-Link.** Die Prüfungsaufgabe verlangt es nicht, und es hängt vom Mailversand ab. Wer bei einem Testkonto das Passwort vergisst, legt ein neues an.
- **Bestätigung der E-Mail-Adresse** per Mail vor der ersten Anmeldung (siehe Product Decisions)
- **Passwort ändern** im angemeldeten Zustand
- **E-Mail-Adresse ändern** (Ersatz: Konto löschen und neu anlegen, siehe `docs/privacy.md`)
- **Profil bearbeiten**, Anzeigename und weitere Profilangaben
- **Datenexport** in der App (bei Bedarf manuell auf Anfrage, siehe `docs/privacy.md`)
- Anmeldung über Google, GitHub, Magic Link oder Einmalcode
- Rollen, Admin-Ansicht oder Einsicht in fremde Konten
- Checkbox „Angemeldet bleiben“ (die Anmeldung bleibt ohnehin erhalten, siehe AC-16)
- Prüfung des Passworts gegen Listen bekannter geleakter Passwörter (siehe Product Decisions)
- **Fünf-Versuche-Sperre für direkte Aufrufe des Anmeldedienstes** an PlanWetter vorbei. Dagegen schützen die Bot-Prüfung (AC-7) und die Limits von Supabase (siehe Product Decisions)
- **Löschen von Ort, Grenzwerten und letzter Prüfung.** Das bekommt je ein eigenes Akzeptanzkriterium in PROJ-2 und PROJ-3, die die Löschung ihrer Daten zusammen mit dem Konto prüfen. Diese Spec prüft Konto und Profil.

## Acceptance Criteria

### Registrierung
- [ ] **AC-1** — Angenommen ein abgemeldeter Besucher ist auf der Registrierungsseite, wenn er eine gültige E-Mail-Adresse und ein Passwort mit 8 bis 72 Zeichen eingibt, die Bot-Prüfung besteht und das Formular absendet, dann wird ein Konto angelegt, er ist ohne Bestätigungsmail sofort angemeldet und landet in der Übersicht
- [ ] **AC-2** — Angenommen eine Registrierung war erfolgreich, wenn das Konto angelegt wird, dann entsteht automatisch genau ein Profil, das nur die Verknüpfung zum Konto und den Zeitpunkt der Registrierung enthält
- [ ] **AC-3** — Angenommen ein Besucher füllt das Registrierungsformular aus, wenn das Passwort kürzer als 8 oder länger als 72 Zeichen ist, dann erscheint direkt unter dem Passwortfeld eine verständliche Fehlermeldung und das Formular wird nicht abgeschickt
- [ ] **AC-4** — Angenommen ein Besucher füllt das Registrierungs- oder Anmeldeformular aus, wenn ein Feld leer ist oder die E-Mail-Adresse kein gültiges Format hat, dann erscheint die Fehlermeldung direkt unter dem betroffenen Feld und das Formular wird nicht abgeschickt
- [ ] **AC-5** — Angenommen ein Besucher ist auf der Registrierungs- oder Anmeldeseite, wenn er auf das Augen-Symbol im Passwortfeld klickt, dann wird das Passwort im Klartext angezeigt, und ein weiterer Klick verbirgt es wieder
- [ ] **AC-6** — Angenommen es gibt bereits ein Konto mit einer E-Mail-Adresse, wenn sich jemand mit derselben Adresse registriert (ohne Rücksicht auf Groß- und Kleinschreibung und auf Leerzeichen am Anfang oder Ende), dann wird kein zweites Konto angelegt und keine Anmeldung durchgeführt, und es erscheint die neutrale Meldung „Die Registrierung war mit diesen Angaben nicht möglich. Falls du bereits ein Konto hast, melde dich an.“ mit einem Link zur Anmeldung
- [ ] **AC-7** — Angenommen ein Besucher sendet das Registrierungs- oder das Anmeldeformular ab, wenn die Bot-Prüfung fehlschlägt oder fehlt, dann wird weder ein Konto angelegt noch eine Anmeldung durchgeführt, der Versuch zählt nicht als fehlgeschlagener Anmeldeversuch (AC-11, AC-12), und er sieht eine verständliche Meldung, dass die Sicherheitsprüfung wiederholt werden muss. Die Bot-Prüfung gilt auch für Anfragen, die den Anmeldedienst direkt und an PlanWetter vorbei aufrufen.
- [ ] **AC-8** — Angenommen von derselben Quelle wurden innerhalb einer Stunde bereits 5 Registrierungen versucht, wenn ein weiterer Versuch erfolgt, dann wird er abgelehnt und der Besucher sieht „Zu viele Registrierungen. Bitte versuche es später erneut.“ (Grenzwert in `/architecture` bestätigt, 2026-12-07)

### Anmeldung
- [ ] **AC-9** — Angenommen ein registrierter Nutzer ist abgemeldet, wenn er auf der Anmeldeseite seine richtige E-Mail-Adresse (ohne Rücksicht auf Groß- und Kleinschreibung) und sein Passwort eingibt und die Bot-Prüfung besteht, dann ist er angemeldet und landet in der Übersicht
- [ ] **AC-10** — Angenommen ein Anmeldeversuch schlägt fehl, wenn die Fehlermeldung erscheint, dann lautet sie für eine unbekannte Adresse und für ein falsches Passwort gleich: „E-Mail-Adresse oder Passwort ist falsch.“
- [ ] **AC-11** — Angenommen für dieselbe E-Mail-Adresse gab es innerhalb von 15 Minuten 5 fehlgeschlagene Anmeldeversuche über PlanWetter, wenn ein weiterer Versuch über PlanWetter erfolgt, auch mit richtigem Passwort, bevor 15 Minuten seit dem fünften Fehlversuch vergangen sind, dann wird er abgelehnt und der Nutzer sieht „Zu viele Anmeldeversuche. Bitte versuche es in X Minuten erneut.“, wobei X die bis zum Ende der Sperre verbleibenden Minuten sind (auf volle Minuten aufgerundet); abgelehnte Versuche während der Sperre verlängern sie nicht. Die Sperre gilt für Anmeldeversuche über die Anmeldeseite von PlanWetter; direkte Aufrufe des Anmeldedienstes an PlanWetter vorbei erfasst sie nicht (dagegen schützt die Bot-Prüfung aus AC-7)
- [ ] **AC-12** — Angenommen von derselben Quelle gab es innerhalb von 15 Minuten 5 fehlgeschlagene Anmeldeversuche über PlanWetter, auch für verschiedene E-Mail-Adressen, wenn ein weiterer Versuch von dieser Quelle über PlanWetter erfolgt, bevor 15 Minuten seit dem fünften Fehlversuch vergangen sind, dann wird er mit derselben Meldung und nach derselben Regel wie in AC-11 abgelehnt

### Sitzung und Zugriffsschutz
- [ ] **AC-13** — Angenommen ein Besucher ist abgemeldet, wenn er die Übersicht oder eine andere geschützte Seite direkt aufruft, dann wird er zur Anmeldeseite umgeleitet, ohne geschützte Inhalte zu sehen, und kommt nach erfolgreicher Anmeldung in die Übersicht
- [ ] **AC-14** — Angenommen ein Nutzer ist angemeldet, wenn er die Anmelde- oder Registrierungsseite aufruft, dann wird er zur Übersicht weitergeleitet
- [ ] **AC-15** — Angenommen jemand ruft die Startseite `/` auf, wenn er angemeldet ist, dann landet er in der Übersicht, und wenn er abgemeldet ist, auf der Anmeldeseite
- [ ] **AC-16** — Angenommen ein Nutzer ist angemeldet, wenn er den Browser schließt und PlanWetter später wieder öffnet, dann ist er weiterhin angemeldet, solange er sich nicht abgemeldet hat und die Sitzung nicht abgelaufen ist
- [ ] **AC-17** — Angenommen ein Nutzer ist angemeldet, wenn er in der Kopfzeile auf „Abmelden“ klickt, dann ist seine Sitzung sofort beendet, er landet auf der Anmeldeseite mit dem Hinweis „Du wurdest abgemeldet“, und auch über die Zurück-Taste des Browsers sieht er keine geschützten Inhalte mehr
- [ ] **AC-18** — Angenommen die Sitzung eines Nutzers ist abgelaufen, während die Übersicht offen ist, wenn er dort die nächste Aktion ausführt, dann wird er zur Anmeldeseite geleitet und sieht „Deine Sitzung ist abgelaufen. Bitte melde dich erneut an.“

### App-Rahmen
- [ ] **AC-19** — Angenommen ein Nutzer ist angemeldet, wenn er die Übersicht öffnet, dann sieht er eine Kopfzeile mit „PlanWetter“ links und seiner E-Mail-Adresse sowie „Abmelden“ rechts, und darunter einen Inhaltsbereich mit der für Screenreader zugänglichen Seitenüberschrift „Übersicht“ (Überschrift der Ebene 1). Was der Inhaltsbereich zeigt, legen die Features für Ort, Vorhersage und Bewertung fest (PROJ-2, PROJ-3); die frühere Willkommenskarte darf dafür entfallen

### Datenzugriff (RLS)
- [ ] **AC-20** — Angenommen es gibt zwei angemeldete Nutzer A und B, wenn jeder sein eigenes Profil abfragt, dann erhält A genau sein eigenes Profil und B genau sein eigenes Profil; und wenn A versucht, das Profil von B zu lesen, zu ändern oder zu löschen, auch durch eine direkte Datenabfrage an der Oberfläche vorbei, dann erhält A keine Daten von B, und B's Profil bleibt unverändert
- [ ] **AC-21** — Angenommen jemand ist nicht angemeldet, wenn er Profildaten direkt abfragt, dann erhält er keine Daten

### Datenschutz (aus `/dsgvo PROJ-1`)
- [ ] **AC-22** — Angenommen ein Nutzer ist angemeldet, wenn er in der App „Konto löschen“ wählt und den folgenden Bestätigungsdialog bestätigt, dann werden sein Konto und sein Profil sofort aus dem laufenden System gelöscht, er wird abgemeldet und landet auf der Anmeldeseite, und eine erneute Anmeldung mit den bisherigen Zugangsdaten schlägt mit der Meldung aus AC-10 fehl (Art. 17 DSGVO)
- [ ] **AC-23** — Angenommen ein Besucher ist abgemeldet oder angemeldet, wenn er auf irgendeiner Seite, auch auf der Registrierungs- und der Anmeldeseite, den Link „Datenschutz“ öffnet, dann sieht er ohne Anmeldung eine Seite, die erklärt, welche Daten gespeichert werden und wozu, welche Dienste tatsächlich eingesetzt sind, wie lange die Daten gespeichert bleiben (einschließlich längerer Fristen für Backups und Sicherheitsprotokolle, falls vorhanden) und wie man sein Konto löscht (Art. 13 DSGVO)

## Edge Cases
- **EC-1** — Angenommen das Anmeldesystem ist nicht erreichbar oder antwortet nicht, wenn ein Besucher sich registriert oder anmeldet, dann erscheint „Die Anmeldung ist gerade nicht möglich. Bitte versuche es später erneut.“ ohne technische Details, die E-Mail-Adresse bleibt im Formular erhalten und nur das Passwortfeld wird geleert
- **EC-2** — Angenommen ein Formular wird gerade gesendet, wenn der Nutzer den Button erneut klickt, dann ist der Button deaktiviert und zeigt einen Ladezustand, und es entsteht weder ein zweites Konto noch eine zweite Anmeldung
- **EC-3** — Angenommen jemand registriert sich in zwei Tabs gleichzeitig mit derselben E-Mail-Adresse, wenn beide Anfragen fast zeitgleich ankommen, dann entsteht genau ein Konto mit genau einem Profil, und der andere Tab erhält die Meldung aus AC-6
- **EC-4** — Angenommen ein Nutzer ist in zwei Tabs angemeldet, wenn er sich in einem Tab abmeldet oder sein Konto löscht, dann wird er im anderen Tab spätestens bei der nächsten Aktion zur Anmeldeseite geleitet und sieht keine geschützten Inhalte mehr
- **EC-5** — Angenommen ein Nutzer ist durch AC-11 oder AC-12 gesperrt, wenn 15 Minuten seit dem fünften Fehlversuch vergangen sind, dann ist die Sperre beendet, die bisherigen Fehlversuche zählen nicht mehr, und er kann sich mit dem richtigen Passwort wieder normal anmelden
- **EC-6** — Angenommen der Nutzer bricht den Bestätigungsdialog von „Konto löschen“ ab, wenn er den Dialog schließt, dann bleiben Konto und Profil unverändert und er bleibt angemeldet

## Technical Requirements (optional)
- Sicherheit: AC-7, AC-8, AC-10 bis AC-12 setzen den Missbrauchsschutz für Zugangsdaten um (SEC-04). AC-20 und AC-21 setzen Identität und Eigentümerschaft auf Datenebene um (SEC-03). Fehlermeldungen enthalten keine technischen Details (EC-1).
- Keine kostenpflichtigen Dienste: Bot-Prüfung und Anmeldesystem müssen im kostenlosen Tarif funktionieren (PRD → Rahmenbedingungen).
- Für Zeit, Last oder Verfügbarkeit gibt es keine gesonderten Ziele: 1 bis 5 Testkonten, kaum gleichzeitige Nutzung (PRD → Betriebsbedingungen).

## Open Questions
- [x] `/architecture`: Welche Limits setzt Supabase für Registrierung und Anmeldung schon selbst durch, und passt der vorgeschlagene Wert von 5 Registrierungen pro Stunde und Quelle (AC-8) dazu? → beantwortet in `design.md` (AC-8 bleibt bei 5 pro Stunde)
- [x] `/architecture`: Wie wirkt sich der eingebaute CAPTCHA-Schutz von Supabase auf die Anmeldung aus? Verlangt er die Prüfung dann auch beim Login, braucht es eine Abwägung und gegebenenfalls `/refine PROJ-1`, weil die Spec beim Login kein CAPTCHA vorsieht. → beantwortet in `design.md`: Er gilt immer auch für den Login.
- [x] `/architecture`: CAPTCHA-Anbieter und seine Datenflüsse festhalten (welche Daten, wohin, Region, AVV) und in `docs/privacy.md` nachtragen. → Cloudflare Turnstile, siehe `design.md` und `docs/privacy.md`
- [x] `/architecture`: Aufbewahrungsfristen von Backups und Sicherheits- bzw. Auth-Protokollen ermitteln und dokumentieren, falls sie über die Kontolöschung hinaus bestehen. Sie fließen in die Datenschutzhinweise (AC-23) ein. → siehe `design.md` und `docs/privacy.md`
- [x] `/architecture`: Wie bekommt der Prüfer einen funktionierenden CAPTCHA-Schlüssel für seinen Testbetrieb, ohne dass ein Schlüssel im Repository landet? → siehe `design.md`
- [x] `/refine PROJ-1` vor `/tasks`: AC-7 und die Product Decision zum Bot-Schutz auf die Anmeldung erweitern. → erledigt: AC-7, AC-9, AC-11 und AC-12 angepasst (2026-12-07)
- [ ] Geändertes AC-19 (2026-12-09) in der QA nachprüfen: in der Regressions-Lane von `/qa PROJ-2`, sobald die Wetteransicht die Willkommenskarte ersetzt hat (Kopfzeile, Überschrift „Übersicht“ im Barrierefreiheitsbaum)

## Decision Log

### Product Decisions
| Decision | Rationale | Date |
|----------|-----------|------|
| Keine Bestätigung der E-Mail-Adresse, nach der Registrierung sofort angemeldet | Die Vorführung soll nicht vom Mailversand abhängen (Free Plan stark begrenzt, Spam-Risiko). Es gibt nur Testkonten (ADR-001). Bewusst in Kauf genommen: Man kann sich mit fremden oder erfundenen Adressen registrieren. | 2026-12-07 |
| Passwort 8 bis 72 Zeichen, keine Zeichenklassen-Pflicht, kein Wiederholungsfeld, dafür ein Augen-Symbol | Zeichenklassen-Regeln führen zu vorhersagbaren Passwörtern. Das Augen-Symbol verhindert Tippfehler bei kürzerem Formular. 72 Zeichen als saubere Obergrenze. | 2026-12-07 |
| Keine Prüfung gegen geleakte Passwörter | Bei Supabase nur im kostenpflichtigen Plan verfügbar, das widerspricht der Vorgabe „keine Kosten“. | 2026-12-07 |
| „Passwort vergessen“ nicht im MVP | Von der Prüfungsaufgabe nicht verlangt und vom Mailversand abhängig. Nach kurzem Hin und Her bewusst ausgeschlossen. | 2026-12-07 |
| Login-Sperre nach 5 Fehlversuchen in 15 Minuten, pro E-Mail-Adresse und pro Quelle | Pflichtschutz gegen automatisiertes Raten. Der Zähler pro Quelle verhindert auch, ein häufiges Passwort gegen viele Adressen zu probieren. | 2026-12-07 |
| Die Sperre endet fest 15 Minuten nach dem fünften Fehlversuch, nicht mit einem gleitenden Fenster; die Meldung nennt die verbleibenden Minuten | Ein festes Ende lässt sich dem Nutzer ehrlich mitteilen („in X Minuten“). Bei einem gleitenden Fenster hinge das Ende von älteren Versuchen ab, und die Meldung wäre ungenau. Versuche während der Sperre verlängern sie nicht, damit ein Nutzer sich nicht selbst dauerhaft aussperrt. | 2026-12-07 |
| ~~Bot-Prüfung bei der Registrierung, nicht beim Login~~ **Ersetzt** durch die nächste Zeile | Ursprünglich: verhindert massenhaftes Anlegen von Konten, beim Login reiche die Sperre nach Fehlversuchen. Laut `/architecture` lässt sich das Supabase-CAPTCHA nicht auf die Registrierung beschränken. | 2026-12-07 |
| Bot-Prüfung bei Registrierung **und** Anmeldung (ersetzt die Zeile davor, `/refine`) | Das Supabase-CAPTCHA gilt immer für beide. Nur so braucht auch ein direkter Aufruf des Anmeldedienstes an PlanWetter vorbei für jeden Versuch eine bestandene Prüfung. Die App-Sperre aus AC-11/12 erfasst solche Aufrufe nicht. Etwas mehr Reibung beim Login (meist unsichtbar) wird in Kauf genommen. | 2026-12-07 |
| Die Fünf-Versuche-Sperre gilt für Anfragen über PlanWetter | Die Sperre zählt in PlanWetter. Direkte Aufrufe des Anmeldedienstes sieht die App nicht. Statt einer Zusage, die sich nicht halten lässt, steht die Grenze ausdrücklich in AC-11 und AC-12. Gegen direkte Aufrufe schützen die Bot-Prüfung (AC-7) und die Limits von Supabase. | 2026-12-07 |
| 5 Registrierungen pro Stunde und Quelle | Zusätzliche Bremse neben der Bot-Prüfung. In `/architecture` bestätigt: Die Supabase-Limits greifen pro IP, sehen aber nur den PlanWetter-Server und ersetzen den Wert deshalb nicht. | 2026-12-07 |
| Profil minimal: nur Konto-Verknüpfung und Registrierungszeitpunkt, keine Bearbeitungsseite | Datensparsamkeit (Haltung „lean“). Das Profil ist der Anker für die Daten aus PROJ-2 und PROJ-3 und der Nachweis für RLS. Ein Anzeigename hätte keinen Nutzen. | 2026-12-07 |
| Anmeldung bleibt über Browser-Neustarts erhalten, ohne Checkbox „Angemeldet bleiben“ | Weniger Reibung bei einer persönlichen Planungs-App. Abmelden beendet die Sitzung sofort. | 2026-12-07 |
| Keine Rücksprungadresse nach der Anmeldung, immer zur Übersicht | Es gibt nur eine geschützte Seite. | 2026-12-07 |
| Neutrale Meldung bei bereits registrierter E-Mail-Adresse; das Restrisiko der Konto-Erkennung wird akzeptiert | Die Meldung nennt nicht, dass die Adresse vergeben ist. Ohne Bestätigungsmail lässt sich trotzdem am Ergebnis (sofort angemeldet oder Meldung) erkennen, ob eine Adresse existiert. Bot-Prüfung und Registrierungslimit begrenzen das. Akzeptiert, weil es nur Testkonten gibt. | 2026-12-07 |
| Kontolöschung sofort und selbst in der App (AC-22) | Ergebnis der Datenschutzprüfung (Art. 17 DSGVO). PROJ-1 prüft Konto und Profil. PROJ-2 und PROJ-3 prüfen die Löschung ihrer Daten jeweils mit einem eigenen Kriterium. | 2026-12-07 |
| Datenschutzhinweise vor der Registrierung erreichbar (AC-23) | Ergebnis der Datenschutzprüfung (Art. 13 DSGVO): Information vor bzw. bei der Erhebung, mit den tatsächlich eingesetzten Diensten, Speicherdauer und dem Weg zur Löschung. | 2026-12-07 |
| ~~AC-19 verlangt die Willkommenskarte im Wortlaut~~ **Ersetzt** durch die nächste Zeile | Ursprünglich: Platzhalter, solange PROJ-2/3 fehlen, prüfbarer Text für die Übersicht. | 2026-12-07 |
| AC-19 prüft Kopfzeile und die zugängliche Überschrift „Übersicht“, nicht mehr den Text der Willkommenskarte (`/refine`) | Die Willkommenskarte war ein Platzhalter. Laut App-Shell ersetzen PROJ-2 und PROJ-3 sie durch ihre Abschnitte. Ohne die Änderung bräche PROJ-2 den Vertrag eines abgenommenen Features. Prüfbar bleibt, was PROJ-1 tatsächlich verantwortet: Kopfzeile und Seitenrahmen. | 2026-12-09 |
| Kein Datenexport und keine Änderung der E-Mail-Adresse in der App | Haltung „lean“ und nur Testkonten. Auskunft und Übertragbarkeit manuell auf Anfrage, Berichtigung über Löschen und Neuanlegen (siehe `docs/privacy.md`). | 2026-12-07 |
