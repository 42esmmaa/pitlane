# Roadmap

The local demo now follows the new-hire journey through hardware, onboarding, manual compliance, self-service, and incident resolution. It is available in German and English, runs as a live demo on GitHub Pages, and an automated accessibility scan checks it. The authenticated workspace supports ticket ownership, agent SLA monitoring, and public replies.

1. **Validate the workflow with users.** Watch a first-time operator use the five-minute demo and confirm the SLA and compliance terminology.
2. **Expand shared persistence.** Move inventory, assignment history, onboarding, and controls to PostgreSQL. Introduce a directory of assignable agents, for example from Microsoft Entra ID through Keycloak federation.
3. **Strengthen shared service operations.** Add inbound employee replies, notification delivery, calendar and pause rules, and SLA policy history.
4. **Expand knowledge operations.** Add editing, review and publication workflows, and shared helpfulness reporting.
5. **Prepare a production pilot.** Establish HTTPS, secret management, backups, audit retention, and an independent security review. Add a GDPR deletion concept with retention periods, a data subject access export, and a works council agreement under § 87 (1) no. 6 BetrVG before real employee data is processed. See [data protection and co-determination](security.md#datenschutz--mitbestimmung).
