# LPGDel — Role-Based Web Dashboard Design

## 1. Purpose and implementation status

Web UX specification for Brand Manager, Distributor Manager (Depot), Plant Operator, EPRA Regulator, and Administrator. Each role has its own workspace and task flows; detailed journeys and boundaries are in `users.md`. Vendor and driver PWA specifications remain in `design.md`.

**Documentation only:** this file does not implement new screens, real authentication, persistence, payment verification, regulatory integrations, or live monitoring.

### Existing starting points

- Shared shell: `src/app/layouts/DashboardLayout.tsx`.
- Routes: `/dashboard/brand-manager`, `/dashboard/distributor-manager`, `/dashboard/plant-operator`, `/dashboard/epra-regulator`, `/dashboard/admin`.
- Existing screen sources: `src/app/pages/dashboard/BrandManager.tsx`, `DistributorManager.tsx`, `PlantOperator.tsx`, `EPRARegulator.tsx`, and `AdminPanel.tsx`.
- Existing dashboard content includes illustrative KPIs/charts, role navigation, tables, and placeholder surfaces. Treat these as prototype content until connected and validated.

The current shell lists all five roles and generic organization choices. In production, replace that with permission-scoped workspace navigation. A demo role switcher may remain only in a clearly labeled preview.

## 2. Shared design language

Use Inter, Deep Blue `#1B4578`, Flame Orange `#F7941D`, canvas `#F5F7FA`, white surfaces, body text `#1F2937`, and supporting text `#475569`.

- Blue primary buttons with white text; orange priority buttons with dark text.
- Status pills combine icon/text and accessible colors; never depend on red/green alone.
- Page titles 24–28px, section headings 18–20px, body/table text 14–16px, compact metadata at least 12px.
- 8px control/card radius; 16–24px card padding; restrained shadows and 24px section spacing.
- Lucide icons with explicit labels; no decorative photography or unnecessary animation.
- KES formatted consistently, such as **KES 48,000**; detailed financial views retain required precision.
- Render local dates in `Africa/Nairobi` (EAT), with unambiguous dates and visible “as of” timestamps.

## 3. Web application shell

### Global structure

1. **Left navigation:** LPGDel identity, active role/workspace, role-specific task destinations, support.
2. **Top bar:** breadcrumb/page context, scoped search, permitted organization/depot/plant selector, notifications, account menu.
3. **Page header:** title, scope/period, last refresh, one primary action.
4. **Filter row:** relevant date/location/status filters and clear-all control.
5. **Main workspace:** summary cards, priority work queue, tables/charts, optional detail panel.
6. **Feedback layer:** inline validation, persistent submission errors, non-blocking success notices.

Search returns only authorized results and identifies record type. Changing organization resets scoped results and queries. Notifications link to an authorized underlying record and distinguish read status from task resolution.

### Responsive behavior

| Viewport | Behavior |
| --- | --- |
| Below 800px | Single column, labeled menu button, modal navigation, stacked summaries, full-page detail |
| 800–1023px | Collapsible labeled rail, two-column summaries, table scroll within bounded regions |
| 1024–1279px | 240px sidebar, main workspace, optional detail view replacing part of content |
| 1280px+ | Sidebar and centered content up to 1600px; list/detail split where useful |

Drawers start closed and do not cover essential actions without clear close/back navigation. Avoid page-level horizontal clipping. Preserve key table columns or provide an equivalent labeled record-card view on narrow screens.

## 4. Brand Manager workspace

### Overview

- KPI row: net recognized revenue, active vendors, confirmed cylinders distributed, average fulfillment duration.
- Revenue trend with explicit period and comparison basis.
- Regional distribution chart and equivalent data table.
- Cylinder quantity by size/brand scope.
- Partner performance table and unresolved traceability exceptions.

### Views and actions

| View | Key content | Actions |
| --- | --- | --- |
| Distribution | Period, region, distributor, fulfilled quantities, returns | Filter, compare, open underlying movements |
| Partners | Partner, region, active vendors, service metrics, open issues | Open detail, request follow-up |
| Cylinder traceability | ID, brand, size, custodian, last movement, timestamp | Search, inspect history, flag discrepancy |
| Reports | Template, scope, generation status, creator | Preview, generate, authorized download |

Partner detail uses Performance / Orders / Movements / Issues tabs. Maps show confirmed event locations, not implied continuous cylinder tracking.

### Required exception states

Unknown cylinder, no authorized match, incomplete movement chain, stale data, report generation failure. Provide a request-for-review route rather than granting direct stock editing.

## 5. Distributor Manager (Depot) workspace

### Overview

- Depot selector and shift/date context.
- KPIs: pending orders, available vehicles, accepted dispatches, unresolved stock/payment variances.
- Priority queue: stock holds, unassigned accepted orders, delayed stops, unreconciled returns.
- Fleet list with driver, vehicle, assignment, capacity usage, last update, and exception.

### Views and actions

| View | Key content | Actions |
| --- | --- | --- |
| Orders | Order, vendor, requested/accepted quantities, terms, status, route | Review, accept/partial/decline, allocate |
| Dispatch & fleet | Driver, vehicle, manifest, stop sequence, acknowledgment | Plan load, assign, dispatch, handle exception |
| Depot inventory | Brand/size, full/empty/quarantine, reserved, available | Receive, inspect movements, propose adjustment |
| Vendors | Business, area, order history, permitted credit information | Open account, contact, review orders |
| Payments | Invoice, expected amount, verified payments, discrepancy | Match, investigate, request authorized resolution |
| Reports | Dispatch, stock, collection and closing summaries | Generate, review, export |

### Dispatch planner

Use a three-stage task: **Select orders → Allocate load/driver/vehicle → Review and publish**. Show capacity checks and shortages before confirmation. Do not claim route optimization without an actual service.

At wide widths, use orders on the left and load/stop preview on the right. At smaller widths, use sequential steps without losing selections.

## 6. Plant Operator workspace

### Overview

- Plant and shift context, accepted output, configured capacity, eligible queue, and held units.
- Refill queue prioritized by authorized operational criteria.
- Inspection/hold worklist and released batches awaiting dispatch.
- Production trend with capacity unit and measurement window.

### Views and actions

| View | Key content | Actions |
| --- | --- | --- |
| Intake | Expected/received counts, sender, manifest, discrepancy | Record receipt, route to inspection |
| Refill queue | Batch, eligible quantity, size, status, priority, wait time | Open batch, record operational progress |
| Inspections & holds | Cylinder/batch, findings, inspector, due status, hold | Record check, attach evidence, assign follow-up |
| Dispatch | Released batch, quantities, receiving depot, handover | Build manifest, confirm handover |
| Shift reports | Output, rejects, holds, variances, responsible users | Review, submit, export |

Batch detail displays **Intake → Eligibility → Operational record → Quality checks → Release → Dispatch**, with actor/time per transition. Restrict release and inspection actions to qualified authorized users.

Safety holds remain visible and block release. The web app does not control equipment or replace site safety procedures.

## 7. EPRA workspace

### Overview

- Approved jurisdiction and reporting-period filters.
- KPIs: entities in scope, inspections completed, open cases, overdue responses.
- Cases by age/stage; inspection coverage with completeness notes.
- Priority reviews and pending decision approvals.

### Views and actions

| View | Key content | Actions |
| --- | --- | --- |
| Regulated entities | Identity, type, jurisdiction, verified-source status, last review | Open profile, inspect submitted records |
| Inspections | Scope, assigned reviewer, schedule, findings state | Assign, record findings, submit review |
| Cases | Allegation, evidence completeness, stage, owner, deadline | Triage, request response, review determination |
| Reports | Approved template, scope, exclusions, provenance | Generate, review disclosure, export |
| Audit access | Authorized access/decision events | Search, inspect, permitted export |

Entity detail separates **Submitted information**, **Verified records**, **Inspection findings**, and **Cases**. A document upload is not official verification. Avoid ranking brands with unapproved “compliance scores.”

Case detail includes evidence chronology, source, access restrictions, response history, deadlines, and approval trail. Formal notices/enforcement actions appear only after authority and workflow approval are defined.

## 8. Administrator workspace

### Overview

- Pending organization/access approvals.
- Users by actual status, unresolved access review tasks, integration failures.
- Service status from defined monitored signals—not a decorative percentage.
- Recent privileged events and alerts.

### Views and actions

| View | Key content | Actions |
| --- | --- | --- |
| Organizations | Type, memberships, related depots/plants, status | Review application, configure authorized relationships |
| Users & access | Identity, role, scope, status, last activity | Invite, request role change, suspend/revoke |
| Approvals | Request, requester, scope, reviewer, age | Review evidence, approve/reject with reason |
| Audit logs | Actor, action, resource, scope, result, timestamp | Filter, inspect redacted changes, export |
| Integrations & health | Environment, service, observed signal, error, correlation ID | Inspect, escalate, safely retry permitted job |
| Settings | Approved configuration, change history | Propose/review changes |

Use explicit confirmation for suspension, revocation, and sensitive configuration. Require independent approval where policy applies. Secret values are never displayed or edited in ordinary dashboard forms.

## 9. Shared interaction contracts

### Tables and filters

- Search, sorting, pagination, page-size selection, and scoped filters operate on one coherent query.
- Persist non-sensitive filter state in URLs where appropriate; do not expose private search terms unnecessarily.
- Display result count, applied filters, and whether totals cover the entire result or just the page.
- Bulk selection states whether it includes this page or all matching records. Validate authorization and record state individually.
- Keep primary identifiers clickable, numeric values aligned, and status labels explicit.
- Export uses the same authorized filters and records generation time and scope.

### Detail pages and forms

- Use stable record URLs, breadcrumbs, summary, activity history, attachments, and related references.
- Validate inline and again on the server; preserve values after recoverable failures.
- Confirm consequential actions with affected entity, quantities/scope, and reason.
- Show pending state and prevent duplicate submission; server idempotency remains mandatory.
- Concurrent updates show a conflict and refreshed comparison, not silent overwriting.

### Common states

Every collection needs loading, empty, no matching results, denied access, stale data, and retryable error designs. Every mutation needs validation, sending, server-confirmed success, and failure recovery.

Offline web mode is read-only for explicitly approved cached information, clearly timestamped. Do not queue dispatch, financial, quality-release, access-control, or regulatory decisions offline. Do not broadly cache sensitive dashboard data.

## 10. Metrics and reporting definitions

All KPI values, table counts, charts, and reports derive from the same scoped records and selected period.

| Metric | Definition requirement |
| --- | --- |
| Net recognized revenue | Posted recognized charges less approved credits; not identical to M-Pesa collections |
| Active vendors | Distinct eligible vendors with qualifying transactions in the selected period |
| Cylinders distributed | Confirmed qualifying handovers, with explicit treatment of returns and transfers |
| Fulfillment duration | Defined start/end events for completed orders; disclose exclusions |
| On-time delivery rate | Eligible delivered stops meeting the promised window / eligible delivered stops |
| Available depot stock | Confirmed usable stock less active reservations; quarantine excluded |
| Capacity utilization | Accepted output / configured capacity in the same unit and period |
| Compliance/inspection coverage | Approved eligible population, review criteria, and completeness clearly stated |
| Service availability | Defined successful monitored intervals/requests over an explicit window |

Zero, unknown, and unavailable are different states. Comparisons disclose prior-period scope; avoid misleading percentage changes from a zero baseline. “Live” requires a real update mechanism and visible timestamp.

## 11. Accessibility and Kenyan context

- Meet WCAG 2.1 AA; body/table/label text at least 14px and normal-text contrast at least 4.5:1.
- Provide labeled inputs, keyboard navigation, visible focus, accessible table headers, and non-color status cues.
- Controls have at least 44px interaction targets; icon-only controls have accessible names.
- Charts have value summaries and equivalent data tables; maps have list alternatives.
- Tabs expose selected state and keyboard interaction. Modal dialogs manage focus, trap Tab, restore focus, and support safe Escape dismissal.
- Announce submission outcomes and important asynchronous updates without repeatedly interrupting assistive technology.
- Respect reduced motion and support 200% zoom.
- Use Kenyan towns/counties, landmarks, `+254` phone normalization, KES, and EAT consistently.
- English default; reviewed Kiswahili translations should preserve operational and regulatory meaning.

## 12. Production architecture boundaries

Required future services include authenticated sessions, tenant/role-scoped APIs, canonical orders and stock ledgers, reservations, dispatch, media storage, payment verification, approval workflows, immutable audit events, report jobs, and monitored integrations.

Enforce authorization server-side for every query, mutation, attachment, and export. Organization selection in the UI never grants access. Keep secrets server-side; apply data minimization, retention rules, and Kenyan data-protection review.

Use append-only audited transitions for consequential actions. Approvals capture requester, approver, reason, record version, and server time. Inspectors, financial approvers, regulators, and platform administrators retain separate powers.

## 13. Delivery and validation

1. Agree role scopes, approval policies, metric definitions, and regulatory authority with stakeholders.
2. Build the shared responsive shell and role-specific navigation.
3. Implement the five workspaces and detail/task flows using clearly labeled prototype data.
4. Connect production services; replace simulated metrics, maps, payments, and health indicators.
5. Test access isolation, concurrent operations, failure recovery, and end-to-end handoffs.

### Acceptance checklist

- [ ] All five roles have distinct navigation, landing content, details, and complete task flows.
- [ ] Existing customer screens and PWA routes remain unaffected.
- [ ] Users see only permitted organizations and records, including direct URLs and exports.
- [ ] Shared search and workspace switching cannot expose previous-scope data.
- [ ] Filters update KPIs, charts, tables, counts, and exports consistently.
- [ ] Draft, pending, accepted, disputed, and verified outcomes are visibly different.
- [ ] Dispatch and stock changes reconcile with driver/depot/plant handoffs.
- [ ] Plant safety holds and approval requirements cannot be bypassed through UI or API.
- [ ] Allegations are not presented as confirmed regulatory violations.
- [ ] Administrative access does not silently confer operational approval powers.
- [ ] Failed or duplicate submissions preserve work without creating duplicate records.
- [ ] Audit events and report provenance are complete and access-controlled.
- [ ] Layouts work below 800px, at 800px, 1024px, and 1280px without page clipping.
- [ ] Keyboard, screen reader, contrast, zoom, and reduced-motion checks pass.
- [ ] Real integrations are validated before any live/verified/official claims appear.
