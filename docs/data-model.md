# Data model

| Record | Main fields | Relationships |
|---|---|---|
| Ticket | ID, type, category, priority, status, timestamps, requester, assignee, history | Local demo optionally links one asset. Shared tickets belong to the authenticated Keycloak subject. |
| Ticket event | ID, timestamp, kind, label, detail | Stored with its ticket. Public replies and internal work notes are distinct event kinds. |
| Asset | ID, serial, name, device type, status, location, current employee, history | Local only. One current employee per device. A device can appear on multiple tickets. |
| Onboarding | ID, employee, role, team, start date, optional laptop requirement, checklist, control confirmations | Local only. Laptop assignment is resolved from current inventory by the fictional employee identity. |
| Control confirmation | Control label, confirming operator, timestamp | Stored with onboarding. Reopening is recorded as activity. |
| Knowledge article | Stable ID, title, category, terms, steps, related article IDs | The catalog ships with both clients. Feedback is browser-local. |

## Storage notes

The local workspace stores a validated snapshot under `pitlane.demo.v1`. Existing snapshots can omit newer SLA and asset metadata. A malformed snapshot falls back to fresh demo data and shows an alert. Reset restores the fictional operational records. Knowledge Base feedback has its own browser key.

Shared PostgreSQL uses the `tickets` table with an identity primary key, indexed owner subject, optimistic concurrency version, and a JSONB ticket aggregate. A conditional update stores ticket changes and events together. The checked-in migration creates the schema. Optional fields added to the JSONB aggregate do not require a new column migration. Historical ticket timestamps stay as recorded, and existing records without a first response do not gain a fabricated timestamp.
