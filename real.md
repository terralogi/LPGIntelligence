#  LPGINTELLIGENCE — Demo Data and Live System Implementation Prompt

## Purpose

Use this file as an implementation prompt for adding a complete demo-data experience while keeping it technically, visually, and operationally separate from the live  LPGINTELLIGENCE system.

This prompt applies across:

- Customer mobile app
- Vendor PWA
- Distributor-driver PWA
- Brand Manager web workspace
- Distributor Manager / Depot web workspace
- Plant Operator web workspace
- EPRA regulatory workspace
- Administrator workspace
- Public landing-page previews

Related product specifications:

- `design.md` — Vendor and distributor PWA design
- `users.md` — Web-role workflows and permissions
- `web.md` — Role-based web dashboard design
- `landin.md` — Public landing-page design

---

## Copyable implementation prompt

> Implement a clearly separated ** LPGINTELLIGENCE Demo Experience** and ** LPGINTELLIGENCE Live System** in the existing React application.
>
> First inspect the repository, current routes, data structures, shared components, and project instructions. Preserve all existing user work, including manually edited customer screens. Reuse existing visual patterns and make the smallest coherent architectural change.
>
> The demo and live systems must never share writable data, credentials, queues, browser storage, service-worker caches, analytics identities, payment actions, or API endpoints. Demo mode must use deterministic fictional data. Live mode must use authenticated backend data only and must never silently fall back to demo records.

## 1. Required operating modes

Implement two explicit modes:

### Demo mode

- Intended for product previews, demonstrations, training, and usability testing.
- Uses deterministic local fixtures or a dedicated isolated demo backend.
- Displays a persistent **Demo mode** indicator.
- Uses fictional people, organizations, phone numbers, transaction references, cylinder IDs, and operational records.
- Supports safe simulated interactions without contacting real users or payment providers.
- Can be reset to its original state.
- Must not imply that actions affect real LPG operations.

### Live mode

- Intended for authenticated production operations.
- Reads and writes only through the approved live backend.
- Uses server-enforced tenant, organization, role, and record-level authorization.
- Uses real integrations only when configured and verified.
- Does not import, merge, or fall back to demo fixtures.
- Must fail safely when the live backend is unavailable.

Never implement a hidden third state where the interface appears live but is populated with demo fixtures.

## 2. Mode selection and routing

Choose one of the following architectures based on the repository and deployment setup:

### Preferred: separate deployments or hostnames

- Demo: a dedicated preview/demo deployment.
- Live: the production deployment.
- Each deployment has its own environment configuration, backend, storage namespace, analytics configuration, and service-worker caches.

### Acceptable fallback: route-separated modes

- Demo routes use a clear prefix, such as `/demo/customer/home` or `/demo/dashboard/brand-manager`.
- Live routes remain under their production paths.
- A central mode resolver determines the mode before loading data.
- Live and demo data providers are separate modules.
- Route guards prevent demo sessions from entering live mutation flows.

Do not use an ordinary query parameter such as `?demo=true` as the only security boundary.

The public landing page may link to demo previews. Production sign-in must lead to the live system, not to an unrestricted role selector.

## 3. Visible mode identification

Demo mode must be impossible to mistake for the live system.

Required indicators:

- Persistent top banner: **Demo mode — Actions use sample data only**
- A visible **Reset demo** action
- “Demo” badge beside the active organization or workspace
- Demo labels on receipts, reports, exports, and printable views
- Page titles or browser metadata that include “Demo”

Recommended banner treatment:

- Pale amber background
- Dark amber text
- Clear icon and text
- High contrast
- Not dismissible for the entire session

Do not rely only on color, a small watermark, or an initial modal.

Live mode must not show demo indicators. It should show the authenticated organization, role, environment-appropriate support details, and real data timestamps.

## 4. Data architecture

Create a typed data-access boundary so UI components do not import fixture arrays directly.

Suggested shape:

```ts
export type AppMode = "demo" | "live";

export interface  LPGINTELLIGENCEDataProvider {
  customers: CustomerRepository;
  vendors: VendorRepository;
  orders: OrderRepository;
  inventory: InventoryRepository;
  routes: RouteRepository;
  deliveries: DeliveryRepository;
  payments: PaymentRepository;
  cylinders: CylinderRepository;
  inspections: InspectionRepository;
  compliance: ComplianceRepository;
  users: UserRepository;
  reports: ReportRepository;
}
```

Provide separate implementations:

```text
DemoDataProvider  -> deterministic fixtures and in-memory/local demo mutations
LiveDataProvider  -> authenticated API calls only
```

The UI receives the active provider through one application-level boundary. Avoid scattered `if (isDemo)` checks throughout screen components.

Requirements:

- Shared domain types between demo and live providers.
- Separate transport/persistence implementations.
- Runtime response validation at the live API boundary.
- Explicit loading, empty, stale, unauthorized, and error states.
- No fixture imports from live-provider modules.
- No production API credentials in client code.
- No demo mutation sent to a live endpoint.

## 5. Demo fixture requirements

Create a coherent Kenyan LPG dataset that supports all documented workflows.

### Fixture rules

- Use deterministic IDs and dates.
- Use a fixed demo clock or a clearly controlled date helper so statuses and charts remain internally consistent.
- Keep totals, counts, charts, inventory movements, and reports derived from the same records.
- Use KES formatting and `Africa/Nairobi` display time.
- Include Rubis, TotalEnergies, and Shell only as representative product labels unless brand usage has been approved.
- Mark all organizations and records as fictional demo content.
- Do not copy real customer, employee, vendor, license, or transaction data.
- Use reserved fictional phone values such as clearly masked numbers; do not use reachable personal numbers.
- Do not create realistic-looking official EPRA license numbers, M-Pesa confirmations, or government case references without an obvious `DEMO` prefix.

### Suggested fictional organizations

- **Demo brand:** Jirani Gas Demo
- **Demo depot:** Nairobi Central Demo Depot
- **Demo plant:** Athi River Training Plant
- **Demo vendor:** Mwangaza Gas Shop
- **Demo customer:** Amina Demo
- **Demo driver:** Daniel Demo
- **Demo vehicle:** DEMO-KAA-001

Names should be respectful and unmistakably fictional in context.

### Required demo scenarios

Include at least:

1. Customer browses nearby vendors and creates an LPG order.
2. Vendor prepares a stock order with full and empty cylinder quantities.
3. Depot manager reviews and accepts an order.
4. Depot manager assigns a driver, vehicle, load, and route.
5. Driver completes one stop and records one delivery exception.
6. Depot reconciles truck returns and a stock variance.
7. Plant receives a batch, places one cylinder on hold, and releases an eligible batch.
8. Brand manager reviews regional and distributor performance.
9. EPRA user reviews a fictional reported case without treating it as a confirmed violation.
10. Administrator reviews a fictional access request and audit event.
11. One simulated payment succeeds.
12. One payment remains **Awaiting verification**.
13. One record demonstrates offline or pending synchronization.
14. One empty state and one recoverable error state are available for testing.

### Referential integrity

All demo records must reconcile:

- Order item totals equal the order subtotal.
- Fees and taxes, if present, produce the displayed grand total.
- Stock movements produce the displayed inventory balance.
- A dispatched load references the accepted order quantities.
- A delivered quantity cannot exceed the loaded eligible quantity without a visible exception.
- Driver route stops reference valid vendors and orders.
- Payment allocations do not exceed the verified transaction amount.
- Reports and charts derive from the same underlying orders and movements.
- Plant dispatch and depot receipt remain separate events.
- Regulatory allegations remain distinct from findings and formal actions.

## 6. Demo interactions

Demo actions may update an isolated session state so the product feels complete.

Supported examples:

- Create and edit a draft customer or vendor order.
- Accept or partially accept an order.
- Assign a demo driver and vehicle.
- Advance a demo delivery through documented states.
- Record a simulated exception.
- Simulate successful, timed-out, and pending payment states.
- Record fictional plant intake and inspection results.
- Approve or reject a fictional access request.
- Reset all demo state.

Every simulated action must:

- Use explicit language such as **Simulate payment** rather than **Pay now** when no provider is connected.
- Show a demo confirmation such as “Demo order updated.”
- Remain inside the demo data store.
- Avoid opening `tel:`, SMS, email, or external navigation links with real contact data.
- Avoid sending notifications or analytics events to production systems.

Demo payment simulations must never open an M-Pesa prompt, collect a PIN, use a real phone number, or call a payment API.

## 7. Demo reset and persistence

Provide a **Reset demo** workflow:

1. User selects Reset demo.
2. Confirmation explains that only local/demo changes will be removed.
3. Demo state returns to its canonical fixture state.
4. The current role returns to its demo landing screen.
5. A confirmation announces that sample data was restored.

Demo persistence may use memory or a dedicated browser-storage namespace.

If browser storage is used:

- Prefix keys with a versioned demo namespace, for example ` lpgintelligence:demo:v1:`.
- Never reuse live storage keys.
- Never store secrets.
- Handle schema upgrades by resetting or migrating only the demo namespace.
- Provide deterministic reset behavior.

## 8. Live-system requirements

The live system requires a connected backend and must not be represented by client-only state.

### Authentication and authorization

- Authenticate users through the approved server-backed mechanism.
- Enforce permissions on the server for every list, detail, mutation, attachment, and export.
- Scope records by tenant, organization, facility, role, and assignment.
- Treat UI role checks as presentation only, not security.
- Require stronger verification for privileged administrative or regulatory roles.
- Record significant access and privilege changes in immutable audit events.

### Canonical live records

The backend is authoritative for:

- Users, organizations, roles, and memberships
- Customers and vendors
- Orders and order status
- Inventory and cylinder movements
- Depot reservations and truck loads
- Routes, stops, and delivery confirmation
- Plant intake, inspection, holds, release, and dispatch
- Payment requests and verification
- Regulatory cases and evidence
- Reports, approvals, and audit events

Do not calculate a new authoritative stock balance solely in the browser. Derive displayed values from accepted server records and label provisional local work separately.

### Mutations

All consequential live mutations require:

- Server authorization
- Input validation
- Idempotency protection
- Record-version or conflict handling
- Legal state-transition validation
- Server timestamps
- Auditable actor and scope
- Clear success or failure acknowledgment

Never show a live success state before server acknowledgment.

## 9. Live integrations

### M-Pesa

- Payment requests and verification occur through a secure backend integration.
- Never expose provider secrets in frontend code.
- Never request an M-Pesa PIN inside  LPGINTELLIGENCE.
- Treat callbacks/webhooks as untrusted until verified.
- Use idempotent transaction processing.
- Keep **requested**, **pending**, **verified paid**, **failed**, **cancelled**, and **timed out** distinct.
- A manually entered reference remains unverified until matched by an authoritative source.
- Do not automatically issue a second charge after an ambiguous timeout.

### Maps and location

- Use a configured provider only when a live integration exists.
- Label timestamps and location accuracy.
- Do not describe a last known point as continuous live tracking.
- External navigation should display the destination before opening.
- Preserve a text/list alternative to every map workflow.

### Messaging and notifications

- Use approved server-side providers.
- Store communication consent and preferences.
- Avoid sensitive customer or payment information in lock-screen content.
- Delivery is not guaranteed; important tasks remain visible in-app.

### Reports and exports

- Generate sensitive exports on the server.
- Recheck permissions at generation and download time.
- Include scope, generation time, timezone, filters, and data provenance.
- Apply retention and secure-expiry policies.

## 10. Environment configuration

Use explicit environment configuration for non-secret public settings and server-side configuration for secrets.

Suggested public configuration:

```text
APP_MODE=demo|live
APP_ENVIRONMENT=development|staging|production
APP_API_BASE_URL=<approved endpoint>
APP_RELEASE=<version>
```

Requirements:

- Reject invalid or missing production configuration at startup or deployment.
- Never default production to demo mode.
- Never default a failed live API request to fixtures.
- Do not hard-code production endpoints.
- Do not expose secrets through `VITE_*` variables or client bundles.
- Demo and live builds use distinct backend projects/databases where a demo backend exists.
- Staging uses test/sandbox integrations and non-production credentials.

The app should expose a safe diagnostic view containing mode, release, and non-sensitive environment name, but no tokens, secrets, internal headers, or private infrastructure details.

## 11. Storage, caching, and PWA isolation

Keep demo and live browser resources separate:

```text
 lpgintelligence-demo-v1-*
 lpgintelligence-live-v1-*
```

Requirements:

- Separate service-worker caches and IndexedDB databases.
- Role-specific PWA scopes remain consistent with `design.md`.
- Signing out of live mode removes account-scoped cached data according to policy.
- Resetting demo mode never clears live data.
- Switching accounts never exposes records from a previous account.
- A demo service worker must not control live routes.
- A live service worker must not cache demo API responses.
- Never broadly cache authenticated API responses, payments, reports, or regulatory evidence.

If clean isolation cannot be guaranteed within one origin, use separate origins or deployments.

## 12. UI states and language

Every screen must support:

- Loading
- Empty
- Populated
- Validation error
- Permission denied
- Session expired
- Network failure
- Conflict/stale record
- Successful server acknowledgment
- Demo-simulated success, visibly distinguished from live success

Example demo language:

- “Demo mode — Actions use sample data only.”
- “Simulate M-Pesa success.”
- “Demo delivery completed.”
- “Reset sample data.”
- “This report contains fictional demonstration records.”

Example live language:

- “Order submitted and confirmed.”
- “Payment request sent. Verification pending.”
- “Delivery saved on this device. Awaiting server confirmation.”
- “Your session expired. Sign in again to submit this change.”

Do not use “live,” “verified,” “paid,” “official,” or “approved” unless the relevant authoritative system has confirmed that state.

## 13. Landing-page behavior

The landing page should distinguish:

- **Explore demo** — opens sample product experiences.
- **Sign in to  LPGINTELLIGENCE** — opens authenticated live entry.
- **Talk to our team** — sends a real enquiry only when a secure form backend exists.

Each demo link must arrive in a visibly labeled demo workspace. Do not route a visitor from a public preview directly into an unprotected live workspace.

Public copy should describe currently shipped capabilities. Proposed or preview-only capabilities must use labels such as:

- Product preview
- Demo workflow
- Planned integration
- Available to participating operators

## 14. Testing requirements

### Automated tests

Add tests for:

- Demo provider never calls live endpoints.
- Live provider never imports or returns fixtures.
- Demo and live storage keys are distinct.
- Demo reset restores canonical fixtures.
- Derived totals and inventory balances reconcile.
- Authorization failures do not expose restricted records.
- Duplicate live submissions are safely handled.
- Session expiry preserves permitted recoverable work.
- Payment states do not become verified without authoritative confirmation.
- Route, inventory, plant, and reporting relationships remain consistent.

### Manual tests

- Open every demo role and confirm the persistent demo indicator.
- Perform demo mutations and reset the experience.
- Attempt to navigate from demo into live routes.
- Simulate an unavailable live API and verify there is no fixture fallback.
- Switch live users and organizations; confirm no prior-scope data remains.
- Inspect browser storage, workers, caches, and network requests for isolation.
- Verify demo exports and print views contain a visible demo watermark.
- Test at 320px, 800px, 1024px, and 1280px.
- Test keyboard, screen reader, 200% zoom, and reduced motion.

## 15. Migration of existing prototype data

The current project contains hard-coded representative data in UI screens. Migrate it carefully:

1. Inventory all hard-coded arrays, KPIs, profile names, balances, routes, payments, charts, and statuses.
2. Move coherent fictional records into the demo provider.
3. Replace direct fixture use in screens with typed repository queries.
4. Derive summaries and charts from canonical demo records.
5. Add loading, empty, and error states.
6. Connect the live provider only after backend contracts exist.
7. Until then, disable live entry with an honest message such as “Live system is not connected in this build.”

Do not delete or overwrite manually edited screen designs while extracting their data.

## 16. Delivery sequence

1. Document domain types and provider interfaces.
2. Build deterministic demo fixtures and validation.
3. Add the demo provider and mode banner.
4. Migrate one end-to-end workflow first: vendor order → depot acceptance → driver delivery → depot reconciliation.
5. Migrate remaining customer, plant, brand, EPRA, and admin views.
6. Add demo reset, error simulations, and accessible states.
7. Add the authenticated live-provider boundary.
8. Connect approved backend endpoints and integrations.
9. Verify isolation, authorization, reconciliation, and recovery.
10. Release demo and live environments separately.

## 17. Acceptance criteria

- [ ] Demo and live modes have explicit, testable boundaries.
- [ ] Demo mode is persistently and accessibly labeled.
- [ ] Demo records are fictional, coherent, deterministic, and resettable.
- [ ] Demo actions never contact production APIs, users, analytics, or payment providers.
- [ ] Live screens never import fixtures or silently fall back to sample data.
- [ ] Live mutations require authenticated server acknowledgment.
- [ ] Role and organization authorization is enforced server-side.
- [ ] Demo/live storage, service workers, caches, and endpoints are isolated.
- [ ] Order totals, stock balances, routes, deliveries, payments, and reports reconcile.
- [ ] Payment simulations cannot be mistaken for verified M-Pesa transactions.
- [ ] EPRA demo cases cannot be mistaken for official regulatory records.
- [ ] Plant demo workflows do not imply control of safety-critical equipment.
- [ ] Landing-page preview links enter demo mode; sign-in enters live mode.
- [ ] Unavailable live services produce honest error states, not demo content.
- [ ] Existing customer, vendor, distributor, and dashboard designs remain intact.
- [ ] Responsive and accessibility tests pass for both modes.

## 18. Expected implementation report

At completion, report:

1. Files and architecture added or changed.
2. Demo scenarios and fixture organizations included.
3. How demo/live routing and data providers are separated.
4. Storage, cache, and service-worker isolation.
5. Which live APIs and integrations are connected.
6. Which live capabilities remain disabled or mocked.
7. Tests run and their results.
8. Any security, data-governance, payment, or regulatory blockers.

Do not claim that the live system is production-ready merely because demo workflows are complete.
