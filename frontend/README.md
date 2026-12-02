# LPGINTELLIGENCE Frontend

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

## Routes

| Surface | Route | Purpose |
|---|---|---|
| Landing | `/` | Public landing page (hero, roles, platforms, FAQ, enquiry draft) |
| Selector | `/platforms` | Internal platform chooser |
| Customer | `/customer/onboarding` | Customer ordering preview |
| Vendor PWA | `/vendor/onboarding` | 4-step onboarding (welcome, OTP, shop, brands) |
| | `/vendor/home` | Home: balance, incoming delivery, low stock, quick actions |
| | `/vendor/orders` | Searchable Active / Completed / Drafts orders |
| | `/vendor/new-order` | 4-step order flow + WhatsApp share |
| | `/vendor/orders/[id]` | Timeline, driver, items, map |
| | `/vendor/scanner` | QR scanner + cylinder actions |
| | `/vendor/payments` | M-Pesa balance + transactions |
| | `/vendor/inventory` | Stock table, filters, low-stock alerts |
| | `/vendor/profile` | Shop, settings, EN/SW, support, install |
| | `/vendor/install` | Device-specific install guide (Android, iOS, desktop) |
| Distributor PWA | `/distributor/routes` | Map/list route + delivery checklist |
| | `/distributor/orders` | Assigned deliveries with status filters |
| | `/distributor/inventory` | Truck / depot stock + transfers |
| | `/distributor/profile` | Driver performance, earnings, vehicle, install |
| | `/distributor/install` | Device-specific install guide |
| Web Dashboard | `/dashboard` | Demo sign-in + authorized workspace chooser |
| | `/dashboard/brand-manager` | KPIs, revenue, regions, sizes, tracking map |
| | `/dashboard/distributor-manager` | Fleet map, kanban, vendors, payments |
| | `/dashboard/plant-operator` | Capacity, production, refill queue, inspections |
| | `/dashboard/epra-regulator` | Compliance, violations, reports (read-only) |
| | `/dashboard/admin` | Users, approvals, audit logs, system health |

### Workspace access (demo)

`/dashboard` is the portal entry. It lists demo identities; users with a single membership
are sent straight to their workspace, while multi-workspace users choose one. Each workspace
has its own role-scoped navigation and organization scope.

- Demo users live in `src/lib/workspaces.ts` (e.g. Amina · Brand, Samuel · Depot,
  Aisha · Plant, Daniel · EPRA, Grace · Admin, Peter · Brand + Depot).
- Session is a demo cookie (`lpgintel.demo_user`); no real auth.
- `src/middleware.ts` blocks unauthorized deep links and redirects to `/dashboard`.
- `DashboardShell` only renders the active user's workspace nav and organization.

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
  lib/
    mock.ts                   Kenyan sample data (GraphQL can replace per screen)
    format.ts                 KES / EAT dates / +254 phone formatting
    queries.ts                existing GraphQL documents
    apollo.tsx                Apollo Client + JWT
```

## Data

Screens use `lib/mock.ts` with realistic Kenyan brands (Total, Rubis, Shell, K-Gas, ProGas,
Hashi), locations, cylinder sizes (3/6/13/26.5/48kg) and M-Pesa payments. The Apollo client and
GraphQL documents are retained so live endpoints can be swapped in screen by screen.
