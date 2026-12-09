# Datenschutz-Übersicht — was PlanWetter mit personenbezogenen Daten macht

> Die ehrliche Übersicht, welche personenbezogenen Daten das Produkt verarbeitet, wozu und wie lange.
>
> - Angelegt und aktuell gehalten von `/dsgvo`, ein Eintrag pro Verarbeitungszweck.
> - Wächst mit dem Produkt: Ändert ein Feature, was gespeichert wird, ändert sich auch sein Eintrag.
> - **Ebene:** Zwecke, Rechtsgrundlagen, Speicherdauer und wer die Daten noch sieht. Felder und Tabellen stehen in `docs/data-model.md` und in den Feature-Designs.
>
> Das Dokument entspricht weitgehend dem Verarbeitungsverzeichnis (Art. 30 DSGVO). Es ist aber ein technisches Arbeitsdokument und keine rechtliche Erklärung. Ob es für den konkreten Fall vollständig ist, entscheidet ein Anwalt oder ein Datenschutzbeauftragter.

**Anwendbares Recht:** DSGVO (EU/DE) mit BDSG und TDDDG, siehe `docs/law/gdpr.md`
**Datenschutz-Haltung:** lean (siehe `docs/PRD.md` → Rahmenbedingungen)
**Verantwortlicher:** Studentisches Praxisprojekt. Der Verantwortliche wird benannt, bevor die App mit echten Nutzern betrieben wird.
**Betrieb:** nur lokal (`npm run dev`), kein öffentliches Deployment, nur Testkonten von Entwickler und Prüfer
**Zuletzt geprüft:** 2026-12-09 (`/dsgvo PROJ-3` in `/write-spec`)

---

## Verarbeitungstätigkeiten

| Zweck | Daten | Von wem | Rechtsgrundlage | Speicherdauer | Beteiligte Dienste |
|---|---|---|---|---|---|
| Benutzerkonten betreiben (PROJ-1) | E-Mail-Adresse, Passwort-Hash, Zeitpunkt der Registrierung und der Anmeldungen, Profil (Konto-Verknüpfung, Registrierungszeitpunkt), Sitzungs-Cookie | Registrierte Nutzer | Art. 6 Abs. 1 lit. b DSGVO (Vertrag: ohne Konto gibt es keinen geschützten Bereich). Das Sitzungs-Cookie ist unbedingt erforderlich (§ 25 Abs. 2 Nr. 2 TDDDG), deshalb ist keine Einwilligung nötig. | Bis zur Löschung des Kontos | Supabase (EU) |
| Login und Registrierung vor Missbrauch schützen (PROJ-1) | SHA-256-Hash der E-Mail-Adresse und der Quelle (IP) in den Zählern, IP-Adresse in den Auth-Protokollen von Supabase, Signale der Bot-Prüfung (IP-Adresse, Browser- und Geräteeigenschaften) | Besucher der Anmelde- und Registrierungsseite | Art. 6 Abs. 1 lit. f DSGVO (berechtigtes Interesse: Schutz der Konten vor automatisiertem Raten und Massenregistrierung) | Zähler: automatisch gelöscht per Cron-Job alle 5 Minuten, Login-Zähler nach höchstens 20 Minuten, Registrierungs-Zähler nach höchstens 65 Minuten. API- und Auth-Protokolle bei Supabase: 1 Tag (Free Plan). Auth-Audit-Logs werden nicht in die Datenbank geschrieben (Einstellung aus). Turnstile: Speicherdauer bei Cloudflare nicht ermittelt. | Supabase (EU); Cloudflare Turnstile (US) |
| Ort speichern und Vorhersage abrufen (PROJ-2) | Gespeicherter Ort: Name, Region/Bundesland, Land, Koordinaten aus der Ortssuche (Ortsmittelpunkt, keine Adresse). Der Suchbegriff wird nur an die Ortssuche geschickt und nicht gespeichert. Die Vorhersage wird nicht gespeichert. | Registrierte Nutzer | Art. 6 Abs. 1 lit. b DSGVO (Vertrag: ohne Ort gibt es keine Vorhersage und keine Bewertung) | Bis der Nutzer den Ort entfernt, ersetzt oder sein Konto löscht | Supabase (EU); Open-Meteo (erhält vom PlanWetter-Server dessen IP-Adresse und den Suchbegriff bzw. die Koordinaten, keine Kontodaten und keine IP-Adresse des Nutzers; Anfragedaten können bis zu 90 Tage in den Webserver-Protokollen von Open-Meteo stehen) |
| Persönliche Wetterbewertung (PROJ-3) | Grenzwerte: zehn Zahlen (Gelb- und Rot-Grenze für Höchst- und Tiefsttemperatur, Niederschlagswahrscheinlichkeit, Niederschlagsmenge, Wind). Letzte Prüfung: Zeitpunkt, Quelle, Ortsname, Region und Land als Momentaufnahme (ohne Koordinaten), die bewerteten Vorhersagewerte der drei Tage, die verwendeten Grenzwerte, Ampelfarbe und Gründe je Tag. Aus Grenzwerten und Prüfungen lassen sich Vorlieben und Aufenthaltsort ableiten. | Registrierte Nutzer | Art. 6 Abs. 1 lit. b DSGVO (Vertrag: die persönliche Bewertung ist der Kern der App) | Grenzwerte: bis der Nutzer sie ändert oder sein Konto löscht. Letzte Prüfung: wird von der nächsten Prüfung ersetzt, gelöscht mit dem Ort („Ort entfernen“) oder mit dem Konto | Supabase (EU). Kein neuer Dienst: Die Bewertung läuft in der App, Open-Meteo erhält nichts zusätzlich. |

## Besondere Kategorien von Daten

- Keine. PROJ-1, PROJ-2 und PROJ-3 speichern keine Gesundheits-, biometrischen oder anderen Daten nach Art. 9 DSGVO.

## Auftragsverarbeiter

| Dienst | Was er verarbeitet | Region | AVV abgeschlossen | Außerhalb der angemessenen Länder? |
|---|---|---|---|---|
| Supabase | Konten, Profile, Auth-Protokolle (inkl. IP-Adressen), alle App-Daten | eu-central-1 (Frankfurt), bestätigt am 2026-12-07 | ☐ (im Supabase-Dashboard abschließen) | US-Unternehmen, Hosting in der EU |
| Cloudflare Turnstile (Bot-Prüfung) | IP-Adresse, Browser- und Geräteeigenschaften bei Registrierung und Anmeldung. Das Widget lädt im Browser von Cloudflare. Das Token prüft Supabase serverseitig bei Cloudflare, die App selbst ruft Cloudflare nicht auf. | globales Netz von Cloudflare (US-Unternehmen) | ☐ (nicht geprüft) | ja, möglich (US-Unternehmen). Ob Cloudflare nach dem EU-US Data Privacy Framework zertifiziert ist, wurde nicht geprüft. |
| Open-Meteo, OpenMeteo GmbH, Bürglen (UR), Schweiz (Ortssuche und Wettervorhersage, PROJ-2) | IP-Adresse des PlanWetter-Servers sowie Suchbegriff der Ortssuche bzw. Koordinaten des gespeicherten Orts, nur vom Server gesendet. Kein Bezug zum Konto: weder E-Mail noch Nutzer-ID noch die IP-Adresse des Nutzers (PROJ-2 AC-20). Laut Open-Meteo können Webserver-Protokolle Koordinaten enthalten und werden nach 90 Tagen gelöscht; IP-Adressen können aus technischen Gründen erhoben werden. | Sitz Schweiz (Angemessenheitsbeschluss der EU), Serverstandort von Open-Meteo nicht angegeben | ☐ (Rolle offen: Auftragsverarbeiter oder eigenständiger Empfänger, siehe unten) | nicht ermittelt |

Es gibt kein Hosting, kein Analytics und kein Fehler-Tracking. Seit PROJ-2 ist Open-Meteo der einzige weitere externe Dienst. Kontodaten werden außerhalb der App nicht weiterverarbeitet, also nicht exportiert und an kein Support-Tool gegeben (bestätigt am 2026-12-07).

## Betroffenenrechte — wie das Produkt sie erfüllt

| Recht | DSGVO | Wie PlanWetter es umsetzt |
|---|---|---|
| Auskunft / Kopie | Art. 15 | Die E-Mail-Adresse steht in der Kopfzeile, der gespeicherte Ort auf der Übersicht (PROJ-2), Grenzwerte und aktuelle Bewertung ebenfalls dort (PROJ-3). Eine vollständige Auskunft gibt es manuell auf Anfrage beim Verantwortlichen. |
| Berichtigung | Art. 16 | Eine Änderung der E-Mail-Adresse ist in PROJ-1 nicht vorgesehen. Ersatzweise kann man das Konto löschen und neu anlegen. Den Ort ändert der Nutzer selbst über die Ortssuche (PROJ-2), die Grenzwerte im Formular (PROJ-3). |
| Löschung | Art. 17 | Selbst in der App: „Konto löschen“ löscht Konto und Profil sofort aus dem laufenden System (PROJ-1 AC-22). Den Ort entfernt der Nutzer selbst mit „Ort entfernen“, mit dem Konto wird er ebenfalls gelöscht (PROJ-2). Grenzwerte und letzte Prüfung werden mit dem Konto gelöscht, die letzte Prüfung zusätzlich mit „Ort entfernen“ (PROJ-3). |
| Datenübertragbarkeit | Art. 20 | Manuell auf Anfrage |
| Widerspruch | Art. 21 | Betrifft nur den Missbrauchsschutz (berechtigtes Interesse). Manuell auf Anfrage. |

> Frist: **ein Kalendermonat** (Art. 12 Abs. 3 DSGVO), in komplexen Fällen um zwei Monate verlängerbar, wenn die Person innerhalb des ersten Monats informiert wird.

## Offene Punkte

- [ ] AVV mit Supabase im Dashboard abschließen
- [x] Anbieter der Bot-Prüfung festgelegt: Cloudflare Turnstile (`/architecture` PROJ-1, 2026-12-07)
- [ ] Cloudflare: DPA und DPF-Zertifizierung prüfen, bevor echte Nutzer dazukommen
- [x] Kein zusätzlicher Speicher für die Zähler: Sie liegen in der Supabase-Datenbank (Frankfurt), nur als Hash. Ein Cron-Job löscht sie alle 5 Minuten: Login-Zähler nach höchstens 20 Minuten, Registrierungs-Zähler nach höchstens 65 Minuten, auch ohne weitere Anfragen. Kein neuer Auftragsverarbeiter.
- [x] Speicherdauer ermittelt (Supabase-Doku, 2026-12-07): Im Free Plan gibt es keine abrufbaren Datenbank-Backups. API- und Auth-Protokolle werden 1 Tag aufbewahrt. Das Schreiben der Audit-Logs in die Datenbank wird abgeschaltet. Die Fristen stehen in den Datenschutzhinweisen (PROJ-1 AC-23).
- [ ] Ob Supabase intern weitere Kopien über diese Fristen hinaus hält, sagt die Doku nicht. Vor Betrieb mit echten Nutzern bei Supabase erfragen.
- [x] PROJ-3 bekommt bei `/write-spec` ein Akzeptanzkriterium (PROJ-2 und PROJ-3: in die Specs aufgenommen, 2026-12-09), das prüft, ob ihre gespeicherten Nutzerdaten (Ort, Grenzwerte, letzte Prüfung) mit dem Konto gelöscht werden (Vorgabe aus `/dsgvo PROJ-1`, 2026-12-07)
- [ ] Open-Meteo: Serverstandort (in den Bedingungen nicht genannt) und ggf. AVV klären, bevor echte Nutzer dazukommen (Rolle siehe Frage unten). Geklärt am 2026-12-09 aus https://open-meteo.com/en/terms: Sitz Schweiz, Protokolle bis 90 Tage, kostenloser Tarif nur nicht-kommerziell (unter 10.000 Abrufe pro Tag, 5.000 pro Stunde, 600 pro Minute), Daten unter CC BY 4.0 (https://open-meteo.com/en/licence)
- [ ] Verantwortlichen und Kontaktweg benennen, bevor echte Nutzer dazukommen

## Für einen Anwalt / Datenschutzbeauftragten

- **Open-Meteo als Auftragsverarbeiter?** Die App schickt einen Suchbegriff bzw. Koordinaten an Open-Meteo, ohne Kontodaten und ohne die IP-Adresse des Nutzers. Ist Open-Meteo damit Auftragsverarbeiter (Art. 28 DSGVO, AVV nötig) oder eigenständiger Empfänger von Daten, die für Open-Meteo keinen Personenbezug haben? Hintergrund: nur Testkonten, kostenloser nicht-kommerzieller Tarif, kein öffentliches Deployment.
- **Bot-Prüfung ohne Einwilligung?** Registrierung und Anmeldung werden durch Cloudflare Turnstile geschützt (US-Anbieter). Der Dienst liest Browser- und Geräteeigenschaften aus. Reicht dafür das berechtigte Interesse (Art. 6 Abs. 1 lit. f DSGVO), und gilt der Zugriff als „unbedingt erforderlich“ im Sinne von § 25 Abs. 2 Nr. 2 TDDDG? Oder braucht es vorher eine Einwilligung? Hintergrund: Es gibt nur Testkonten und kein öffentliches Deployment. Relevant wird die Frage, sobald die App öffentlich betrieben wird.

---

_`/dsgvo` erneut ausführen, sobald ein Feature ändert, welche personenbezogenen Daten das Produkt speichert, und einmal auf Projektebene, bevor echte Nutzer dazukommen._
