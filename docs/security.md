# Security

## Shared workspace

The browser signs in to Keycloak through authorization code flow with PKCE. The API validates access tokens independently using Keycloak’s JWKS, RS256, configured issuer and audience, required expiration and subject, and an allowed realm role. Browser tokens are managed in memory by the Keycloak adapter. Passing a display name as a requester does not establish ownership. Ticket ownership comes from the signed subject.

| Operation | Employee | Agent or admin |
|---|---|---|
| Create a request | Yes, for own subject | Yes, for own subject |
| List and read tickets | Own tickets only | All tickets |
| Change status, assignment, or priority | No | Yes, with current version |
| Read public responses | On own tickets | Yes |
| Read or add internal IT notes | No | Yes |

The API scopes employee reads in SQL and returns 404 when another employee’s ticket is requested. It filters response events through an allowlist, omits private notes, and rejects employee PATCH requests server-side. The database update checks the ticket version to avoid overwriting a concurrent edit. Signed-token tests cover ownership using accounts with the same display name, private notes, wrong audience, expiration, and invalid roles.

## Development boundaries

Keycloak’s imported realm and Compose bindings are for loopback development. Set independent credentials in the ignored `.env` and set demo account passwords locally. Before deployment, configure HTTPS, secrets outside Git, durable identity storage, operational audit retention, backups, and access reviews. This portfolio environment exposes no production security guarantee. Local demo role switching is a simulation with no isolation from a person who controls the browser. The compliance view records manual attestations.

## Datenschutz & Mitbestimmung

PITLANE verarbeitet in der Demo nur fiktive Personen und Geräte. In einem echten Einsatz enthielten Tickets, Ticketverlauf, Gerätezuweisungen und Onboarding-Checklisten personenbezogene Daten von Beschäftigten. Dazu gehören Namen, Keycloak-Subject, Ticketinhalte, Zeitstempel, zugewiesene Geräte und die Aktionen der IT-Agents. Dieser Abschnitt beschreibt, was vor einem Pilotbetrieb zu klären wäre. Er ist keine Rechtsberatung und ersetzt nicht die Abstimmung mit Datenschutzbeauftragten und Betriebsrat.

### DSGVO

- **Zweckbindung (Art. 5 Abs. 1 lit. b DSGVO).** Ticket- und Gerätedaten dienen der Störungsbehebung, der Bereitstellung von Arbeitsmitteln und dem Gerätelebenszyklus. Eine Nutzung für Verhaltens- oder Leistungsbewertungen gehört nicht zu diesem Zweck. Rechtsgrundlage, Zweck und Empfänger würden im Verzeichnis von Verarbeitungstätigkeiten (Art. 30 DSGVO) festgehalten.
- **Löschfristen (Art. 5 Abs. 1 lit. e, Art. 17 DSGVO).** PITLANE löscht heute nichts automatisch. Der lokale Demo-Modus speichert nur im Browser und lässt sich über *Demo-Daten zurücksetzen* leeren. Für den Shared Workspace bräuchte es ein Löschkonzept, zum Beispiel: Tickets nach einer festgelegten Frist ab Abschluss löschen oder anonymisieren, interne Notizen früher entfernen, Gerätezuweisungen nach Rückgabe auf den Bestand reduzieren. Die konkreten Fristen legt das Unternehmen fest.
- **Auskunft (Art. 15 DSGVO).** Tickets einer Person lassen sich über das indizierte Owner-Subject in PostgreSQL finden, Geräte über die zugewiesene Person. Für eine vollständige Auskunft fehlt noch ein Export. Auch interne Notizen und Verlaufseinträge können Daten der betroffenen Person enthalten und sind bei einer Auskunft zu prüfen.
- **Datenminimierung.** Die Formulare fragen nur ab, was für die Bearbeitung nötig ist. Freitextfelder bleiben trotzdem ein Risiko, weil dort Gesundheits- oder andere sensible Angaben landen können. Ein Hinweis an der Eingabe und eine Löschregel für Notizen würden helfen.

### Betriebsrat (§ 87 Abs. 1 Nr. 6 BetrVG)

Ein Ticketsystem speichert, wer welches Ticket wann bearbeitet, beantwortet und gelöst hat. Nach der Rechtsprechung des BAG reicht es für die Mitbestimmung, dass eine technische Einrichtung **objektiv geeignet** ist, Verhalten oder Leistung von Beschäftigten zu überwachen. Eine Überwachungsabsicht ist nicht erforderlich. Das betrifft IT-Agents wie anfragende Beschäftigte. Vor einer Einführung wäre deshalb der Betriebsrat zu beteiligen, typischerweise über eine Betriebsvereinbarung oder eine bestehende IT-Rahmenvereinbarung. Sie würde Zweck, Auswertungen, Zugriffsrechte, Löschfristen und den Ausschluss von Leistungskontrolle regeln.

### Bewusst keine Leistungsauswertung einzelner Agents

Das Dashboard zeigt nur Team- und Queue-Kennzahlen: offene Tickets, SLA-Verletzungen, SLA-Erfüllung und durchschnittliche Lösungszeit über alle Tickets. Es gibt keine Rangliste, keine Lösungszeit pro Person und keinen Bericht pro Agent. *Meine Queue* ist eine Arbeitsliste, keine Auswertung. Dennoch liegen Bearbeitung und Zeitstempel im Ticketverlauf vor und wären technisch auswertbar. Deshalb gehören Rollen- und Auswertungsgrenzen in die Betriebsvereinbarung und nicht nur in die Oberfläche.
