# Business processes

## New hire to operational readiness

1. An IT agent assigns an available device to a single employee. A device in maintenance must first be saved as available. Retirement is terminal.
2. The onboarding checklist derives the laptop link from the current inventory assignment. A required laptop gates the preparation task and completion. Losing the last suitable laptop reopens preparation and records the change in recent activity.
3. An operator manually confirms individual compliance controls. Each confirmation stores the confirming operator and timestamp. Compliance readiness is reported separately from checklist completion. These are demo attestations and do not read device telemetry.
4. The employee can see their device and onboarding in the local demo. The Shared Workspace covers ticketing, public replies, the Knowledge Base, and agent SLA monitoring.

## Self-service to incident resolution

1. The employee searches the Knowledge Base. Ticket intake suggests relevant articles from the subject and category. Articles use fictional guidance only.
2. The employee opens an Incident for a disruption or a Service Request for a standard need. The agent triages it, sets priority, and assigns an operator. The local demo can link a device for context.
3. Posting the first public IT reply while the ticket is active establishes the response timestamp. An internal note or status update does not stop that clock.
4. Resolving a ticket requires a work note. An initial transition to Resolved or Closed records the resolution time. Closing an already resolved ticket preserves that time. Reopening clears the current resolution timestamp, retains previous events, and reuses the original SLA start.
5. The Overview dashboard reflects active cases, active SLA breaches, and compliance across currently resolved or closed tickets.

## Fictional SLA policy

| Priority | Response | Resolution |
|---|---:|---:|
| Critical | 30 min | 4 h |
| High | 2 h | 8 h |
| Medium | 8 h | 24 h |
| Low | 24 h | 72 h |

Both deadlines use elapsed calendar time from ticket creation. Nights, weekends, and Waiting for User do not pause either target. Changing priority recomputes both targets from creation using the current policy. An unfinished target is At Risk in its final 25% and Breached after its deadline. Exactly meeting the deadline counts as met. Closure without an eligible response counts as a missed response. SLA Compliance (resolved) is the percentage of resolved or closed tickets whose response and resolution both met their targets. Open tickets are monitored through their individual SLA states and counted as Active SLA Breaches once a deadline has passed.
