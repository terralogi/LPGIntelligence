# LPGDel — Public Landing Page Design

## 1. Purpose and status

Design and content specification for LPGDel's public landing page: a clear introduction to a multi-sided LPG distribution coordination platform for Kenya.

Help visitors understand the product, identify their role, and reach the appropriate app preview or business enquiry route. The page should feel professional, practical, and locally relevant—not like an anonymous logistics template.

**Documentation only.** This file does not implement the page, provision enquiry storage, connect M-Pesa, enable authentication, or convert apps into PWAs. Product capabilities described below must be reviewed against actual release readiness before public launch.

Related specifications:

- `design.md`: vendor and distributor-driver PWAs.
- `users.md`: web-user workflows and permission boundaries.
- `web.md`: management dashboard design.

## 2. Audiences and conversion priorities

| Audience | Main question | Preferred next step |
| --- | --- | --- |
| Customer | How do I find LPG and arrange a refill? | Explore customer app |
| Vendor / gas-shop owner | How can I order stock and manage cylinders? | Explore vendor app |
| Distributor driver | Where do I see assigned deliveries? | Explore distributor app or sign in when available |
| Depot manager | How do I coordinate stock, drivers, and orders? | Request a business walkthrough |
| Brand manager | How do I review distribution and traceability? | Request a business walkthrough |
| Plant operator | How does intake connect to dispatch? | Request a business walkthrough |
| EPRA / authorized regulatory user | What records can authorized reviewers inspect? | Discuss authorized access |
| Existing user / admin | Where do I enter my workspace? | Sign in when production authentication exists |

Primary public conversion: **Explore the apps**.

Secondary commercial conversion: **Talk to our team**.

Do not present administrator registration or unrestricted regulator access as public self-service options.

## 3. Brand and visual direction

- **Deep Blue:** `#1B4578` for primary headings, navigation, and main buttons.
- **Flame Orange:** `#F7941D` for restrained emphasis and priority actions.
- **Canvas:** `#F5F7FA`; alternate with white sections.
- **Body:** `#1F2937`; supporting copy `#475569`.
- **Typography:** Inter with system sans-serif fallback.
- **Shapes:** 8–12px card corners, modest borders, little shadow.
- **Icons:** Lucide, consistently sized, with meaningful text labels.

Use white text on Deep Blue and dark text on Flame Orange. Avoid white small text on orange, low-contrast gray copy, decorative gradients, and animated visual noise.

Communicate Kenya through useful details: KES amounts, local delivery landmarks, appropriate phone formats, and LPG brand/size examples. References to Rubis, TotalEnergies, or Shell are examples, not evidence of affiliation.

## 4. Page structure and copy

### A. Header

**Left:** LPGDel flame mark and wordmark.

**Navigation:** How it works · Who it's for · Platforms · FAQs.

**Actions:** Explore the apps; Sign in only when a working authentication destination exists.

- White surface with visible separation from content.
- Desktop navigation fits without squeezing labels.
- Mobile uses a labeled menu button and an expandable menu with the same links.
- Provide a skip-to-content link.
- A sticky header must not cover anchor destinations or focused controls.

### B. Hero

**Eyebrow:** Built for LPG coordination in Kenya

**Headline:** LPG distribution. Better connected.

**Supporting copy:**

> Bring customers, gas shops, delivery teams, and operations into one connected workflow—from ordering cylinders to coordinating deliveries and keeping clearer records.

**Primary CTA:** Explore the apps → `#platforms`

**Secondary CTA:** Talk to our team → `#contact`

**Supporting line:** Customer ordering · Vendor stock management · Delivery coordination · Operational oversight

**Visual:** product-led composition with one customer/vendor mobile preview and one compact depot dashboard preview. Use representative Kenyan content and clear “Product preview” labeling.

Example preview content:

- “Nairobi Gas Center”
- “Rubis · 6 kg”
- “Order total · KES 3,000”
- “Delivery status · Awaiting confirmation”

Preview totals must reconcile with displayed line items if shown. Use semantic HTML or authentic app captures; do not invent verified transactions, live map positions, or operational statistics.

If using photography, choose a licensed, respectful Kenyan shop or delivery context with visibly safe cylinder handling. Avoid unsafe scenes and unauthorized partner branding.

### C. Value strip

Three short statements, not unsupported numeric claims:

1. **Clearer orders** — Keep requested quantities and order status easy to follow.
2. **Coordinated handoffs** — Connect shop, depot, and delivery workflows.
3. **Useful records** — Review stock movements and operational activity in context.

Do not add “10,000+ vendors,” savings percentages, nationwide coverage, ratings, or customer logos without evidence and permission.

### D. How it works

**Heading:** From request to delivery, with clearer handoffs.

1. **Place a request** — Customers explore ordering; vendors prepare stock requests.
2. **Coordinate fulfillment** — Authorized depot teams review orders, stock, and assignments.
3. **Record delivery** — Delivery teams capture quantities, exceptions, and supporting records.
4. **Review activity** — Authorized teams follow order, stock, and reporting information.

Render as a horizontal sequence on wide screens and a numbered vertical list on mobile. Explain that availability and supported workflows depend on the release and participating operators.

### E. Who it's for

**Heading:** Different roles. One coordinated ecosystem.

| Card | Description | Action |
| --- | --- | --- |
| Customers | Explore LPG ordering and delivery details. | Explore customer app |
| Vendors | Prepare stock orders, follow deliveries, and review cylinder records. | Explore vendor app |
| Drivers | Work through assigned stops and record delivery handoffs. | Explore distributor app |
| Depot teams | Coordinate orders, truck loads, stock, and reconciliation. | View business tools |
| Brand teams | Review distribution performance and traceability records. | View business tools |
| Plant teams | Connect intake, inspection records, queues, and dispatch documentation. | View business tools |
| Authorized regulatory users | Review permitted information through agreed access and processes. | Discuss access |

Keep descriptions short. Clearly distinguish depot managers from drivers. Admin tooling belongs within business access information, not a public “Become an admin” card.

### F. Platforms

Anchor ID: `platforms`.

**Heading:** Choose the workspace that fits your work.

Four primary platform cards:

1. **Customer app:** find the customer ordering experience.
2. **Vendor app:** review shop ordering, inventory, and payments UI.
3. **Distributor app:** review driver routes, orders, and truck inventory UI.
4. **Management portal:** explore role-specific operational dashboards.

Each card includes an icon, audience, two or three capabilities, release status, and a specific CTA.

#### Current preview destinations

| CTA | Existing route | Required labeling |
| --- | --- | --- |
| Preview customer app | `/customer/onboarding` | Interactive preview |
| Preview vendor app | `/vendor/onboarding` | Interactive preview |
| Preview distributor app | `/distributor/routes` | Interactive preview |
| Preview brand dashboard | `/dashboard/brand-manager` | Demo data / preview |
| Preview depot dashboard | `/dashboard/distributor-manager` | Demo data / preview |
| Preview plant dashboard | `/dashboard/plant-operator` | Demo data / preview |
| Preview EPRA workspace | `/dashboard/epra-regulator` | Illustrative authorized workflow, not official access |
| Preview admin workspace | `/dashboard/admin` | Demo only; not production admin access |

A Management portal card can reveal an inline, labeled role list linking to the relevant previews. Do not use an unexplained “Get started” link that opens an arbitrary role.

**Routing note:** `/` currently hosts the platform selector. A future landing-page implementation may replace `/`; preserve the selector at a proposed `/platforms` route if still needed. That route does not exist merely because it is specified here.

For production, replace unrestricted demo access with authenticated entry and authorized workspace selection. Show **Install vendor app** or **Install distributor app** only after installability and role-specific manifests are actually implemented.

### G. Built for local operating conditions

**Heading:** Designed around how teams work in Kenya.

- **KES and local context:** familiar amounts, cylinder sizes, towns, and landmarks.
- **M-Pesa-aware payment journeys:** clear request, pending, and verified states when connected.
- **Mobile-first workflows:** large labeled controls and concise operational screens.
- **Connectivity-aware design:** distinguish cached information, device drafts, and confirmed records when supported.

Before these capabilities ship, label the section “Design priorities” rather than making live-feature promises. Never claim offline payments, guaranteed push notifications, automatic regulatory compliance, or uninterrupted background tracking.

### H. Business enquiry

Anchor ID: `contact`.

**Heading:** Let’s discuss your LPG operations.

**Copy:** Tell us which part of the LPG supply chain you work in and what you need to coordinate.

Recommended fields:

| Field | Requirement |
| --- | --- |
| Name | Required |
| Organization | Required for business enquiries |
| Role | Required; include depot, brand, plant, regulatory, and other |
| Work email or phone | Require at least one valid contact method |
| County / town | Optional unless needed for service assessment |
| Message | Required; short, helpful prompt |
| Marketing consent | Optional and separate from handling the enquiry |

**Submit label:** Send enquiry.

Provide a concise privacy notice linking to a real policy before production collection. Explain the purpose and handling of the contact details without requesting sensitive operational or personal documents.

**Implementation boundary:** until a real enquiry endpoint is connected, do not display a working-looking submission that claims delivery. A prototype may use **Save enquiry draft on this device**, with explicit local-only copy and no server-delivery claim. A verified email/contact link is an alternative once actual contact details are supplied.

Do not invent LPGDel phone numbers, email addresses, response-time guarantees, or office locations.

### I. FAQs

Use accessible disclosure controls with questions such as:

**Who is LPGDel for?**  
Customers, gas shops, delivery teams, and authorized operational users across the LPG distribution workflow.

**Is LPGDel a gas supplier?**  
LPGDel is presented here as a coordination platform. Supplier relationships and fulfillment responsibility must be stated in the actual commercial terms.

**Can I use it on my phone?**  
The product is designed for mobile use. Identify which browser experiences are currently available; advertise installation only after PWA support is released and tested.

**Does it work offline?**  
Offline behavior depends on the implemented app and release. Do not promise offline ordering, payment, or live data. Supported device drafts must remain distinct from submitted requests.

**Can I pay using M-Pesa?**  
Show the actual release status of the integration. Payment UI previews do not process or verify payments.

**Is LPGDel approved by EPRA?**  
Do not imply approval or endorsement without verified authorization. A proposed regulatory workspace is not evidence of official integration or certification.

**Where is the service available?**  
Publish only verified operator/service coverage. Ask visitors to enquire where coverage is not yet confirmed.

### J. Closing CTA and footer

**Closing heading:** Find your place in the LPGDel workflow.

**Actions:** Explore the apps · Talk to our team.

**Footer groups:**

- Product: How it works, Platforms, FAQs.
- Business: Vendors, Distribution teams, Brand and plant teams, authorized access enquiries.
- Legal: Privacy, Terms, accessibility/contact information once published.

Show LPGDel identity and current-year copyright. Do not ship placeholder legal links, empty social icons, or unsupported certification badges.

## 5. Responsive composition

| Width | Layout |
| --- | --- |
| Below 800px | Single-column hero; text and CTAs first; preview below; stacked cards and steps |
| 800–1023px | Two-column card grids; compact hero; navigation may collapse if needed |
| 1024–1279px | Two-column hero; full navigation; three-column audience grid |
| 1280px+ | Centered content up to 1200–1280px; generous whitespace; restrained line lengths |

Use 16–20px mobile gutters and 24–32px desktop gutters. Hero headline scales from about 36px to 56px without truncation. Body text stays 16–18px with readable line lengths.

Do not shrink interface previews until their labels become meaningless. On small screens, show a simpler single preview rather than clipping overlapping mockups.

## 6. Interaction and accessibility

- Anchor navigation uses clear destination headings and offsets for sticky headers.
- Native links handle navigation; buttons handle toggles and submissions.
- Mobile navigation exposes expanded state and closes predictably; modal versions manage focus, Escape, and restoration.
- FAQ controls expose expanded/collapsed state and work with keyboard and screen readers.
- Forms have persistent labels, appropriate input types, inline errors, an error summary, and preserved values after failures.
- Maintain WCAG 2.1 AA contrast, 44px minimum interactive targets, visible focus, and logical heading order.
- Support 320px layouts, 200% zoom, keyboard-only use, reduced motion, and a screen reader.
- Do not autoplay video, require hover for essential information, or hide content pending animation.
- Product visuals have useful alternative text; decorative imagery uses empty alt text.
- If an image fails, render an accessible visible fallback rather than leaving a blank panel.

## 7. Performance, SEO, and trust

- Use a lightweight semantic page; avoid unnecessary chart libraries or embedded interactive maps in the public hero.
- Optimize responsive imagery and reserve dimensions to avoid layout shifts.
- Do not lazy-load the above-the-fold hero image; defer below-the-fold media.
- Keep Inter loading efficient with a system fallback and suitable font-display behavior.
- Proposed title: **LPGDel | LPG Distribution Coordination in Kenya**.
- Proposed description: **Explore LPGDel’s customer, vendor, delivery, and management workflows for coordinating LPG orders, stock, and deliveries in Kenya.**
- Set canonical URL and social metadata only after the actual public domain and approved preview assets are known.
- Add structured organization data only for verified identity/contact information; do not fabricate ratings or business locations.
- Clearly distinguish a product preview from a live service and show genuine legal and support destinations.

Suggested production performance targets: LCP ≤2.5 seconds, INP ≤200 milliseconds, CLS ≤0.1 at the 75th percentile. These are targets, not measured results.

## 8. Measurement and privacy

If analytics is approved, measure aggregate CTA clicks, platform choices, FAQ usefulness, and successful real enquiries. Distinguish preview navigation from customer conversion.

Do not capture enquiry text, phone numbers, payment details, or private dashboard content in analytics events. Apply the agreed consent and retention policy; avoid loading non-essential trackers before required consent.

## 9. Implementation checklist

- [ ] Preserve existing app routes and manually edited customer files.
- [ ] Decide whether `/` replaces the selector and whether `/platforms` is needed.
- [ ] Implement every anchor, role-preview link, menu, disclosure, and CTA.
- [ ] Match feature availability labels to the actual release.
- [ ] Obtain approval for any LPG brand assets, claims, or partner references.
- [ ] Provide real privacy/terms/support destinations before launch.
- [ ] Connect enquiry delivery securely or label draft-only behavior honestly.
- [ ] Separate public preview access from production role authorization.
- [ ] Verify layouts at 320px, 800px, 1024px, and 1280px.
- [ ] Test keyboard, screen reader, contrast, reduced motion, zoom, and failed images.
- [ ] Measure performance on a representative mobile connection and device.
- [ ] Review all payment, PWA, coverage, regulatory, and security claims before publication.
