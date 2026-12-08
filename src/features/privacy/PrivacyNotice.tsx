// Privacy notice (AC-23, Art. 13 GDPR). Source of truth: docs/privacy.md and
// features/PROJ-1-user-accounts-login/design.md → "Datenschutzhinweise". When a service or a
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
        </ul>
        <p>Es gibt keine Analyse, kein Tracking und keine Werbung.</p>
      </Section>

      <Section title="Wie lange wir Daten speichern">
        <ul className="list-disc space-y-1 pl-5">
          <li>Konto und Profil bis du dein Konto löschst, dann sofort.</li>
          <li>
            Die Zähler des Missbrauchsschutzes werden automatisch gelöscht: beim Login nach höchstens 20 Minuten,
            bei der Registrierung nach höchstens 65 Minuten.
          </li>
          <li>Server- und Anmeldeprotokolle bei Supabase: 1 Tag.</li>
          <li>Im kostenlosen Tarif von Supabase gibt es keine abrufbaren Datenbank-Backups.</li>
        </ul>
      </Section>

      <Section title="So löschst du dein Konto">
        <p>
          Melde dich an, öffne in der Kopfzeile das Konto-Menü mit deiner E-Mail-Adresse, wähle „Konto löschen“
          und bestätige. Konto und Profil werden sofort gelöscht.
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
