# LPGINTELLIGENCE Web Portal — Users and Workflows

## Scope and status

Role-specific user journeys for Brand Manager, Distributor Manager (Depot), Plant Operator, EPRA Regulator, and Administrator. Read alongside `web.md` for screen design and `design.md` for vendor/distributor-driver PWA handoffs.

These are proposed workflows, not implemented capabilities or assertions about regulatory authority. Existing dashboard screens provide the starting point. Production authentication, authorization, payments, audit records, and shared operational data require separately implemented backend services.

“Distributor Manager” means the depot/dispatch manager using the web portal, not the driver using the Distributor PWA.

## 1. Shared entry and account flow

**Open portal → Sign in → Complete required verification → Select an authorized workspace → Role overview.**

- Production sign-in and session handling must be server-backed; use MFA for privileged roles.
- Users with one authorized workspace go directly to it. Others choose from their actual memberships.
- Organization, depot/plant scope, active role, and signed-in identity remain visible.
- Switching workspace clears prior search results and selections; unsaved work prompts save/discard/cancel.
- A denied deep link shows an access-denied page with a safe route back, never another organization's data.
- Session expiration preserves only permitted recoverable draft fields and requires reauthentication before submission.
- Shared steps end in an acknowledged result, an actionable error, or a clearly labeled draft—not a silent success.

## 2. Brand Manager

### Purpose and scope

Monitor the performance and traceability of the assigned LPG brand across authorized regions and partners. Example brand contexts include Rubis, TotalEnergies, and Shell; membership determines availability.

**Landing:** `/dashboard/brand-manager`

**Navigation:** Overview · Distribution · Partners · Cylinder traceability · Reports

### Flow A — Review brand performance

1. Open overview and confirm brand, reporting period, and region.
2. Review net recognized revenue, fulfilled cylinder quantity, active vendors, and delivery performance.
3. Select a KPI or chart segment to open its underlying filtered records.
4. Compare regions or distributors using the same period and definitions.
5. Open a partner detail to inspect trends, shortages, and delivery exceptions.
6. Export the permitted filtered report with scope, timezone, generated time, and metric definitions.

**Outcome:** a traceable performance review, not an unexplained dashboard total.

**Exceptions:** no activity shows an empty state; missing costs or settlement data must not be represented as zero profit or verified collections.

### Flow B — Investigate a cylinder discrepancy

1. Search an authorized cylinder ID, batch, or movement reference.
2. View the last confirmed custodian and chronological movement history.
3. Compare dispatch, receipt, return, and inspection records.
4. Flag a discrepancy with reason, affected IDs, and evidence.
5. Assign follow-up to an authorized operational owner.
6. Track response and resolution with a preserved decision history.

**Boundary:** flagging a discrepancy does not rewrite depot stock or an inspection result. A last scan is not continuous GPS location.

### Flow C — Review partner performance

**Partner list → Filter by region/status → Partner detail → Review service and compliance indicators → Request corrective action → Track acknowledgment and closure.**

Commercial restrictions or partner suspensions require explicit delegated permission and approved business policy; they are not assumed powers of every brand manager.

### Success indicators

Confirmed distribution volume, active transacting vendors, delivery completion time, unresolved discrepancies, and partner response time. Define denominators and periods before comparing brands or regions.

## 3. Distributor Manager — Depot

### Purpose and scope

Coordinate depot stock, vendor orders, fleet assignments, collections, and end-of-day reconciliation within assigned depots.

**Landing:** `/dashboard/distributor-manager`

**Navigation:** Overview · Orders · Dispatch & fleet · Depot inventory · Vendors · Payments · Reports

### Flow A — Accept and dispatch vendor orders

1. Open the pending order board; filter by depot, delivery area, date, and urgency.
2. Review vendor, quantities by brand/size, delivery instructions, and payment/credit terms.
3. Validate available stock and permitted credit; show shortages or holds explicitly.
4. Accept, propose partial fulfillment, or decline with a reason. Obtain vendor agreement when required.
5. Reserve available stock and create a load plan.
6. Select an eligible vehicle and driver; validate capacity, assignment conflicts, and required records.
7. Review stops, quantities, and dispatch manifest.
8. Confirm dispatch after required loading checks; publish the assignment to the driver's PWA.
9. Show driver acknowledgment separately from assignment creation.

**Outcome:** one traceable order-to-load-to-route chain.

**Exceptions:** stale reservations, concurrent assignments, insufficient capacity, and unavailable drivers block confirmation or require an explicit authorized override.

### Flow B — Manage route exceptions

**Route board → Open delayed/failed stop → Inspect latest update and timestamp → Contact driver/vendor → Choose permitted reschedule, reassignment, or partial-delivery resolution → Confirm → Notify affected parties.**

Reassignment must avoid duplicate fulfillment and reconcile any existing truck load. Offline drivers show “Last update…” rather than a fabricated live location. A proposed change is not effective until the server accepts it and acknowledgment requirements are met.

### Flow C — Receive stock and close the day

1. Open expected inbound plant shipment or truck return.
2. Compare dispatch manifest with physically received full, empty, and quarantined cylinders.
3. Record differences, supporting evidence, and receiving identity.
4. Submit receipt; route discrepancies for approval rather than changing the original manifest.
5. Reconcile opening stock + receipts + returns − outbound movements ± approved adjustments.
6. Reconcile expected collections against verified payments and authorized credit.
7. Submit a closing summary; retain unresolved variances with owners.

### Flow D — Resolve payment discrepancies

**Payments → Filter unreconciled invoices → Open invoice and transaction history → Verify server-sourced payment evidence → Match or flag discrepancy → Submit review → Record authorized resolution.**

Never infer “Paid” from a driver-entered M-Pesa reference. Refunds, credit changes, and write-offs require explicit financial permissions and approval policy.

### Success indicators

Fulfillment rate, accepted-to-dispatched time, on-time delivered stops, truck utilization under a defined capacity measure, stock variance, and unreconciled collections.

## 4. Plant Operator

### Purpose and scope

Coordinate authorized plant intake, refill queues, inspection records, quality holds, and release documentation. The portal records operational work; it is not a plant-control or emergency-shutdown system.

**Landing:** `/dashboard/plant-operator`

**Navigation:** Overview · Intake · Refill queue · Inspections & holds · Dispatch · Shift reports

### Flow A — Receive and queue cylinders

1. Open an expected arrival and confirm distributor and manifest.
2. Record received cylinder IDs/counts by brand and size.
3. Capture shortages, damaged units, and identification problems.
4. Submit intake and route units to required inspection.
5. Qualified personnel record inspection results according to approved procedures.
6. Only eligible, released units enter the refill queue.

**Exceptions:** unknown IDs, overdue checks, damage, or failed inspection place affected units on hold. A queue-priority change cannot bypass a hold.

### Flow B — Record refill completion and release

1. Select an eligible queue batch and confirm recorded quantity and authorized priority.
2. Start its operational record after site procedures permit work.
3. Record output, rejects, and exceptions using approved plant records or connected systems.
4. Complete required quality checks with responsible personnel.
5. Submit batch for release; require a distinct approver where policy requires separation of duties.
6. Generate a dispatch manifest for released quantities only.
7. Record handover to the distributor; downstream depot receipt remains a separate acknowledgment.

The UI must not prescribe fill pressure, test intervals, or safety limits. Site SOPs and applicable approved requirements govern these decisions.

### Flow C — Handle inspection failure

**Inspection queue → Cylinder record → Record findings/evidence → Failed or hold → Quarantine location → Assign qualified follow-up → Reinspection or approved disposition → Authorized release where permitted.**

Preserve original findings. Corrections append a reasoned record; never silently replace a failed inspection.

### Success indicators

Accepted output against configured capacity, queue waiting time, rejected/held units, outstanding inspections, and dispatch discrepancies. Capacity and output must use the same unit and period.

## 5. EPRA Regulator

### Purpose and scope

Review authorized regulatory information, investigate reported concerns, and track compliance cases. Access, jurisdiction, evidence requirements, and enforcement powers must be agreed with EPRA and legal stakeholders before production.

**Landing:** `/dashboard/epra-regulator`

**Navigation:** Overview · Regulated entities · Inspections · Cases · Reports · Audit access

### Flow A — Review a regulated entity

1. Set permitted jurisdiction, entity type, date range, and review criteria.
2. Search a brand, plant, depot, or vendor by authorized identifiers.
3. Open entity profile, license records and verification timestamps, submitted reports, and prior cases.
4. Review source evidence, provenance, and completeness.
5. Create an inspection/review task or request clarification through an approved process.

Do not call uploaded documents “Verified licenses” without authoritative verification. Do not publish an invented compliance score; show documented criteria and denominators.

### Flow B — Investigate and resolve a case

1. Open a report; identify source, location, affected entity, and alleged issue.
2. Triage jurisdiction, urgency, evidence sufficiency, and duplicate cases.
3. Assign an authorized reviewer.
4. Record findings and request additional evidence where needed.
5. Submit a proposed determination for required review/approval.
6. Record notices or corrective actions only within approved authority and process.
7. Track response deadlines and evidence of remediation.
8. Close with an authorized outcome and reasons, or reopen with a recorded basis.

**Case states:** Reported → Triage → Under review → Awaiting response → Decision review → Resolved/Closed, with permitted dismissal and reopening paths.

An allegation, automated flag, confirmed finding, and formal enforcement action are distinct records/states. UI severity does not establish legal liability.

### Flow C — Produce a regulatory report

**Choose approved template → Select authorized scope and period → Review completeness and exclusions → Generate snapshot → Review disclosure restrictions → Export with report ID and provenance.**

Production exports must be access-controlled, logged, and protected against disclosure of unnecessary personal or commercial information.

### Success indicators

Open cases by stage, case age, overdue responses, inspection coverage, and documented resolution outcomes. Any rate must disclose eligible population and missing data.

## 6. Administrator

### Purpose and scope

Maintain platform access, organization configuration, integration health, and auditable support operations. Platform administration is not automatic authority to approve payments, plant releases, or regulatory findings.

**Landing:** `/dashboard/admin`

**Navigation:** Overview · Organizations · Users & access · Approvals · Audit logs · Integrations & health · Settings

### Flow A — Onboard an organization and users

1. Review a pending organization application and required evidence.
2. Request changes, reject with reason, or approve under assigned authority.
3. Configure organization type and permitted depot/plant/brand relationships.
4. Invite a designated organization administrator or authorized members.
5. Assign least-privilege roles, scope, and expiry where applicable.
6. Require invitation acceptance and identity verification before activation.
7. Record approvals and notify the applicant without exposing confidential review notes.

### Flow B — Change or revoke access

**Search user → Review memberships and current access → Propose role/scope change → Evaluate conflicts → Obtain required independent approval → Confirm → Invalidate affected sessions as necessary → Audit outcome.**

Suspension prevents new access; record its reason and duration. Block removal of the last authorized administrator without an approved recovery path. Do not allow self-approval of privilege escalation.

### Flow C — Investigate a platform incident

1. Open an alert with actual service, environment, timestamp, and observed symptom.
2. Review correlated logs using request/job IDs and redacted metadata.
3. Identify impacted organizations and integrations.
4. Perform only permitted remediation; retry a failed job only when its idempotency behavior is known.
5. Escalate credential or infrastructure work through secure operational channels.
6. Record resolution and communicate impact through approved status messaging.

No frontend display or editing of secrets. “System health” requires real monitored signals and a defined measurement window.

### Flow D — Audit an administrative action

**Audit log → Filter actor/resource/time/result → Open immutable event → Inspect permitted before/after changes and reason → Export authorized evidence.**

Administrative users cannot edit audit history. Any exceptional support access requires explicit authorization, visible scope, expiry, and audit logging.

### Success indicators

Approval turnaround, access-review completion, unresolved security alerts, failed integration jobs, and measured service availability. User counts and session counts use authoritative records.

## 7. Permission boundaries

All permissions are deny-by-default and enforced server-side on list, detail, mutation, export, and attachment access.

| Role | Default operational scope | May propose/perform with delegated permission | Not implicit |
| --- | --- | --- | --- |
| Brand Manager | Assigned brand/regions | Analysis, partner follow-up, discrepancy cases | Other brands' private records; depot stock edits |
| Depot Manager | Assigned depots/teams | Order acceptance, reservation, dispatch, reconciliation | Plant quality release; regulatory decisions |
| Plant Operator | Assigned plants/shifts | Intake, queue records, inspection entry where qualified | Safety bypasses; self-approved restricted release |
| EPRA | Legally approved regulatory scope | Review, cases, approved reporting/actions | Platform administration; unrestricted personal data |
| Admin | Explicit platform-admin scope | Memberships, configuration, incident support | Business or regulatory authority by default |

Dual roles require explicit memberships and a visible active workspace. Approval thresholds, separation-of-duty rules, and regulatory permissions are configurable only after stakeholder agreement.

## 8. Cross-role handoffs

| Sender → Receiver | Handoff | Completion rule |
| --- | --- | --- |
| Vendor → Depot | Stock order/pickup request | Depot accepts or returns a reasoned response |
| Depot → Driver PWA | Route and truck manifest | Published assignment plus driver acknowledgment |
| Driver → Depot | Delivery evidence, exchanges, exceptions | Server accepts and reconciliation resolves variances |
| Depot → Plant | Refill request and incoming manifest | Plant records actual intake separately |
| Plant → Depot | Released batch and dispatch manifest | Depot confirms actual receipt |
| Brand → Operations | Discrepancy/corrective-action request | Assigned owner responds; authorized reviewer closes |
| Authorized reporter → EPRA | Report and evidence | Regulatory triage; no automatic violation verdict |
| Admin → Organization | Approved membership/configuration | Server applies change and records audit event |

Every handoff needs a stable reference, sender/receiver scope, status, timestamps, quantities where relevant, reason for rejection, and a visible exception path.
