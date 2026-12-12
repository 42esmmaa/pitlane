# Interviewvorbereitung

## Kurzvorstellung

PITLANE bündelt interne IT-Anfragen, Gerätezuweisungen und Onboarding. Der praktische Nutzen zeigt sich beim Übergang zwischen Teams und Aufgaben. Eine IT-Mitarbeiterin kann am Ticket erkennen, welches Gerät betroffen ist und was bereits versucht wurde. Die anfragende Person sieht Status und öffentliche Rückmeldungen. Beim Onboarding erkennt das Team, ob ein Pflichtgerät tatsächlich zugewiesen wurde.

PITLANE ist ein eigenständiges Portfolio-Projekt mit fiktiven Daten. Es demonstriert einen Corporate-IT-Prozess und stellt keinen Bezug zu internen Systemen oder Richtlinien von Porsche her.

## Technische Erklärung

- **React und Vite** stellen die Oberfläche bereit. Im lokalen Demo-Modus bleiben Daten in einem validierten LocalStorage-Snapshot. Im gemeinsamen Modus greifen mehrere Sitzungen auf die gleiche Ticket-API zu.
- **Hono** hält Routing, Validierung und Rollenprüfungen in einer kleinen TypeScript-API zusammen. **Drizzle** definiert das PostgreSQL-Schema, erzeugt überprüfbare Migrationen und bildet typsichere Abfragen ab.
- **Keycloak** authentifiziert die Person. Nach der Anmeldung erhält der Browser über den Authorization Code Flow mit PKCE ein Access Token. Ein **JWT** enthält signierte Aussagen wie Subject, Zielgruppe, Ablauf und Rolle. Die API verifiziert diese Aussagen und prüft zusätzlich, wem das konkrete Ticket gehört.
- **RBAC** steht für rollenbasierte Zugriffskontrolle. Die Mitarbeiterrolle darf eigene Tickets lesen und erstellen. Die IT-Rolle darf zuweisen und bearbeiten. Eigentumsprüfung und Filterung interner Notizen erfolgen auf dem Server.
- **ITSM** steht für IT Service Management. Es umfasst Abläufe zur Erbringung und Verbesserung von IT-Services. **ITAM** steht für IT Asset Management und verfolgt Geräte, Zuständigkeiten und Lebenszyklus. Ein **SLA** beschreibt vereinbarte Serviceziele, hier die Zeit bis zur ersten Reaktion und zur Lösung.
- **GitHub Actions** prüft Änderungen auf Ubuntu. Installation, Typprüfung, Lint, Tests, Builds und ein Browsertest laufen in einer reproduzierbaren Umgebung. Die Pipeline veröffentlicht bei einem Fehler Diagnoseartefakte und hat Leserechte.

## Entscheidungen, die ich erklären kann

| Frage | Gesprächsantwort |
|---|---|
| Warum sind die Module verbunden? | Die Hardwarezuweisung entscheidet, ob ein Pflichtschritt im Onboarding zählt. Die Ticketverknüpfung übernimmt denselben Gerätekontext in der Störungsbearbeitung. Die Wissensdatenbank bietet vor dem Ticket eine Selbsthilfeoption. |
| Warum zwei Betriebsmodi? | Der lokale Modus braucht weder Datenbank noch Login und lässt den gesamten fiktiven Ablauf zeigen. Der Shared Workspace demonstriert echte Identitäten, persistierte Tickets und konkurrierende Schreibzugriffe. |
| Wie verhindere ich, dass Maya ein fremdes Ticket liest? | Die SQL-Abfrage enthält den Subject-Wert aus dem verifizierten JWT. Der Request liefert die Ticket-ID. Ein abweichender Owner bekommt einen 404. |
| Wie funktioniert der Schutz vor verlorenen Änderungen? | Jede Ticketversion wird über `If-Match` mitgesendet. Das SQL-Update enthält die gelesene Version in seiner Bedingung. Bei einem Konflikt liefert die API 412. |
| Wann ist die erste Reaktion erfolgt? | Beim ersten öffentlichen IT-Reply während der aktiven Bearbeitung. Eine interne Notiz und eine reine Zuweisung stoppen die Frist nicht. |
| Was passiert, wenn der Laptop zurückgegeben wird? | Ohne weiteres geeignetes Gerät wird der Vorbereitungsschritt wieder geöffnet. Fortschritt und Dashboard werden aus den aktuellen Daten berechnet. |
| Was bedeutet die Compliance-Anzeige? | Eine Person bestätigt eine fiktive Kontrolle manuell. PITLANE protokolliert Name und Zeit. Für reale technische Nachweise wäre eine Geräteverwaltung oder ein anderes Nachweissystem erforderlich. |
| Warum nicht einfach ServiceNow? | Für ein Unternehmen mit einem etablierten ITSM-Werkzeug wie ServiceNow wäre PITLANE kein Ersatz. Das sage ich offen. PITLANE ist ein Prototyp und Lernprojekt. Ich wollte die Domäne einmal vollständig selbst bauen: Incident und Request, SLA-Fristen, Gerätezuweisung, Onboarding und Rollenrechte. So verstehe ich, was ein solches Werkzeug konfiguriert und wo Prozesse brechen. Im Team würde ich das vorhandene System nutzen und eher daran anbinden, etwa über dessen REST-API für Tickets, statt etwas parallel aufzubauen. Was ich hier gelernt habe, hilft mir, Anforderungen, Konfigurationen und Integrationen besser zu beurteilen. |
| Was würde ich für den Produktiveinsatz priorisieren? | Gemeinsames ITAM und Onboarding, Anbindung an Entra ID über Keycloak, Löschkonzept und Betriebsvereinbarung, revisionsgeeignetes Audit, echte Servicezeiten, Mandantengrenzen und ein abgesichertes Deployment. |

KI-gestützte Entwicklungswerkzeuge wurden bei Implementierung, Dokumentation und Prüfung eingesetzt. Im Gespräch sollte ich jede Designentscheidung mit Beispielen aus dem Code und den automatisierten Tests erklären können.
