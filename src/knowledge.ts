import type { Ticket } from './model'

export const articles = [
  { id: 'vpn', title: 'Troubleshooting VPN connection issues', category: 'Network', keywords: 'vpn remote tunnel connection denied', steps: [
    'Confirm that the device can reach a public website before starting the VPN client.',
    'Check that you selected the company profile and can sign in to the employee portal.',
    'Retry once and record the time, the error message, and the device ID. If access is still denied, open a Network incident.',
  ], related: ['mfa', 'password'] },
  { id: 'password', title: 'Resetting your password', category: 'Access Management', keywords: 'password locked credentials account login', steps: [
    'Open the password reset option from the employee portal.',
    'Verify your identity with an enrolled factor and choose a unique password.',
    'Sign in again on your work device. Contact the Service Desk if you cannot complete verification.',
  ], related: ['mfa', 'first-day'] },
  { id: 'mfa', title: 'Setting up multi-factor authentication', category: 'Security', keywords: 'mfa authenticator factor passkey phone', steps: [
    'Open Security settings from the employee portal on a trusted device.',
    'Add an approved factor and complete the verification prompt.',
    'Store recovery options according to your onboarding instructions and verify your next sign-in.',
  ], related: ['password', 'vpn'] },
  { id: 'printer', title: 'Resolving printer connectivity issues', category: 'Network', keywords: 'print printer queue office offline paper', steps: [
    'Check that the printer is powered on and your device is on the office network.',
    'Match the printer name to the label on the device and remove any stale print job.',
    'Print a test page. Report the printer ID and error if it stays offline.',
  ], related: ['vpn', 'first-day'] },
  { id: 'licenses', title: 'Requesting software licenses', category: 'Software', keywords: 'application software license licence install access', steps: [
    'Check whether the requested application is already present in the approved software catalog.',
    'Submit a Service Request with the software name, business reason, and required date.',
    'Wait for confirmation before installing or purchasing the application.',
  ], related: ['first-day', 'password'] },
  { id: 'first-day', title: 'Preparing for your first day', category: 'General Support', keywords: 'onboarding first day laptop hardware checklist', steps: [
    'Check your onboarding checklist and confirm which laptop is assigned to you.',
    'Set up your account and multi-factor authentication with the Service Desk.',
    'Verify email and VPN access, and complete the security briefing.',
  ], related: ['mfa', 'licenses', 'vpn'] },
] as const

export function articleSuggestions(title: string, category: Ticket['category']) {
  const tokens = title.toLowerCase().split(/[^a-z0-9]+/).filter(token => token.length >= 3)
  if (!tokens.length && category === 'General Support') return []
  return articles.map(article => ({
    article,
    score: tokens.filter(token => (article.title + ' ' + article.keywords).toLowerCase().includes(token)).length * 2
      + Number(article.category === category),
  })).filter(item => item.score > 0).sort((a, b) => b.score - a.score).slice(0, 2).map(item => item.article)
}
