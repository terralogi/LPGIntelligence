# LPGINTELLIGENCE Vendor & Distributor PWAs

## 1. Purpose and delivery status

Design specification for two installable, mobile-first Progressive Web Apps:

- **LPGINTELLIGENCE Vendor:** gas-shop owners ordering stock, receiving deliveries, tracking cylinders, and managing payments.
- **LPGINTELLIGENCE Distributor:** delivery drivers working through assigned routes, recording cylinder exchanges, and reconciling deliveries.

Retain the clean, practical LPGINTELLIGENCE identity: Uber Freight-inspired operational clarity with M-Pesa-familiar payment language and Kenyan business context.

**This document is a proposed PWA design and implementation handoff, not a completed PWA conversion.** It does not add manifests, service workers, authentication, payment integrations, or server synchronization. Existing customer screens, including manually edited files, remain unchanged.

### Existing foundation

The repository uses React, Vite, Tailwind, React Router, Inter, and Lucide icons. Existing screens live in `src/app/pages/vendor/` and `src/app/pages/distributor/`; navigation is defined in `src/app/routes.tsx` and `src/app/components/lpgintelligence/MobileNav.tsx`.

The reviewed vendor home uses representative stock and order data. The reviewed distributor route screen has a map placeholder and a simulated delivery checklist. These must not be presented as live tracking, optimized routing, verified payments, or completed proof of delivery.

## 2. Product principles

1. **Work first:** place the next useful action above secondary information.
2. **Readable outdoors:** strong contrast, large controls, short labels, no decorative gradients.
3. **Connectivity is visible:** distinguish saved on device, sending, confirmed, and failed.
4. **No false success:** a local draft is not an accepted order; an entered M-Pesa reference is not a verified payment.
5. **Simple by default:** four labeled navigation destinations per role, progressive disclosure for detail.
6. **One ecosystem, two workspaces:** share components and tokens without mixing driver and vendor tasks.
7. **Safety before speed:** drivers interact only when parked; never require screen interaction while driving.

## 3. Shared visual system

| Token | Specification |
| --- | --- |
| Primary | Deep Blue `#1B4578`; navigation, main actions, headings |
| Accent | Flame Orange `#F7941D`; priority actions and attention indicators |
| Canvas | `#F5F7FA` |
| Surface | White `#FFFFFF` |
| Primary text | `#1F2937` |
| Secondary text | `#475569` |
| Borders | `#CBD5E1`; reinforce important input boundaries |
| Success | Dark green text `#166534` on `#DCFCE7` |
| Warning | Dark amber text `#92400E` on `#FEF3C7` |
| Error | Dark red text `#991B1B` on `#FEE2E2` |
| Type | Inter; system sans-serif fallback, locally cached font where licensed |
| Scale | Page title 24/32px; section title 18/26px; body 16/24px; supporting copy 14/20px; badges 12/16px |
| Spacing | 4px base; 16px mobile gutters; 24px section gaps |
| Shape | 8px controls and cards; 12px prominent panels; minimal shadows |
| Icons | Lucide, normally 20–24px, always accompanied by labels for unfamiliar actions |

Use white text on Deep Blue and dark `#1F2937` text on Flame Orange. Do not reuse white-on-orange labels from the current theme for small text. Brand colors identify LPG brands but never communicate stock or payment status alone.

### Shared layout

- Header: role-specific title, business or vehicle context, labeled notifications control.
- Persistent connection strip when offline or unsynced: “Offline · 2 changes saved on this device.”
- Main content: summary → urgent work → primary action → recent activity.
- Sticky action region only for the current task; never cover fields, errors, or navigation.
- Bottom navigation includes icons, labels, active indicator, and safe-area padding.
- Profile contains install help, connection/sync details, language preference, support, and sign out.

### Responsive behavior

| Width | Layout |
| --- | --- |
| Below 800px | Single column; four-item bottom navigation; full-page task flows |
| 800–1023px | Two-column summaries; content capped for comfortable reading; retain bottom navigation |
| 1024–1279px | Left navigation rail; primary list plus detail panel; remove bottom navigation |
| 1280px+ | Centered workspace up to 1440px; restrained density; route list and map side by side |

Support 320px screens and 200% zoom without page-level horizontal scrolling. Wrap wide tables in their own scroll containers. At all sizes, keep actions reachable by keyboard and prevent sticky bars from obscuring content.

## 4. Vendor PWA

### Information architecture

Bottom navigation: **Home · Orders · Inventory · Profile**.

| Existing route / screen | PWA design |
| --- | --- |
| `/vendor/onboarding` | Short introduction, business context, sign-in entry; offer installation after useful engagement, not as a gate |
| `/vendor/home` | Business name, last refresh, clearly labeled balance, low-stock summary, incoming delivery, quick actions |
| `/vendor/new-order` | Brand → cylinder size and quantity → full/refill or exchange details → delivery details → review |
| `/vendor/orders` | Search and Active / Completed / Drafts filters; status, total, date, and next action |
| `/vendor/orders/:id` | Order timeline, item breakdown, delivery information, payment status, issue reporting |
| `/vendor/scanner` | Explain camera use, request permission on action, scan cylinder ID; always offer manual entry |
| `/vendor/payments` | Outstanding invoices, amount due, M-Pesa flow, transaction history and receipts |
| `/vendor/inventory` | Brand and size filters; separate full, empty, damaged/quarantined counts; stock movement history |
| `/vendor/profile` | Shop details, service location, language, install instructions, sync queue, support |

### Home hierarchy

1. “Habari, John” and “Nairobi Gas Center.”
2. A labeled financial card: “Outstanding balance” or “Available credit,” never ambiguous “Account balance.”
3. Incoming delivery with order number, confirmed status, and last-known ETA only when supplied.
4. Low-stock rows: “Rubis · 6 kg · 4 full cylinders” and **Reorder**.
5. Quick actions: **New order**, **Scan cylinder**, **Request empty pickup**, **Payments**.
6. Recent orders; totals and badges derived from the same records as the orders screen.

### Core flow: replenish stock

1. Select Rubis, TotalEnergies, or Shell, subject to actual supplier availability.
2. Select supported sizes, for example 6 kg, 13 kg, and 26.5 kg.
3. Enter quantities with numeric input and labeled increment/decrement buttons.
4. Show full cylinders requested and empties offered as distinct quantities.
5. Choose delivery address, landmark, and an available delivery window.
6. Review item totals, fees, applicable taxes, and grand total in KES.
7. Online: **Place order** sends a request; show “Order submitted” only after acknowledgment.
8. Offline: **Save draft on this device**; explain that prices and availability must be checked when online.

Never silently submit an old draft when connectivity returns. Revalidate prices, availability, and delivery windows; require confirmation if they changed. Retain entered details after validation or network failures.

### Receive stock and request pickup

- Receiving: open delivery → compare expected/received quantities → scan or enter IDs → note damage or shortages → review → submit acknowledgment.
- A discrepancy creates a visible exception, not an automatic “Delivered” success.
- Empty pickup: select brand/size/count → location and notes → review request. Offline requests remain drafts.
- Cylinder movements remain provisional until accepted; do not overwrite verified stock with a local count.

### M-Pesa experience

Show invoice, merchant identity, amount, and phone number before **Request M-Pesa prompt**. Accept `07…`, `01…`, and `+254…` Kenyan formats where valid and normalize for submission.

States: **Ready → Requesting prompt → Waiting for payment → Verified paid**, with **Cancelled**, **Timed out**, and **Verification pending** alternatives. Never request an M-Pesa PIN inside LPGINTELLIGENCE. Do not automatically retry a charge after a timeout; check the existing transaction first.

Online payment requests and verification require a secure backend. Offline users may view cached receipts marked with their last refresh time, but cannot initiate payment or mark an invoice paid. A manually entered transaction reference is “Awaiting verification.”

## 5. Distributor PWA

### Information architecture

Bottom navigation: **Routes · Orders · Inventory · Profile**.

| Existing route / screen | PWA design |
| --- | --- |
| `/distributor/routes` | Today's assignment, completed/total stops, sync state, route list/map switch, next stop |
| `/distributor/orders` | Assigned deliveries with Pending / In progress / Delivered / Exceptions filters and search |
| `/distributor/inventory` | Truck stock by brand and size; full, empty, and quarantined counts; load and return reconciliation |
| `/distributor/profile` | Driver/vehicle context, permissions, downloaded assignment, installation, sync queue, support |

Proposed nested routes for shareable, recoverable tasks: `/distributor/routes/stops/:id` and `/distributor/orders/:id`. These are additions, not existing routes.

### Routes hierarchy

1. Header: “Today's route,” vehicle identifier, assignment date.
2. Summary: “1 of 3 stops completed,” remaining cylinders, and **Expected collections** rather than “Revenue” for unpaid amounts.
3. Primary card: next shop, neighborhood, landmark, delivery quantities, **View stop**.
4. Stop list in assigned sequence with visible exception and sync badges.
5. Optional map with numbered pins and a text list offering equivalent information.

Example stop: **Nairobi Gas Center · Ngong Road, Nairobi · 15 × 6 kg, 10 × 13 kg · KES 48,000 expected**.

Use “Assigned route” unless a real routing service has optimized it. Label stale locations and timestamps. Offline, show the downloaded list; do not imply live traffic, live GPS tracking, or cached map tiles are available.

### Core flow: complete a delivery

1. **View stop:** shop, phone, landmark, order, expected load, payment terms.
2. **Open navigation:** launch an external maps link with explicit destination; retain LPGINTELLIGENCE task state.
3. **Start delivery:** driver confirms arrival while parked.
4. **Record exchange:** scan or manually enter full cylinders delivered and empties collected, grouped by brand and size.
5. **Record evidence:** photo and recipient name/signature where required by agreed business policy; explain consent and alternatives.
6. **Review payment:** show verified M-Pesa status or clearly label a reported reference as unverified.
7. **Review delivery:** quantities, exceptions, recipient, evidence, payment state.
8. **Submit delivery:** online acknowledgment gives “Delivery confirmed”; offline save gives “Delivery recorded on this device · Awaiting sync.”

Keep delivery progress, evidence, and validation per stop. Returning to the route or reopening the app must not reset a partially completed stop. Delivery confirmation and payment verification are separate states; credit deliveries follow explicit business rules.

### Exceptions and truck reconciliation

- Support partial delivery, customer unavailable, rejected/damaged cylinders, wrong location, and payment pending.
- Require reason and affected quantities; allow notes. A skipped stop remains visible for follow-up.
- Do not permit negative stock or duplicate cylinder IDs in a movement.
- Truck stock = accepted opening load + accepted additions + accepted returns − accepted deliveries − accepted transfers.
- Display pending local movements separately from confirmed quantities.
- End of shift compares expected full/empty counts to counted returns; discrepancies need review rather than silent adjustment.

## 6. PWA installation and app identity

### Two independently installable workspaces

Reuse one codebase, but publish distinct app identities:

| Property | Vendor | Distributor |
| --- | --- | --- |
| Name | LPGINTELLIGENCE Vendor | LPGINTELLIGENCE Distributor |
| Manifest URL | `/vendor/manifest.webmanifest` | `/distributor/manifest.webmanifest` |
| Stable manifest ID | `/vendor/` | `/distributor/` |
| Start URL | `/vendor/home` | `/distributor/routes` |
| Scope | `/vendor/` | `/distributor/` |
| Display | `standalone` | `standalone` |
| Theme / background | `#1B4578` / `#F5F7FA` | `#1B4578` / `#F5F7FA` |

Provide distinct labeled icons in 192px and 512px sizes, maskable variants, and an Apple touch icon. Use LPGINTELLIGENCE's flame with a shop/truck role distinction; do not rely on color alone.

Serve role-specific HTML entry responses, or an equivalent tested manifest-selection mechanism, so direct visits and SPA role switches expose the correct manifest and metadata before installation. A single global manifest cannot deliver both identities.

Register separate workers at `/vendor/sw.js` and `/distributor/sw.js`, each with matching scope and role-prefixed caches. Do not register a root worker that unexpectedly controls the customer app or dashboard. Configure HTTPS, correct manifest MIME type, and SPA navigation fallbacks without rewriting manifests, worker scripts, or assets to HTML.

### Install and update UX

- Installation is optional; all essential supported flows remain usable in the browser.
- Offer **Install LPGINTELLIGENCE Vendor/Distributor** after engagement, with “Not now.”
- On supported Android/Chromium browsers, use the actual install event; do not show an active native-install button when unavailable.
- On iOS/iPadOS, show applicable Share → Add to Home Screen instructions; do not promise a native install prompt.
- Hide the offer in standalone mode; acknowledge browser differences and enterprise restrictions.
- Updates show “New version ready · Update when finished.” Preserve drafts first; defer reload during payments, scanning, signature capture, and delivery submission.
- Do not activate a new worker or force reload mid-task. Retain old hashed assets until the previous client is safely retired.

## 7. Offline, synchronization, and recovery

| Capability | Offline policy |
| --- | --- |
| Open previously loaded workspace | Cached shell and role-specific offline page after a successful first online load |
| First-ever visit without connectivity | Browser may show its own offline page; do not promise first-visit offline operation |
| View orders, route, stock | Last downloaded snapshot, visibly timestamped; never label as live |
| Create order / pickup request | Save editable draft; online review required before submission |
| Record assigned delivery | Save permitted evidence and provisional movement locally; queue submission |
| M-Pesa request / verification | Online only; no queued charges |
| Open navigation | External app behavior varies; route list and landmarks remain available |
| Camera / scan | Available if browser supports it and permission is granted; manual fallback |
| Notifications | Optional enhancement, not the sole channel for important work |

### Data and cache rules

- Precache versioned static shell assets; use network-first navigation with a cached role shell fallback.
- Use narrowly allowlisted caching. Do not generically cache authentication, payments, receipts, or API responses in a service worker.
- Store approved offline snapshots, drafts, queue entries, and evidence in IndexedDB, isolated by account and role. Keep `localStorage` for non-sensitive UI preferences only.
- Production offline storage needs a data classification, retention, and threat review; device storage is not a secure vault.
- Every queued operation includes a unique operation ID, actor/role, record ID/version, local time, payload, and dependency IDs. Server acceptance time is authoritative.
- Production APIs must enforce access control, idempotency, version checks, and legal status transitions. Client-side role checks are not authorization.
- Foreground synchronization on launch, reconnect, and **Sync now** is mandatory; background sync is optional and browser-dependent.
- Sync attachments before their final delivery acknowledgment; resume failures without duplicating accepted operations.
- Show queue states: **Saved on device → Sending → Confirmed** or **Needs attention**. Provide per-item retry, not uncontrolled retry loops.
- Stock, payment, assignment, and delivery conflicts require authoritative reconciliation, never blind last-write-wins.
- Surface insufficient storage, quota exhaustion, expired sessions, and upload failure without discarding entered data. Browser eviction remains possible.
- On sign out, warn about unsynced work and offer sync/cancel before clearing account data; explicit “discard and sign out” requires confirmation. Never expose previous-account data after an account switch.

Example messages:

- “Offline. Stock last updated today at 09:42 EAT.”
- “Delivery saved on this device. Keep this device until sync is confirmed.”
- “Price changed from KES 1,500 to KES 1,550. Review before ordering.”
- “Session expired. Sign in again to send your saved delivery.”

## 8. Permissions, privacy, and notifications

Request permissions only at the relevant action:

- Camera: cylinder scanning or delivery photo; manual ID entry and supported file capture are alternatives.
- Location: help identify arrival/navigation context; manual location and landmarks remain available.
- Notifications: opt-in after the user understands the value; orders and route status remain visible in-app if denied.

Web push requires service-worker support, subscription handling, and a server sender. On iOS it depends on supported OS/browser and installed-app conditions. Do not promise continuous background tracking or guaranteed push delivery.

Minimize phone numbers and customer details on lock screens. Protect evidence and recipient data with access controls and agreed retention/deletion policies, reviewed for Kenya's Data Protection Act. Never store M-Pesa PINs, secrets, or server credentials in the frontend.

## 9. Kenyan localization and accessibility

- Format money consistently using `en-KE` and KES: **KES 48,000**; expose fees before confirmation.
- Store timestamps in UTC and render dates in `Africa/Nairobi` (EAT), for example “17 Mar 2026, 09:30.”
- English default; provide reviewed Kiswahili translations with identical task coverage. Use direct labels such as “New order,” “Empty cylinders,” and “Payment pending.”
- Collect county/town, neighborhood, landmark, and contact number rather than assuming formal street addresses.
- Keep capacities and counts explicit: “13 kg · 8 cylinders.”
- Meet WCAG 2.1 AA: 4.5:1 normal-text contrast, visible keyboard focus, semantic headings, persistent form labels, inline errors and error summary.
- Use at least 44×44px targets; prefer 48px for field actions and outdoor driver workflows.
- Inputs use appropriate numeric/telephone keyboards; never use placeholder text as the only label.
- Announce sync and submission outcomes with accessible live regions, without repeatedly interrupting screen readers.
- Dialogs require labeled titles, focus entry/trap/restoration, and Escape close where safe.
- Respect reduced motion; use text and icons alongside status colors. Provide list equivalents to maps and clear permission-denied states.

## 10. Shared components and required states

Reuse existing LPGINTELLIGENCE cards, badges, buttons, headers, and navigation where suitable; add:

| Component | Required behavior |
| --- | --- |
| `ConnectionBanner` | Connectivity, last refresh, pending count, link to queue |
| `InstallAppCard` | Correct role identity, supported install action or platform instructions |
| `SyncQueue` | Record-level state, error explanation, retry, safe draft deletion |
| `OfflineSnapshotLabel` | Timestamp and stale-data explanation |
| `CylinderQuantityRow` | Brand, capacity, full/empty distinction, accessible quantity controls |
| `DeliveryChecklist` | Per-stop validation, saved progress, explicit evidence/payment state |
| `PaymentStatusPanel` | Server verification distinct from local report |
| `UpdateAvailableBanner` | Deferred activation with draft preservation |

Every data screen needs loading, empty, populated, stale/offline, permission-denied where relevant, and error/retry states. Every submission needs validation, in-progress duplicate prevention, acknowledged success, and recoverable failure. Example empty state: “No deliveries assigned today. Refresh when online or contact dispatch.”

## 11. Implementation sequence

1. **Foundation:** retain existing routes/customer files; audit shared components for contrast, safe areas, keyboard support, and responsive navigation.
2. **PWA shell:** role-specific manifests, icons, workers, HTTPS deployment rules, offline fallback, install/update UX.
3. **Client prototype:** shared role-scoped records, drafts, simulated sync/error states, and coherent derived totals. Label all mock payments, maps, and delivery confirmations.
4. **Production services:** authenticated role-scoped APIs, dispatch assignments, canonical stock ledger, media storage, idempotent synchronization, M-Pesa server integration, and optional push. These require separately implemented backend infrastructure.
5. **Field validation:** vendors and parked drivers using representative Android devices, intermittent mobile networks, and English/Kiswahili content.

Do not confuse a local interactive preview with shared persistence. No new backend is provisioned by this document.

## 12. Acceptance checklist

- [ ] Vendor and distributor install as distinct identities and reopen the correct workspace.
- [ ] Customer routes and manually edited customer screens are unchanged.
- [ ] Direct nested-route navigation, reload, and worker scope behave correctly.
- [ ] After first online use, each installed app opens its shell and approved downloaded data in airplane mode.
- [ ] Fresh offline visits, unsupported installation, and denied permissions have honest guidance.
- [ ] Draft orders require online revalidation; no payments are queued offline.
- [ ] Delivery progress survives reload; pending evidence is not called server-confirmed proof.
- [ ] Duplicate retries do not duplicate orders, movements, payments, or delivery completion.
- [ ] Expired sessions, conflicting stock, partial uploads, and quota failures retain recoverable work.
- [ ] Role/account changes cannot expose another user's cached records.
- [ ] Maps, ETAs, push, and payment states never claim capabilities that are not connected.
- [ ] Update activation does not interrupt a payment or discard delivery evidence.
- [ ] Test 320px, 800px, 1024px, and 1280px layouts, 200% zoom, keyboard, and screen readers.
- [ ] Test Android Chrome installed/browser modes, iOS Safari and Home Screen modes, and a desktop browser; record platform differences.
- [ ] Verify manifest/icon fetches, worker lifecycle, offline routes, and cache cleanup using browser developer tools and automated tests where available.
- [ ] Validate production backend authorization, M-Pesa verification, reconciliation, and retention before field release.
