// Privacy notice (AC-23, Art. 13 GDPR). Source of truth: docs/privacy.md and
// features/PROJ-1-user-accounts-login/design.md, features/PROJ-2-location-weather/design.md and
// features/PROJ-3-weather-rating/design.md → "Datenschutzhinweise" / "Datenschutzhinweis (AC-16)". When a service or a
// retention period changes there, this text changes with it.
import type { ReactNode } from 'react'

function Section({ title, children }: { title: string; children: ReactNode }) {
  return (
    <section className="space-y-2">
      <h2 className="text-lg font-semibold">{title}</h2>
      <div className="space-y-2 text-muted-foreground">{children}</div>
    </section>
  )
}

export function PrivacyNotice() {
  return (
    <article className="space-y-6">
      <h1 className="text-2xl font-semibold tracking-tight">Datenschutzhinweise</h1>

      <Section title="Verantwortlicher">
        <p>
          PlanWetter ist ein studentisches Praxisprojekt. Der Verantwortliche und ein Kontaktweg werden benannt,
          bevor die App mit echten Nutzern betrieben wird.
        </p>
      </Section>

      <Section title="Welche Daten wir speichern und wozu">
        <ul className="list-disc space-y-1 pl-5">
          <li>
            <strong className="font-medium text-foreground">Für dein Konto:</strong> deine E-Mail-Adresse und dein
            Passwort (verschlüsselt gespeichert) sowie die Zeitpunkte von Registrierung und Anmeldung. Ohne Konto
            gibt es keinen geschützten Bereich (Art. 6 Abs. 1 lit. b DSGVO).
          </li>
          <li>
            <strong className="font-medium text-foreground">Zum Schutz vor Missbrauch:</strong> kurzzeitig ein nicht
            umkehrbar verschlüsselter Fingerabdruck von E-Mail-Adresse und Quelle, damit wiederholte Fehlversuche
            gezählt werden können, und die Daten der Bot-Prüfung (Art. 6 Abs. 1 lit. f DSGVO, berechtigtes Interesse
            am Schutz der Konten).
          </li>
          <li>
            <strong className="font-medium text-foreground">Für die Anmeldung:</strong> ein technisch notwendiges
            Sitzungs-Cookie, das dich angemeldet hält.
          </li>
          <li>
            <strong className="font-medium text-foreground">Für deinen Ort:</strong> Name, Region, Land und
            Koordinaten des Orts, den du ausgewählt hast, damit wir dir dafür die Vorhersage zeigen können (Art. 6
            Abs. 1 lit. b DSGVO). Dein Suchbegriff und die Vorhersage werden nicht gespeichert.
          </li>
          <li>
            <strong className="font-medium text-foreground">Persönliche Wetterbewertung:</strong> Wir speichern zu
            deinem Konto deine zehn Grenzwerte und deine letzte Wetterprüfung (Zeitpunkt, Ortsname, Region und Land,
            die bewerteten Vorhersagewerte, die verwendeten Grenzwerte und das Ergebnis, keine Koordinaten). Zweck
            ist die persönliche Bewertung der Vorhersage. Jede neue Prüfung ersetzt die vorige. Die Prüfung wird
            gelöscht, wenn du deinen Ort entfernst, Grenzwerte und Prüfung werden gelöscht, wenn du dein Konto
            löschst. Rechtsgrundlage: Art. 6 Abs. 1 lit. b DSGVO.
          </li>
        </ul>
      </Section>

      <Section title="Eingesetzte Dienste">
        <ul className="list-disc space-y-1 pl-5">
          <li>
            <strong className="font-medium text-foreground">Supabase</strong> für Datenbank und Anmeldung. Die Server
            stehen in Frankfurt, das Unternehmen sitzt in den USA.
          </li>
          <li>
            <strong className="font-medium text-foreground">Cloudflare Turnstile</strong> für die Bot-Prüfung bei
            Registrierung und Anmeldung. Das Unternehmen sitzt in den USA. Turnstile verarbeitet deine IP-Adresse
            sowie Eigenschaften von Browser und Gerät.
          </li>
          <li>
            <strong className="font-medium text-foreground">Open-Meteo (OpenMeteo GmbH, Schweiz)</strong> für
            Ortssuche und Wettervorhersage. Die Anfragen schickt unser Server, nicht dein Browser. Open-Meteo erhält
            dabei die IP-Adresse unseres Servers und deinen Suchbegriff bzw. die Koordinaten deines Orts. Es erhält
            weder deine E-Mail-Adresse noch deine Nutzer-ID noch deine IP-Adresse. Laut Open-Meteo können diese
            Anfragedaten, etwa die Koordinaten, bis zu 90 Tage in dessen Webserver-Protokollen stehen. Danach werden
            sie gelöscht. Auf diese Protokolle haben wir keinen Zugriff. Die Wetterdaten stehen unter der Lizenz CC
            BY 4.0.
          </li>
        </ul>
        <p>Es gibt keine Analyse, kein Tracking und keine Werbung.</p>
      </Section>

      <Section title="Wie lange wir Daten speichern">
        <ul className="list-disc space-y-1 pl-5">
          <li>Konto und Profil bis du dein Konto löschst, dann sofort.</li>
          <li>
            Dein Ort, bis du ihn entfernst, durch einen anderen ersetzt oder dein Konto löschst, dann sofort. Bei
            Open-Meteo: Anfragedaten in Webserver-Protokollen bis zu 90 Tage (Frist des Anbieters).
          </li>
          <li>
            Deine Grenzwerte, bis du neue speicherst oder dein Konto löschst. Deine letzte Wetterprüfung, bis die
            nächste sie ersetzt, du deinen Ort entfernst oder dein Konto löschst.
          </li>
          <li>
            Die Zähler des Missbrauchsschutzes werden automatisch gelöscht: beim Login nach höchstens 20 Minuten,
            bei der Registrierung nach höchstens 65 Minuten.
          </li>
          <li>Server- und Anmeldeprotokolle bei Supabase: 1 Tag.</li>
          <li>Im kostenlosen Tarif von Supabase gibt es keine abrufbaren Datenbank-Backups.</li>
        </ul>
      </Section>

      <Section title="So entfernst du deinen Ort">
        <p>
          Wähle in der Übersicht „Ort entfernen“ und bestätige. Beim Löschen des Kontos wird der Ort ebenfalls
          gelöscht.
        </p>
      </Section>

      <Section title="So löschst du dein Konto">
        <p>
          Melde dich an, öffne in der Kopfzeile das Konto-Menü mit deiner E-Mail-Adresse, wähle „Konto löschen“
          und bestätige. Konto, Profil und gespeicherter Ort werden sofort gelöscht, ebenso deine Grenzwerte und deine letzte Wetterprüfung.
        </p>
      </Section>

      <Section title="Deine Rechte">
        <p>
          Du hast das Recht auf Auskunft, Berichtigung, Löschung, Datenübertragbarkeit und Widerspruch (Art. 15
          bis 21 DSGVO). Außerdem kannst du dich bei einer Datenschutzaufsichtsbehörde beschweren.
        </p>
      </Section>
    </article>
  )
}
