# LPGINTEL Frontend

Multi-platform LPG distribution UI for Kenya — **Vendor PWA**, **Distributor PWA** and the
**Web Dashboard** — built with Next.js 14 App Router, TypeScript, Tailwind CSS and Recharts.

Follows [`../lpginttel.md`](../lpginttel.md), [`../design.md`](../design.md),
[`../users.md`](../users.md) and [`../web.md`](../web.md): deep-blue `#1B4578` / flame-orange
`#F7941D`, Inter, KES currency (`KES 3,200`), 8px radius, 44px touch targets, mobile-first
layouts, honest prototype labels, and role-scoped PWA identities.

## Run

```bash
cp .env.example .env.local   # NEXT_PUBLIC_GRAPHQL_URL (default http://localhost:8000/graphql/)
npm install
npm run dev                  # http://localhost:3000
```

`npm run typecheck` and `npm run build` must pass.

### End-to-end tests

The browser suite needs a running backend with `DEMO_MODE=True` (the dev default),
then:

```bash
npx playwright install chromium-headless-shell   # once
npm run test:e2e                                 # all personas + vendor PWA
npm run test:e2e:personas                        # sign-in/workspace flows
npm run test:e2e:vendor                          # vendor PWA demo preview
```

Playwright starts Next on `:3100` automatically and calls the backend via
`BACKEND_GRAPHQL_URL` (default `http://127.0.0.1:8001/graphql/`; override with
`E2E_BACKEND_URL`). It signs in as all six demo personas, verifies role-scoped
workspace routing and denied access, signs each one out and confirms workspace
links are blocked, and checks the vendor PWA preview. Browser tests create real
accounts while they run, then remove them through the demo-only
`cleanupE2eData` mutation at teardown; global setup also clears stale rows from
interrupted runs. Backend API/JWT coverage lives in
`../backend/core/test_e2e_personas.py` (personas + business flows) and
`../backend/core/test_e2e_actor_journeys.py` (login → activities → logout per
actor).

## Routes

| Surface | Route | Purpose |
|---|---|---|
| Landing | `/` | Public landing page (hero, roles, platforms, modules, FAQs, get started) |
| Selector | `/platforms` | Internal platform chooser |
| Customer | `/customer/onboarding` | Public live-brand catalogue (ordering connects when customer accounts launch) |
| Vendor PWA | `/vendor` | Entry router: existing vendors → home, signed-out → sign-in, signed-in without shop → onboarding |
| | `/vendor/onboarding` | Public 4-step registration: account, shop, GPS and brand selection; signed-in vendors redirect home |
| | `/vendor/signin` | Existing-vendor sign-in (default entry) |
| | `/vendor/signup` | Alias for vendor onboarding |
| | `/vendor/home` | Live vendor home in live mode; demo fixtures in demo mode |
| | `/vendor/orders` | Searchable Active / Completed / Drafts orders (live reads) |
| | `/vendor/new-order` | 4-step order flow with live order creation; WhatsApp share |
| | `/vendor/orders/[id]` | Timeline, items, map (live order detail) |
| | `/vendor/scanner` | Live cylinder lookup; scan recording is a preview |
| | `/vendor/payments` | Live balances and transactions; M-Pesa initiation is a preview |
| | `/vendor/inventory` | Live stock table, filters, low-stock alerts |
| | `/vendor/profile` | Live shop profile, depot link; settings and install |
| | `/vendor/install` | Device-specific install guide (Android, iOS, desktop) |
| Driver app | `/distributor` | Entry router: approved driver → trips, pending → pending, no depot → profile, signed-out → sign-in, signed-in without driver profile → onboarding |
| | `/distributor/onboarding` | Public 3-step driver registration (account, name, licence); depot is linked from the profile |
| | `/distributor/signin` | Driver sign-in (default entry) |
| | `/distributor/signup` | Alias for driver onboarding |
| | `/distributor/pending` | Driver pending depot approval |
| | `/distributor/routes` | Today’s assigned trips (depot routes and stops) |
| | `/distributor/orders` | Record and review depot ↔ vendor / plant cylinder movements |
| | `/distributor/inventory` | Depot full/empty cylinder stock |
| | `/distributor/profile` | Driver, licence, depot link/change, vehicle and install |
| | `/distributor/install` | Device-specific install guide |
| Web Dashboard | `/dashboard` | Live sign-in, demo account chooser and workspace entry |
| | `/dashboard/signin/[role]` | Dedicated role sign-in for brand, depot and plant teams |
| | `/dashboard/brand-manager` | KPIs, revenue, regions, sizes, tracking map |
| | `/dashboard/distributor-manager` | Fleet map, kanban, vendors, payments |
| | `/dashboard/plant-operator` | Capacity, production, refill queue, inspections |
| | `/dashboard/epra-regulator` | Compliance, violations, reports (read-only) |
| | `/dashboard/admin` | Users, approvals, audit logs, system health |

### Modules

Product module names follow `../arch.md`. Current UI coverage:

| Module | Surface | Status |
| --- | --- | --- |
| CylinderControl | Brand workspace + cylinder registry | Preview |
| DistributorOS | Distributor workspace + distributor PWA | Early access |
| RetailConnect | Vendor PWA | Live reads + order creation; demo otherwise |
| ComplianceDesk | EPRA workspace | Preview |
| Filling Plant App | Plant workspace | Preview |
| Data & Intelligence | Future data products | Planned |
| Super Admin | Admin workspace | Preview |

Backend implementation modules: `brands`, `cylinders`, `orders`, `payments`, `vendors`,
`distributors`, `plants`, `routing`, `notifications`.

### Demo and live modes

`APP_MODE` selects the operating mode (`demo` or `live`). Live is the default; set
`APP_MODE=demo` (or enter through `/demo`) for the demo experience. Demo mode shows a
persistent banner, a Demo badge in
workspace/app headers, and a Reset demo action. Demo browser data uses the isolated
`LPGINTEL:demo:v1:` namespace. Live mode never shows demo fixtures. The vendor PWA
is wired to live GraphQL reads (profile, inventory, orders, payments, brands and
cylinders) and live order creation. Distributor, customer and workspace screens still
render an honest “not connected in this build” state until their live backend contracts
are wired. Per-session mode is stored in the `lpgintel.mode` cookie by the auth routes.

Demo identities live at `/demo`. `/dashboard` is the live sign-in and workspace chooser,
and does not list demo accounts.

### Data provider boundary

Screens read data through `PortalDataProvider` / `usePortalData()` in `src/lib/data/`.
`demo-provider.ts` is the only module that imports the deterministic fixtures in
`src/lib/mock.ts`; `live-provider.ts` imports no fixture values and fails loudly when a
live repository is not connected. The vendor PWA uses `vendor-live.ts` and
`VendorLiveGate` to map `myVendor`, `myVendorOrders`, `myVendorPayments`,
`myVendorCylinders` and `allBrands` into the same context shape. Shared domain types live
in `src/lib/domain-types.ts`. Unconnected screens are gated behind live-mode guards, so
sample records are never presented as live data.

### Authentication and workspace access

`/dashboard` is the portal entry. Users sign in with Google, a username/password,
or one of the clearly labelled demo accounts. Users with a single membership are sent
straight to their workspace; multi-workspace users choose one after signing in.

- Django issues a JWT; Next.js stores it in an httpOnly `lpgintel.token` cookie.
- Browser GraphQL calls go through the same-origin `/api/graphql` proxy, which adds
  the `Authorization: JWT ...` header server-side.
- `src/middleware.ts` blocks unauthenticated workspace deep links; the workspace
  layout verifies the active role against the backend `me` membership list.
- Demo identities are demo-only data served by Django (`DEMO_MODE`) and rendered by
  the separate `DemoAccountsPanel`; the panel disappears entirely when the backend
  does not expose demo accounts. Google sign-in needs `GOOGLE_OAUTH_CLIENT_IDS` on
  Django and `NEXT_PUBLIC_GOOGLE_CLIENT_ID` on the frontend.
- Workspace UI definitions still live in `src/lib/workspaces.ts`; backend
  memberships decide which ones a user may open.

### Responsive PWA shell

- Phones: single column, bottom navigation, 4px/16px gutters and safe-area padding.
- Tablets (800–1023px): capped content, bottom navigation retained, two-column summaries.
- Desktop (1024px+): left role rail replaces bottom navigation; content centered up to 1440px.
- Install: native `beforeinstallprompt` button where available, iOS Share-sheet steps,
  Android browser-menu steps and desktop instructions otherwise; standalone mode shows Installed.

### PWA identity

- Vendor: manifest `/vendor/manifest.webmanifest`, start `/vendor/home`, scope `/vendor/`
- Distributor: manifest `/distributor/manifest.webmanifest`, start `/distributor/routes`, scope `/distributor/`
- Role-scoped service workers at `/vendor/sw.js` and `/distributor/sw.js` (production only)
- Icons in `public/icons/` (192, 512, maskable)

## Structure

```
src/
  app/
    page.tsx                  platform selector
    vendor/                   Vendor PWA (mobile shell)
    distributor/              Distributor PWA (mobile shell)
    dashboard/                role-based desktop shell
  components/
    dashboard/DashboardShell  sidebar + top bar + role navigation
    mobile/                   MobileHeader, MobileNav
    ui/                       Card, StatCard, StatusBadge, OrderCard, StockCard,
                              QuickAction, CylinderStepper, DataTable, charts
    vendor/VendorLiveGate     live vendor data gate for the vendor PWA
  lib/
    mock.ts                   deterministic demo fixtures
    domain-types.ts           shared domain types for demo and live data
    data/vendor-live.ts       vendor GraphQL query, order mutation and mapper
    format.ts                 KES / EAT dates / +254 phone formatting
    queries.ts                existing GraphQL documents
    apollo.tsx                Apollo Client + JWT
```

## Data

Demo mode uses `lib/mock.ts` with realistic Kenyan brands (Total, Rubis, Shell, K-Gas,
ProGas, Hashi), locations, cylinder sizes and M-Pesa payments. Live mode uses the vendor
adapter in `lib/data/vendor-live.ts`; the Apollo client and GraphQL documents are retained
so the remaining endpoints can be swapped in screen by screen.
