# Datenmodell

> Die app-weite Übersicht, **welche Daten das Produkt speichert und wie sie zusammenhängen**. Sie ist der gemeinsame Bauplan, an den sich die Tabellen aller Features halten.
>
> - Erstellt von `/init` (2026-12-06): Entitäten und Beziehungen.
> - Wird von `/architecture` verfeinert, sobald ein Feature entworfen wird.
> - **Ebene:** Hier stehen nur Entitäten, Beziehungen und Eigentümerschaft. Spaltentypen, Indizes und genaue Fremdschlüssel legt das `design.md` des jeweiligen Features fest.

## Entitäten

| Entität | Was sie darstellt | Gehört / sichtbar für | Eingeführt von |
|---|---|---|---|
| profiles | Profil eines Kontos, entsteht automatisch bei der Registrierung. Enthält nur die Konto-Verknüpfung und den Registrierungszeitpunkt. | nur der Nutzer selbst, nur lesend (RLS) | PROJ-1 |
| auth_throttle_events, auth_throttle_locks | Zähler des Anmeldeschutzes: Fehlversuche und Sperren pro gehashter E-Mail-Adresse bzw. Quelle, per Cron-Job nach höchstens 20 Minuten (Login) bzw. 65 Minuten (Registrierung) gelöscht. Kein Nutzerbezug per Fremdschlüssel. | niemand außer dem Server (RLS ohne Policies, nur Service-Role) | PROJ-1 |
| saved_locations | Der gespeicherte Ort des Nutzers: Name, Region (optional), Land und Koordinaten des gewählten Treffers aus der Ortssuche. Kein Suchbegriff, keine Vorhersage. Bleibt, bis der Nutzer ihn entfernt, ersetzt oder sein Konto löscht. | nur der Nutzer selbst, lesen und schreiben (RLS) | PROJ-2 |
| weather_thresholds | Persönliche Grenzwerte für Temperatur (min/max), Niederschlag (Wahrscheinlichkeit/Menge) und Wind, jeweils mit einer Grenze für „beachtenswert“ (Gelb) und „kritisch“ (Rot). Die genauen Regeln legt `/write-spec` PROJ-3 fest. | nur der Nutzer selbst (RLS) | PROJ-3 |
| weather_checks | Die zuletzt gespeicherte Wetterprüfung: Zeitpunkt, Quelle, die bewerteten Vorhersagewerte, Ampelfarbe und Gründe | nur der Nutzer selbst (RLS) | PROJ-3 |
| *Vorhersage* (nicht gespeichert) | Antwort von Open-Meteo (drei Tage, je fünf Werte), nur flüchtig für Anzeige und Bewertung. Wird nur vom Server abgerufen (ADR-003) und dient nie als Ersatz bei einem Ausfall. | — | PROJ-2 |

## Beziehungen

- Ein Profil gehört genau zu einem Supabase-Auth-Nutzer.
- Ein Profil hat **höchstens einen** gespeicherten Ort (MVP-Rahmen). Mit einem neuen Ort wird der alte ersetzt. Der Ort hängt am Profil und wird mit ihm gelöscht (PROJ-2).
- Ein Profil hat **höchstens einen** Satz Grenzwerte.
- Ein Profil hat **höchstens eine** letzte Wetterprüfung. Eine neue Prüfung ersetzt die alte. Die Prüfung hält Ortsname und Werte als Momentaufnahme fest, damit sie nachvollziehbar bleibt, auch wenn Ort oder Grenzwerte sich später ändern.
- Jede nutzerbezogene Tabelle ist an den Eigentümer gebunden und per RLS auf ihn beschränkt.
- **Löschweitergabe (Muster aus PROJ-1):** `profiles` hängt am Auth-Konto und wird mit ihm gelöscht. PROJ-2 und PROJ-3 hängen ihre Tabellen genauso an das Konto bzw. Profil, damit „Konto löschen“ alle Nutzerdaten in einem Schritt entfernt (Spec PROJ-1 AC-22, Vorgabe aus `/dsgvo`).

## Diagramm

```
auth.users
  └─ profiles (1:1)
        ├─ saved_locations     (0..1)
        ├─ weather_thresholds  (0..1)
        └─ weather_checks      (0..1, Momentaufnahme von Ort, Werten, Grenzwerten, Ergebnis)

auth_throttle_events / auth_throttle_locks  (ohne Fremdschlüssel, nur Hashes, max. 65 Minuten)
```

---

_Dies ist ein lebendes Dokument. Wenn `/architecture` ein Feature entwirft, das eine Entität einführt oder ändert, aktualisiert es zuerst diese Übersicht._
