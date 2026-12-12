import type { Ticket } from './model'
import type { Locale } from './i18n/locale'

type ArticleText = { title: string; keywords: string; steps: readonly string[] }
type Article = { id: string; category: Ticket['category']; related: readonly string[]; text: Record<Locale, ArticleText> }

export const articles = [
  { id: 'vpn', category: 'Network', related: ['mfa', 'password'], text: {
    en: { title: 'Troubleshooting VPN connection issues', keywords: 'vpn remote tunnel connection denied', steps: [
      'Confirm that the device can reach a public website before starting the VPN client.',
      'Check that you selected the company profile and can sign in to the employee portal.',
      'Retry once and record the time, the error message, and the device ID. If access is still denied, open a Network incident.',
    ] },
    de: { title: 'VPN-Verbindungsprobleme beheben', keywords: 'vpn fernzugriff tunnel verbindung verweigert zugriff', steps: [
      'Prüfe vor dem Start des VPN-Clients, ob das Gerät eine öffentliche Website erreicht.',
      'Prüfe, ob das Unternehmensprofil ausgewählt ist und du dich im Mitarbeiterportal anmelden kannst.',
      'Versuche es einmal erneut und notiere Uhrzeit, Fehlermeldung und Geräte-ID. Wird der Zugriff weiter verweigert, eröffne eine Störung in der Kategorie Netzwerk.',
    ] },
  } },
  { id: 'password', category: 'Access Management', related: ['mfa', 'first-day'], text: {
    en: { title: 'Resetting your password', keywords: 'password locked credentials account login', steps: [
      'Open the password reset option from the employee portal.',
      'Verify your identity with an enrolled factor and choose a unique password.',
      'Sign in again on your work device. Contact the Service Desk if you cannot complete verification.',
    ] },
    de: { title: 'Passwort zurücksetzen', keywords: 'passwort kennwort gesperrt zugangsdaten konto anmeldung', steps: [
      'Öffne im Mitarbeiterportal die Funktion zum Zurücksetzen des Passworts.',
      'Bestätige deine Identität mit einem registrierten Faktor und wähle ein eindeutiges Passwort.',
      'Melde dich auf deinem Arbeitsgerät erneut an. Wende dich an den Service Desk, wenn die Bestätigung nicht klappt.',
    ] },
  } },
  { id: 'mfa', category: 'Security', related: ['password', 'vpn'], text: {
    en: { title: 'Setting up multi-factor authentication', keywords: 'mfa authenticator factor passkey phone', steps: [
      'Open Security settings from the employee portal on a trusted device.',
      'Add an approved factor and complete the verification prompt.',
      'Store recovery options according to your onboarding instructions and verify your next sign-in.',
    ] },
    de: { title: 'Multi-Faktor-Authentifizierung einrichten', keywords: 'mfa authenticator faktor passkey telefon handy', steps: [
      'Öffne die Sicherheitseinstellungen im Mitarbeiterportal auf einem vertrauenswürdigen Gerät.',
      'Füge einen zugelassenen Faktor hinzu und schließe die Bestätigung ab.',
      'Hinterlege Wiederherstellungsoptionen gemäß deiner Onboarding-Anleitung und prüfe die nächste Anmeldung.',
    ] },
  } },
  { id: 'printer', category: 'Network', related: ['vpn', 'first-day'], text: {
    en: { title: 'Resolving printer connectivity issues', keywords: 'print printer queue office offline paper', steps: [
      'Check that the printer is powered on and your device is on the office network.',
      'Match the printer name to the label on the device and remove any stale print job.',
      'Print a test page. Report the printer ID and error if it stays offline.',
    ] },
    de: { title: 'Verbindungsprobleme mit Druckern beheben', keywords: 'drucken drucker warteschlange büro offline papier', steps: [
      'Prüfe, ob der Drucker eingeschaltet ist und dein Gerät mit dem Büronetz verbunden ist.',
      'Gleiche den Druckernamen mit dem Etikett am Gerät ab und entferne hängende Druckaufträge.',
      'Drucke eine Testseite. Melde Drucker-ID und Fehlermeldung, wenn er offline bleibt.',
    ] },
  } },
  { id: 'licenses', category: 'Software', related: ['first-day', 'password'], text: {
    en: { title: 'Requesting software licenses', keywords: 'application software license licence install access', steps: [
      'Check whether the requested application is already present in the approved software catalog.',
      'Submit a Service Request with the software name, business reason, and required date.',
      'Wait for confirmation before installing or purchasing the application.',
    ] },
    de: { title: 'Softwarelizenzen anfordern', keywords: 'anwendung software lizenz installation zugriff', steps: [
      'Prüfe, ob die gewünschte Anwendung bereits im freigegebenen Softwarekatalog enthalten ist.',
      'Stelle eine Serviceanfrage mit Softwarename, geschäftlicher Begründung und benötigtem Datum.',
      'Warte auf die Bestätigung, bevor du die Anwendung installierst oder kaufst.',
    ] },
  } },
  { id: 'first-day', category: 'General Support', related: ['mfa', 'licenses', 'vpn'], text: {
    en: { title: 'Preparing for your first day', keywords: 'onboarding first day laptop hardware checklist', steps: [
      'Check your onboarding checklist and confirm which laptop is assigned to you.',
      'Set up your account and multi-factor authentication with the Service Desk.',
      'Verify email and VPN access, and complete the security briefing.',
    ] },
    de: { title: 'Vorbereitung auf den ersten Arbeitstag', keywords: 'onboarding erster arbeitstag laptop hardware checkliste', steps: [
      'Prüfe deine Onboarding-Checkliste und bestätige, welcher Laptop dir zugewiesen ist.',
      'Richte dein Konto und die Multi-Faktor-Authentifizierung mit dem Service Desk ein.',
      'Prüfe E-Mail- und VPN-Zugang und schließe die Sicherheitsunterweisung ab.',
    ] },
  } },
] as const satisfies readonly Article[]

export type KnowledgeArticle = typeof articles[number]

const searchText = (article: Article) => Object.values(article.text).map(text => text.title + ' ' + text.keywords).join(' ').toLowerCase()

/** Matches subjects in either language, so a German or English description finds the same guide. */
export function articleSuggestions(title: string, category: Ticket['category']) {
  const tokens = title.toLowerCase().split(/[^\p{L}\p{N}]+/u).filter(token => token.length >= 3)
  if (!tokens.length && category === 'General Support') return []
  return articles.map(article => ({
    article,
    score: tokens.filter(token => searchText(article).includes(token)).length * 2
      + Number(article.category === category),
  })).filter(item => item.score > 0).sort((a, b) => b.score - a.score).slice(0, 2).map(item => item.article)
}
