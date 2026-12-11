# LPG Intelligence --- Platform Architecture

**Document status:** Current baseline, with target direction called out\
**Version:** 1.8\
**Date:** 10 December 2026

> **How to read this document.** Sections marked **Implemented** describe
> what exists in this repository today. Items marked **Target** describe
> intended direction and are not built yet. The repository still uses the
> working name ** LPGINTELLIGENCE** in code, package names and environment variables;
> **LPG Intelligence** is the product name used in this document.

## 1. Executive proposition

LPG Intelligence is a shared digital operating and intelligence platform
for the LPG industry. It connects brands, filling plants, distributors,
retailers, delivery teams, customers and authorized regulators through a
common data and integration foundation.

The platform is not intended to own LPG inventory or replace every
participant's existing ERP, POS or distribution system. Each
organization remains operationally independent while using shared
workflows, verified records and controlled data exchange.

The proposition has two complementary engines:

-   **Commercial adoption engine --- DistributorOS:** gives distributors
    an immediate operational reason to adopt the platform through
    multi-brand inventory, orders, retailer management, delivery
    execution, cylinder exchange and reconciliation.
-   **Industry differentiation engine --- CylinderControl:** establishes
    cylinder identity, ownership, custody and refill traceability across
    participating brands and their distribution networks.

RetailConnect lowers retailer adoption friction. The Filling Plant App
records authorized refill events at their source. ComplianceDesk
provides carefully governed regulatory visibility. Data & Intelligence
becomes a future product built on verified, permissioned operational
data.

The repository currently implements the backend operating baseline for
this proposition: a single GraphQL API and Supabase-hosted PostgreSQL
covering brands, distributors, plants, vendors, cylinders, orders,
payments, routing and notifications. The frontend provides
authentication, a public site and demo-data experiences for every role;
live screen wiring is the immediate next milestone. Per-cylinder QR
traceability, replaceable security seals, offline synchronization,
billing and advanced intelligence are target capabilities described
later in this document.

## 2. Current implementation at a glance

| Layer | Implemented today |
| --- | --- |
| Client applications | Next.js 14 App Router: public site, demo-data customer, vendor and distributor previews, five demo-data role workspaces and a demo experience |
| Frontend live data | The vendor PWA is wired to live GraphQL (`vendor-live.ts` and `VendorLiveGate`) for profile, inventory, orders, payments, brands, cylinders and order creation. Distributor, customer and dashboard experiences still use demo fixtures in demo mode and render `LiveNotConnected` in live mode |
| API | Single GraphQL endpoint at `/graphql/` (Graphene-Django); schema composed from `core` and nine domain apps |
| Authentication | graphql-jwt tokens delivered in httpOnly cookies through the Next.js BFF; Google Identity; demo accounts when `DEMO_MODE` is on. Sign-in, session lookup and route protection are wired to the API |
| Primary database | Supabase PostgreSQL via `DATABASE_URL` (pooled port 6543); local PostgreSQL or SQLite fallback for zero-config development |
| File storage | WhiteNoise serves Django static files; Supabase Storage (S3-compatible) is required for production media/uploads |
| Background work | Supabase `pg_cron` nightly digest plus Edge Functions (`daily-digest`, `mpesa-callback`) |
| Realtime | Supabase Realtime publications with scoped RLS; Django signs Supabase JWTs, the BFF delivers them, and the vendor PWA plus notifications card subscribe live. Other live screens still refetch manually |
| Payments | M-Pesa callback ingestion and manual / cash payment recording |
| Routing | Nearest-neighbour clustering plus haversine distance; Google Maps integration is planned |
| Deployment | Docker Compose (`web`, `frontend`, optional local `db`) with Supabase-hosted services |
| Not implemented | Live operational data wiring for distributor, customer and dashboard roles; Realtime subscriptions on the remaining screens; Redis; Celery; PostGIS; transactional outbox; analytics warehouse; billing / entitlements; security seals; offline action queue; ERP / POS / regulatory integrations |

## 3. Product suite and experiences

### 3.1 Experience inventory

The applications are role-specific experiences over one shared GraphQL
API. They are not separate databases or independent products with
duplicated business logic.

The public site UI, authentication and the demo experience are
implemented. The vendor PWA is wired to live GraphQL reads and order creation
for the signed-in vendor. The remaining operational experiences are UI
prototypes backed by deterministic demo fixtures; in live mode they
render a "not connected" state until their screens are wired.

| Experience | Route(s) | Status |
| --- | --- | --- |
| Public site | `/`, `/platforms` | Implemented UI; enquiry endpoint pending |
| Customer app | `/customer`, `/customer/onboarding` | Preview UI; demo data only |
| Vendor PWA | `/vendor/*` | Live reads for profile, inventory, orders, payments, brands and cylinders, plus live order creation. Scanner actions and M-Pesa initiation remain local previews; demo mode uses fixtures |
| Distributor PWA | `/distributor/*` | Demo-data UI: inventory, orders, routes, profile, install |
| Brand workspace | `/dashboard/brand-manager` | Demo-data workspace |
| Distributor workspace | `/dashboard/distributor-manager` | Demo-data workspace |
| Plant workspace | `/dashboard/plant-operator` | Demo-data workspace |
| EPRA workspace | `/dashboard/epra-regulator`, `/dashboard/epra` | Demo-data workspace |
| Admin workspace | `/dashboard/admin` | Demo-data workspace |
| Demo experience | `/demo` | Implemented; enabled with `APP_MODE=demo` |

The five dashboard roles are defined in `backend/core/constants.py` and
mirrored in `frontend/src/lib/workspaces.ts`:

-   `brand-manager`
-   `distributor-manager`
-   `plant-operator`
-   `epra-regulator`
-   `admin`

### 3.2 Target product packaging

The names below are commercial packaging for the implemented experiences
and future modules. They do not exist as separate applications in the
codebase yet.

| Product / module | Current equivalent | Commercial approach |
| --- | --- | --- |
| **CylinderControl** | Brand workspace plus cylinder registry and traceability data | Included in brand tiers |
| **DistributorOS** | Distributor workspace and distributor PWA | Distributor subscription; optionally sponsored by a brand |
| **RetailConnect** | Vendor PWA | Free retailer access; brand-funded adoption |
| **ComplianceDesk** | EPRA workspace | Future enterprise / public-sector contracts |
| **Filling Plant App** | Plant workspace | Brand / plant enterprise deployment |
| **Data & Intelligence** | Not implemented | Later-stage paid data products |
| **Super Admin** | Admin workspace | Internal only |

## 4. High-level architecture

``` mermaid
flowchart TB
    subgraph CLIENTS["Client experiences"]
        LAND["Public site and platform overview"]
        CUST["Customer app"]
        VPWA["Vendor PWA"]
        DPWA["Distributor PWA"]
        BRAND["Brand workspace"]
        DIST["Distributor workspace"]
        PLANT["Plant workspace"]
        EPRA["EPRA workspace"]
        ADMIN["Admin workspace"]
        DEMO["Demo experience"]
    end

    subgraph EDGE["Next.js application and BFF"]
        NEXT["Next.js App Router<br/>server components and route handlers"]
        BFF["/api/graphql proxy<br/>httpOnly JWT cookie"]
        AUTHROUTES["/api/auth/*<br/>login, Google, demo, logout"]
        MW["Middleware<br/>role-path guard"]
    end

    subgraph API["Django backend"]
        GQL["GraphQL endpoint /graphql/<br/>Graphene unified schema"]
        SCHEMA["Schema composition<br/>core plus domain apps"]
        RESOLVERS["Resolvers and mutations"]
        DJAUTH["graphql-jwt and Google Identity<br/>UserMembership roles"]
    end

    subgraph SUPA["Supabase platform"]
        PG[("PostgreSQL<br/>system of record")]
        RT[("Realtime<br/>ops table publications")]
        CRON["pg_cron<br/>nightly ops digest"]
        FN["Edge Functions<br/>daily-digest, mpesa-callback"]
        VAULT[("Vault secrets")]
    end

    subgraph RUNTIME["Deployment runtime"]
        DC["Docker Compose"]
        STATIC[("Static and media files")]
        LOCALDB[("Local Postgres / SQLite fallback")]
    end

    subgraph EXT["External services"]
        MPESA["M-Pesa Daraja"]
        GOOGLE["Google Identity"]
    end

    subgraph FUTURE["Target additions"]
        REDIS[("Redis cache and queues")]
        OUTBOX[("Transactional outbox")]
        OBJ[("Object storage")]
        GIS[("PostGIS")]
        WH[("Analytics warehouse")]
        PARTNER["ERP / POS / regulatory adapters"]
    end

    CLIENTS --> NEXT
    NEXT --> BFF --> GQL
    NEXT --> AUTHROUTES --> DJAUTH
    NEXT --> MW
    GQL --> SCHEMA --> RESOLVERS
    RESOLVERS --> PG
    RESOLVERS --> STATIC
    PG --> RT
    RT --> NEXT
    CRON --> FN
    FN --> PG
    CRON --> VAULT
    FN --> VAULT
    DJAUTH --> GOOGLE
    FN <--> MPESA
    DC --> NEXT
    DC --> GQL
    DC --> LOCALDB
    RESOLVERS -. target .-> REDIS
    RESOLVERS -. target .-> OUTBOX
    OUTBOX -. target .-> FN
    RESOLVERS -. target .-> OBJ
    RESOLVERS -. target .-> GIS
    OUTBOX -. target .-> WH
    RESOLVERS -. target .-> PARTNER
```

The diagram shows the intended end-state wiring. Today, the BFF and
GraphQL path is used by authentication, the public site and the vendor
PWA's live reads and ordering; the distributor, customer and dashboard experiences
render deterministic demo fixtures and show an explicit not-connected
state in live mode.

### Repository map

The codebase is split into a Django backend, a Next.js frontend and
Supabase configuration. Key entry points:

``` text
LPGIntelligence/
├── backend/
│   ├── manage.py
│   ├── lpgdel/              # project settings and schema composition
│   │   ├── settings.py      # DB, JWT, CORS, demo mode, app registry
│   │   ├── urls.py          # /graphql/ and /admin/
│   │   └── schema.py        # composes core plus domain schemas
│   ├── core/                # auth, memberships, demo accounts, shared helpers
│   ├── brands/              # Brand, prices, brand-distributor/plant links
│   ├── plants/              # FillingPlant, PlantCapacity
│   ├── distributors/        # Distributor profiles
│   ├── vendors/             # Vendor profiles and credit
│   ├── cylinders/           # Cylinder, movements, inspections, inventory, transfers
│   ├── orders/              # Order and OrderItem
│   ├── payments/            # Payment and M-Pesa references
│   ├── routing/             # Vehicle, DeliveryRoute, RouteStop, optimiser
│   ├── notifications/       # Notification
│   ├── requirements.txt
│   └── Dockerfile
├── frontend/
│   ├── src/app/             # App Router routes (public, customer, vendor, distributor, dashboard, demo)
│   ├── src/app/api/         # BFF: auth, GraphQL proxy, demo entry, health
│   ├── src/components/      # auth, dashboard, landing, mobile, mode, pwa, ui, vendor
│   ├── src/lib/             # Apollo, auth, app mode, data providers, GraphQL, fixtures, vendor live adapter
│   ├── src/middleware.ts    # role-path guard for /dashboard/*
│   ├── public/              # vendor and distributor manifests and service workers
│   ├── package.json
│   └── Dockerfile
├── supabase/
│   ├── migrations/          # 001_realtime.sql, 002_cron.sql
│   └── functions/           # daily-digest, mpesa-callback (Deno)
├── docker-compose.yml       # web, frontend, optional local db
├── .env / .env.docker       # local and compose environment
└── arch.md                  # this document
```

### Request lifecycle (GraphQL via the BFF)

All browser GraphQL traffic is same-origin and passes through the Next.js
BFF, which attaches the httpOnly token server-side.

``` mermaid
sequenceDiagram
    participant C as Browser / Server component
    participant BFF as Next.js /api/graphql
    participant API as Django /graphql/
    participant DB as PostgreSQL

    C->>BFF: POST GraphQL operation (same-origin)
    BFF->>BFF: Read lpgintel.token httpOnly cookie
    BFF->>API: POST with Authorization: JWT token
    API->>API: Resolve operation and check authorization
    API->>DB: ORM query or transaction
    DB-->>API: Rows
    API-->>BFF: JSON data or errors
    BFF-->>C: JSON response
```

When the cookie is absent, the BFF forwards the request without an
Authorization header. Public operations such as `login`, `googleAuth`
and (in demo mode) `demoLogin` still work; authenticated operations
return an error.

### Authentication lifecycle

``` mermaid
sequenceDiagram
    participant B as Browser
    participant AUTH as Next.js /api/auth
    participant API as Django /graphql/
    participant DB as PostgreSQL

    B->>AUTH: POST credentials, Google ID token or demo account key
    AUTH->>API: login, googleAuth or demoLogin mutation
    API->>DB: Verify user and memberships
    DB-->>API: User record
    API-->>AUTH: JWT token and user
    AUTH-->>B: Set lpgintel.token and mode cookies
    B->>AUTH: Navigate to /dashboard
    AUTH->>API: me query with JWT (server-side)
    API-->>AUTH: Memberships
    AUTH-->>B: Workspace entry or role redirect
```

The token cookie is `httpOnly`, `sameSite=lax`, `secure` in production,
and expires after one hour, matching the default JWT lifetime. Logout
clears both the token and mode cookies through `/api/auth/logout`.
Next.js middleware redirects unauthenticated `/dashboard/*` requests,
and the dashboard entry page resolves `me` to list the user's
workspaces. In demo mode the workspace layout performs the final
membership check; in live mode it returns `LiveNotConnected` before
rendering.

### Demo and live data paths

``` mermaid
flowchart LR
    subgraph DEMO["Demo mode"]
        D1["/demo or APP_MODE=demo"] --> D2["mode cookie = demo"]
        D2 --> D3["AppModeProvider"]
        D3 --> D4["demo-provider"]
        D4 --> D5["fixtures from src/lib/mock.ts"]
        D5 --> D6["vendor, distributor, customer and workspaces"]
    end

    subgraph LIVE["Live mode (default)"]
        L1["Live navigation"] --> L2["AppModeProvider"]
        L2 --> L3["live-provider"]
        L3 --> L4["LiveDataNotConnectedError"]
        L1 --> L5["LiveNotConnected layout state"]
    end
```

Demo mode is fully populated and deterministic. Live mode authenticates
but deliberately does not serve fixtures; each operational layout shows
`LiveNotConnected` until its GraphQL contract is wired.

### Architecture principles

1.  **One GraphQL API, multiple role-specific experiences.** Every
    client calls the same endpoint; role access is enforced by
    membership and resolver checks.
2.  **PostgreSQL is the transactional system of record.** Ownership,
    stock, transfers, orders and payments use relational constraints and
    transactions. `CylinderInventory` is a denormalized read model
    updated atomically alongside movement records.
3.  **Authorization is server-side.** UI hiding is not security.
    Authentication and object-level checks are performed in the API;
    tenant-style isolation is currently role-based and will be hardened
    with scoped database policies.
4.  **Batch transfers are the MVP movement primitive.** `InventoryTransfer`
    records counts by brand, size and full/empty status without requiring
    per-cylinder scans. Per-cylinder QR tracking exists but is deprecated
    in the MVP UI and reserved for Phase 2.
5.  **Demo and live data never mix.** Demo mode uses deterministic
    fixtures; live mode never falls back to sample data. Screens that are
    not yet wired fail explicitly with a not-connected state rather than
    showing fixture records; the vendor PWA now reads live GraphQL data and
    creates orders.
6.  **Supabase provides managed infrastructure.** Database, Realtime,
    scheduled jobs, Edge Functions, Storage and secrets are Supabase services; the
    Django process runs no background workers.
7.  **Auditability is foundational.** Unique identities, append-only
    movement rows, inspection records and transfer status history retain
    actor, time and source context. Corrections are new records or status
    changes, not silent overwrites.
8.  **Add infrastructure only when justified.** Redis, a transactional
    outbox, object storage, PostGIS and a warehouse are target additions
    once workload or integration needs require them.

## 5. Stakeholder and data relationship model

LPG distribution is not a simple brand-to-distributor-to-retailer
hierarchy. A distributor or retailer may work with several brands, and
the same physical cylinder may move through multiple holders.

The implemented model represents many-to-many commercial relationships
and separates asset ownership (brand) from current holder (plant,
distributor or vendor).

``` mermaid
erDiagram
    USER ||--o{ USER_MEMBERSHIP : holds
    BRAND ||--o{ BRAND_PRICE : prices
    BRAND ||--o{ BRAND_DISTRIBUTOR : appoints
    DISTRIBUTOR ||--o{ BRAND_DISTRIBUTOR : serves
    BRAND ||--o{ BRAND_PLANT_AUTHORIZATION : authorizes
    FILLING_PLANT ||--o{ BRAND_PLANT_AUTHORIZATION : authorized_by
    BRAND_PLANT_AUTHORIZATION ||--o{ PLANT_CAPACITY_ALLOCATION : allocates
    FILLING_PLANT ||--o{ PLANT_CAPACITY : has
    BRAND ||--o{ CYLINDER : owns
    CYLINDER ||--o{ CYLINDER_MOVEMENT : logs
    CYLINDER ||--o{ CYLINDER_SAFETY_INSPECTION : inspected
    FILLING_PLANT ||--o{ CYLINDER : currently_holds
    DISTRIBUTOR ||--o{ CYLINDER : currently_holds
    VENDOR ||--o{ CYLINDER : currently_holds
    BRAND ||--o{ CYLINDER_INVENTORY : counted
    FILLING_PLANT ||--o{ CYLINDER_INVENTORY : holds
    DISTRIBUTOR ||--o{ CYLINDER_INVENTORY : holds
    VENDOR ||--o{ CYLINDER_INVENTORY : holds
    INVENTORY_TRANSFER ||--o{ INVENTORY_TRANSFER_ITEM : contains
    ORDER ||--o{ INVENTORY_TRANSFER : references
    VENDOR ||--o{ ORDER : places
    DISTRIBUTOR ||--o{ ORDER : fulfills
    ORDER ||--o{ ORDER_ITEM : contains
    ORDER ||--o{ PAYMENT : paid_by
    DISTRIBUTOR ||--o{ VEHICLE : owns
    DISTRIBUTOR ||--o{ DELIVERY_ROUTE : plans
    VEHICLE ||--o{ DELIVERY_ROUTE : assigned
    DELIVERY_ROUTE ||--o{ ROUTE_STOP : contains
    VENDOR ||--o{ ROUTE_STOP : receives
    ORDER ||--o{ ROUTE_STOP : fulfilled_at

    USER {
        bigint id PK
        string username
        string email
    }
    USER_MEMBERSHIP {
        bigint id PK
        bigint user_id FK
        string role
        string organization
        bool is_demo
    }
    BRAND {
        bigint id PK
        string name
        string code
        decimal commission_rate
        int bcrm_compliance_score
    }
    BRAND_PRICE {
        bigint id PK
        bigint brand_id FK
        string cylinder_size
        decimal deposit_kes
        decimal refill_price_kes
    }
    BRAND_DISTRIBUTOR {
        bigint id PK
        bigint brand_id FK
        bigint distributor_id FK
        string contract_number
        decimal credit_limit_kes
        bool is_active
    }
    BRAND_PLANT_AUTHORIZATION {
        bigint id PK
        bigint brand_id FK
        bigint filling_plant_id FK
        decimal processing_fee_kes
        bool is_active
    }
    PLANT_CAPACITY_ALLOCATION {
        bigint id PK
        bigint authorization_id FK
        string cylinder_size
        int allocated_capacity
    }
    FILLING_PLANT {
        bigint id PK
        string name
        string code
        string county
        decimal latitude
        decimal longitude
        bool is_active
    }
    PLANT_CAPACITY {
        bigint id PK
        bigint plant_id FK
        string cylinder_size
        int daily_capacity
    }
    DISTRIBUTOR {
        bigint id PK
        string business_name
        string county
        int fleet_size
        bool is_approved
    }
    VENDOR {
        bigint id PK
        string business_name
        string county
        decimal credit_limit_kes
        decimal outstanding_balance_kes
        bool is_verified
    }
    CYLINDER {
        bigint id PK
        string serial_number
        uuid qr_code
        bigint brand_id FK
        string size
        string status
        bool is_active
    }
    CYLINDER_MOVEMENT {
        bigint id PK
        bigint cylinder_id FK
        string movement_type
        datetime scanned_at
    }
    CYLINDER_SAFETY_INSPECTION {
        bigint id PK
        bigint cylinder_id FK
        string result
        datetime inspected_at
    }
    CYLINDER_INVENTORY {
        bigint id PK
        bigint brand_id FK
        string cylinder_size
        string cylinder_status
        int count
    }
    INVENTORY_TRANSFER {
        bigint id PK
        string transfer_number
        string transfer_type
        string status
        bigint order_id FK
    }
    INVENTORY_TRANSFER_ITEM {
        bigint id PK
        bigint transfer_id FK
        bigint brand_id FK
        string cylinder_size
        string cylinder_status
        int quantity
    }
    ORDER {
        bigint id PK
        string order_number
        bigint vendor_id FK
        bigint distributor_id FK
        string status
        string payment_status
        decimal total_amount_kes
    }
    ORDER_ITEM {
        bigint id PK
        bigint order_id FK
        bigint brand_id FK
        string cylinder_size
        int quantity
        decimal unit_price_kes
    }
    PAYMENT {
        bigint id PK
        string transaction_id
        bigint order_id FK
        string method
        string status
        decimal amount_kes
    }
    VEHICLE {
        bigint id PK
        bigint distributor_id FK
        string plate_number
        int cylinder_capacity
    }
    DELIVERY_ROUTE {
        bigint id PK
        string route_number
        bigint distributor_id FK
        bigint vehicle_id FK
        date route_date
        string status
    }
    ROUTE_STOP {
        bigint id PK
        bigint route_id FK
        bigint vendor_id FK
        bigint order_id FK
        int stop_order
        string status
    }
    NOTIFICATION {
        bigint id PK
        string severity
        string title
        bool is_read
    }
```

The diagram reflects the implemented Django models. It is still
conceptual at the relationship level; the production schema normalizes
event types, statuses and permissions rather than treating the
abbreviated attributes above as a complete database design.

### Essential distinctions

-   **Owner:** the brand that owns the cylinder
    (`Cylinder.brand`).
-   **Holder:** the plant, distributor or vendor currently accountable
    for the cylinder. Exactly one of `current_plant`,
    `current_distributor` or `current_vendor` may be set, enforced by a
    database check constraint.
-   **Batch stock:** `CylinderInventory` rows track counts per holder,
    brand, size and full/empty status. Exactly one holder is set per row.
-   **Location:** city / county fields plus optional latitude and
    longitude on plants, distributors and vendors. There is no PostGIS
    geometry column yet.
-   **Filling authority:** `BrandPlantAuthorization` links a brand to an
    authorized plant, with per-size capacity in
    `PlantCapacityAllocation`.
-   **Commercial authority:** `BrandDistributor` records the
    brand-distributor agreement, territory, credit limit and monthly
    target.
-   **Individual identity:** `Cylinder.serial_number` (unique) plus
    `Cylinder.qr_code` (UUID, unique). There is no replaceable seal
    identity yet.
-   **Organization:** `UserMembership.organization` is a free-text label,
    not a tenant foreign key. Tenant-style data isolation is currently
    enforced in application code, not by a shared `Organization` table.

A cylinder's owner must not be inferred from its current holder, and a
vendor's relationship with one brand must not prevent it from serving
other brands.

## 6. Core operational workflows

### 6.1 Tracking modes and cylinder registration

The platform supports three maturity levels. Level 1 is the MVP
primitive; Level 2 exists in the data model and API but is not the
primary UI flow; Level 3 is target.

-   **Level 1 --- Aggregate batch tracking (implemented):** counts by
    brand, size, full/empty status and holder, recorded through
    `InventoryTransfer` and reflected in `CylinderInventory`. No claim of
    individual traceability.
-   **Level 2 --- Individually identified (implemented, Phase 2 UI):**
    a `Cylinder` row with a permanent serial and QR UUID, plus
    `CylinderMovement` audit rows. `registerCylinder` and
    `recordCylinderMovement` are marked deprecated in favor of batch
    transfers until the QR module is promoted.
-   **Level 3 --- Refill-authenticated (target):** permanent cylinder
    identity plus a replaceable, tamper-evident seal and verified refill
    events.

``` mermaid
flowchart TD
    A["Brand or plant starts tracking stock"] --> B{"Individual serials available?"}
    B -->|No| C["Record batch InventoryTransfer<br/>brand x size x full/empty counts"]
    C --> D["CylinderInventory updated for source and destination"]
    B -->|Yes| E["Register Cylinder<br/>serial + QR UUID"]
    E --> F["CylinderMovement audit rows"]
    D --> G["Reconciliation and reporting"]
    F --> G
```

Migration from aggregate stock to individual registration should be
gradual and reconciled. Aggregate inventory must never be presented as
individually tracked cylinders.

### 6.2 Refill and safety inspection

The filling plant is the operational source of refill and inspection
records. In the current implementation there is no separate refill-event
or seal service: inspections are stored as `CylinderSafetyInspection`
rows, and cylinder movements are recorded as batch inventory transfers
or per-cylinder movement rows.

``` mermaid
sequenceDiagram
    participant Op as Plant Operator
    participant App as Plant Workspace / PWA
    participant API as GraphQL API
    participant Ledger as Cylinder and Inspection Tables
    participant Inv as Inventory Ledger

    Op->>App: Scan or select cylinder
    App->>API: scanCylinder / recordSafetyInspection
    API->>Ledger: Write inspection and movement records
    Op->>App: Confirm refill batch
    App->>API: recordInventoryTransfer (plant to distributor)
    API->>Inv: Atomically adjust CylinderInventory
    API-->>App: Transfer confirmed
```

Implemented inspection fields include the inspection result
(`pass`, `fail`, `conditional`), inspector, plant, timestamp, notes and
checklist flags for valve, body, weight, markings and expiry. A
five-year re-qualification interval is defined in the model.

**Target:** a dedicated refill authorization and event service, a
replaceable seal lifecycle (`SealIssued`, `SealActivated`, `SealRetired`,
`SealCompromised`) and a plant-side refill decision flow as described in
the original proposal. The system must not treat a QR scan as proof of
physical filling, product quality, correct weight or cylinder safety.

### 6.3 Cylinder movement and exchange

Every movement is represented as a record with a source, destination,
actor and time. The primary MVP record is `InventoryTransfer`, which
carries one or more `InventoryTransferItem` rows (brand, size, status,
quantity) and optionally links to an `Order`.

Implemented transfer types:

-   `plant_to_distributor`
-   `distributor_to_vendor`
-   `vendor_sale` (vendor to consumer)
-   `consumer_return`
-   `vendor_to_distributor`
-   `distributor_to_plant`

The transfer model defines `pending`, `confirmed` and `cancelled`
statuses (new transfers default to confirmed), and the service layer
adjusts `CylinderInventory` atomically for the source and destination
holders. A cancellation or reversal mutation is not implemented yet.
Per-cylinder `CylinderMovement` rows remain available for the QR path
with movement types for each handoff.

``` mermaid
flowchart LR
    P["Authorized filling plant"] -->|Dispatch| D["Distributor"]
    D -->|Supply| R["Vendor / retailer"]
    R -->|Issue / exchange| C["Customer"]
    C -->|Return empty| R
    R -->|Return / transfer| D
    D -->|Return / transfer| P
    P -->|Inspect / refill / retire| P
```

The system should detect missing, duplicated, reversed or
unacknowledged transfers. Today, transfer status and inventory
constraints provide the foundation; automated anomaly detection is a
target capability.

### 6.4 Order-to-delivery workflow

``` mermaid
flowchart TD
    A["Vendor creates order"] --> B["Order status: pending"]
    B --> C["Distributor accepts / assigns<br/>status: confirmed or assigned"]
    C --> D["Optimise routes for date<br/>nearest-neighbour + haversine"]
    D --> E["Route stops and vehicle assigned"]
    E --> F["Dispatch<br/>status: in_transit"]
    F --> G["Stop completed and delivery recorded"]
    G --> H["Order status: delivered"]
    H --> I["Inventory transfer and payment reconciliation"]
```

Implemented order statuses are `pending`, `confirmed`, `assigned`,
`in_transit`, `delivered` and `cancelled`. Payment status is derived as
`unpaid`, `partial` or `paid` from completed `Payment` rows.

The order, cylinder movement, delivery and financial records are linked
but remain separate domain concepts. A completed delivery does not
automatically mean payment has settled. Digital proof of delivery and
signature capture are target capabilities; the current model records
route-stop completion and actual delivered / collected quantities.

## 7. Anti-illegal-refilling and fraud intelligence

CylinderControl should provide traceability and investigation support,
not claim that software alone prevents illegal refilling.

### 7.1 Implemented safeguards

-   Unique cylinder serial numbers and unique QR UUIDs.
-   A database constraint that allows at most one current holder per
    cylinder.
-   Append-oriented `CylinderMovement` and
    `CylinderSafetyInspection` records.
-   A transfer status field (`pending`, `confirmed`, `cancelled`) and
    atomic inventory updates.
-   Unique inventory rows per holder, brand, size and status.
-   Unique order line per brand and size, with derived totals.
-   Payment rows linked to orders and derived payment status.

### 7.2 Target detection rules

None of the following rules are implemented as automated detection yet.
They depend on per-cylinder refill events and seal identities.

| Signal | Example detection | Recommended response |
| --- | --- | --- |
| Unauthorized refill | Refill event submitted by a plant not authorized for that brand / cylinder arrangement | Block or hold transaction where online; otherwise queue for review |
| Retired seal reused | Scan of a seal already retired or compromised | Flag and investigate |
| Duplicate identity | Same cylinder / seal scanned at conflicting locations or impossible times | Risk alert; account for offline sync and clock drift |
| Missing custody event | Cylinder appears at a new custodian without a recorded transfer | Reconciliation task |
| Unusual refill frequency | Refill interval outside a configurable expected range | Risk alert, not automatic proof of wrongdoing |
| Unexpected stock movement | Ledger count differs from physical count or dispatch / receipt records | Inventory investigation |
| Repeated failed scans | Many failures for a seal or cylinder identity | Security review |

Alerts should include evidence, confidence / severity, affected records,
responsible organization and recommended next action. An alert is an
investigative lead, not a legal finding.

### 7.3 Target investigation workflow

``` mermaid
stateDiagram-v2
    [*] --> Detected
    Detected --> Triage
    Triage --> FalsePositive: Explained / benign
    Triage --> Assigned: Investigation required
    Assigned --> EvidenceGathering
    EvidenceGathering --> Escalated: Regulatory / brand escalation
    EvidenceGathering --> Resolved: Issue explained or corrected
    Escalated --> Resolved: Outcome recorded
    FalsePositive --> [*]
    Resolved --> [*]
```

Preserve original events and append corrections or reversals. Do not
silently overwrite transaction history.

## 8. Security and data governance

The platform serves competing brands and independent distributors.
Isolation and relationship-based authorization are core product
requirements.

### 8.1 Implemented authentication and access model

-   **Tokens:** `graphql-jwt` issues JWTs. The Next.js BFF stores the
    token in an httpOnly cookie (`lpgintel.token`) and attaches it as an
    `Authorization` header when calling Django. The GraphQL endpoint is
    CSRF-exempt because browser sessions do not authenticate it
    directly.
-   **Sign-in methods:** username / password (`login`), Google Identity
    (`googleAuth`) and click-based demo accounts (`demoLogin`, only when
    `DEMO_MODE` is enabled).
-   **Membership:** `UserMembership` grants a role and organization
    label. A user may hold multiple roles; the frontend exposes only the
    granted workspaces.
-   **Route protection:** Next.js middleware redirects unauthenticated
    dashboard paths, and workspace layouts enforce the role for the
    path. This is convenience, not the security boundary.
-   **API authorization:** resolvers require authentication where
    needed and perform object-level checks. For example, routing
    mutations verify that the caller owns the distributor or is staff.
-   **Demo isolation:** demo and live modes use separate data providers,
    storage prefixes and credentials. A repository check
    (`npm run check:isolation`) guards against accidental data sharing.

### 8.2 Current limitations

-   Tenant-style isolation is enforced per resolver, not by a shared
    tenant model or database policy. Coverage should be audited and
    tested as the API grows.
-   Realtime access uses scoped RLS: anon SELECT is revoked, and
    `authenticated` policies match `vendor_id`, `distributor_id`,
    `is_staff` and `app_roles` claims. Django now mints these Supabase
    JWTs, the BFF delivers them, and the frontend calls
    `supabase.realtime.setAuth` before subscribing. Vendor and
    notification screens subscribe live; distributor, customer and
    dashboard screens still refetch manually.
-   There is no MFA, policy engine, field-level access control or
    sensitive-read audit log yet.
-   The platform does not currently run behind a CDN or WAF.
-   Frontend operational data wiring is incomplete. The vendor PWA is
    wired to live GraphQL reads and order creation; scanner actions and
    M-Pesa initiation remain previews. Distributor, customer and
    dashboard experiences still render `LiveNotConnected` in live mode.
-   Authorization coverage is inconsistent. Most domain resolvers check
    authentication, but distributor and vendor listing queries and their
    registration mutations currently have no auth check. This surface
    must be reviewed and tested before production.

### 8.3 Data classification (target policy)

| Data class | Examples | Default access |
| --- | --- | --- |
| Organization-private | Commercial terms, customer lists, margins, credit and internal reports | Owning organization and explicitly authorized parties |
| Shared operational | Required order, transfer, refill and delivery data | Parties to the transaction / relationship |
| Cylinder identity | Registered identity, owner, status and authorized history | Based on role, asset relationship and legitimate purpose |
| Regulatory | Required compliance records and investigation evidence | Specifically authorized regulator users |
| Aggregated intelligence | Market trends and anonymized / aggregated statistics | Contractual entitlement and privacy controls |
| Platform operations | Billing, tenant health, security and support metadata | LPG Intelligence internal roles |

Cross-brand visibility must not mean unrestricted cross-brand access.
ComplianceDesk must use purpose-specific scopes, field-level
restrictions where needed, and complete access logs. Regulatory access
should be agreed with the relevant authority and grounded in applicable
law and data-sharing arrangements.

### 8.4 Security controls

Implemented today:

-   Server-side authorization on most GraphQL resolvers and in Next.js
    middleware. Coverage is inconsistent; see section 8.2.
-   Password validators, CORS allow-list, XSS and content-type
    protections, clickjacking denial.
-   Secrets supplied through environment variables and Supabase Vault
    for scheduled functions.
-   Demo / live data separation and an isolation check in the frontend
    scripts.

Target controls:

-   Strong authentication with MFA for privileged roles.
-   Scoped PostgreSQL row-level security on every tenant-owned table.
-   Encryption in transit and at rest, with documented key rotation.
-   Rate limiting and abuse monitoring.
-   Audit trails for sensitive reads and all critical writes.
-   Retention and deletion policies aligned with legal obligations.
-   Backup, restore and disaster-recovery testing.
-   Independent security testing before production rollout.

## 9. Application and service boundaries

A modular monolith is the implemented architecture: one Django
deployable with clear domain apps, shared transactions and a single
GraphQL schema. Extract services only when scale, team ownership,
reliability or integration needs justify the operational complexity.

| Django app | Owns | Key GraphQL surface |
| --- | --- | --- |
| `core` | Users, memberships, roles, demo accounts | `me`, `login`, `googleAuth`, `demoLogin`, `demoAccounts` |
| `brands` | Brand master, prices, brand-distributor and brand-plant authorizations, capacity allocation | `brand`, `allBrands`, `createBrand`, `setBrandPrice`, `authorizeDistributor`, `authorizePlant` |
| `plants` | Filling plants and per-size capacity | `fillingPlant`, `allFillingPlants`, `createFillingPlant`, `setPlantCapacity` |
| `distributors` | Distributor profiles | `distributor`, `allDistributors`, `registerDistributor` |
| `vendors` | Retailer (vendor) profiles and credit | `vendor`, `allVendors`, `registerVendor` |
| `cylinders` | Cylinder identity, movements, safety inspections, inventory and batch transfers | `cylinder`, `cylinderBySerial`, `cylinderByQr`, `allCylinders`, `cylinderMovements`, `recordInventoryTransfer`, `scanCylinder`, `recordSafetyInspection`, `processBatch`, deprecated per-cylinder mutations |
| `orders` | Vendor orders, lines and fulfillment state | `order`, `ordersByVendor`, `ordersByDistributor`, `createOrder`, `updateOrderStatus` |
| `payments` | Payment recording and M-Pesa references | `payment`, `paymentsByOrder`, `recordPayment` |
| `routing` | Vehicles, routes, stops and optimisation | `vehicle`, `vehicles`, `createVehicle`, `optimiseRoutes`, `updateRouteStatus`, `updateStopStatus` |
| `notifications` | Ops notifications and digest output | `notifications`, `markNotificationRead` |
| ` lpgintelligence` | Settings, URL routing, schema composition | N/A |

### API conventions

-   A single endpoint: `POST /graphql/` (GraphiQL available when
    `GRAPHIQL` is enabled). There is no REST resource API and no Apollo
    Federation gateway in this repository.
-   Domain schemas are composed in `backend/ lpgintelligence/schema.py`. The demo
    schema is inserted only when `DEMO_MODE` is true.
-   Queries and mutations are camelCase in GraphQL and snake_case in
    Python, following Graphene conventions.
-   Most operational queries and mutations check JWT authentication;
    distributor and vendor registration and listing currently do not and
    need review. The current public surface is otherwise small.
-   The frontend Apollo client and BFF proxy serve authentication and the
    vendor PWA's live reads and order creation. Other operational screens
    still use demo fixtures; the notification query and component exist
    but are not mounted.
-   Schema evolution is additive. A formal deprecation and versioning
    policy, partner webhooks and public QR verification endpoints are
    target capabilities.

## 10. Data architecture and event model

### 10.1 Transactional database

Supabase PostgreSQL is the primary system of record, configured through
`DATABASE_URL` (pooled connection, port 6543). If `DATABASE_URL` is
unset, the backend falls back to discrete `DB_*` settings (local
PostgreSQL) and then SQLite for zero-config development.

Core data groups:

-   Identity and memberships.
-   Brand / distributor / vendor / plant relationships and
    authorizations.
-   Cylinder master, movements and safety inspections.
-   Batch inventory transfers and denormalized inventory balances.
-   Orders, order lines and fulfillment status.
-   Payments and M-Pesa references.
-   Vehicles, delivery routes and route stops.
-   Notifications.
-   Django auth, sessions and admin records.

Identity conventions:

-   Django primary keys default to `BigAutoField`.
-   `Cylinder.qr_code` is a UUID and `serial_number` is unique.
-   Business identifiers (`transfer_number`, `order_number`,
    `transaction_id`, `route_number`) are generated unique strings.
-   Timestamps are stored in UTC (`USE_TZ=True`) and displayed in
    `Africa/Nairobi`.

`CylinderInventory` is a deliberate denormalization: one row per
holder, brand, size and full/empty status, with check constraints and
atomic updates in the service layer. This keeps dashboard reads O(1)
instead of counting millions of cylinder rows.

### 10.2 Supabase Realtime

Supabase Realtime publishes changes on the operational tables intended
for dashboard and PWA live updates:

-   `orders`, `order_items`, `payments`
-   `inventory_transfers`, `inventory_transfer_items`
-   `cylinder_inventory`
-   `delivery_routes`, `route_stops`
-   `notifications`

`supabase/migrations/001_realtime.sql` publishes these tables, sets
`REPLICA IDENTITY FULL`, enables RLS and applies scoped policies. The
`anon` role has no access; `authenticated` clients see only rows matching
their `vendor_id`, `distributor_id`, `is_staff` and `app_roles` JWT
claims. Realtime clients therefore need a Supabase-signed JWT, not just
the anon key.

The bridge is implemented:

1. `core.auth.issue_supabase_token()` signs a short-lived HS256 JWT with
   the Supabase project secret, resolving the user's vendor/distributor
   profile and membership roles into RLS claims.
2. The `realtimeToken` GraphQL query exposes it to authenticated callers.
3. The Next.js `/api/realtime-token` BFF route exchanges the httpOnly
   Django cookie for it, so the signing secret never reaches the browser.
4. `useRealtimeRefresh` calls `supabase.realtime.setAuth(token)`, then
   subscribes to `postgres_changes` and refetches Apollo queries. It
   re-mints the token every 45 minutes.

The vendor PWA (`VendorLiveGate`) and `NotificationsCard` now mount the
helper. Set `SUPABASE_JWT_SECRET` on Django to enable it; when blank the
`realtimeToken` field returns null and screens silently fall back to
manual refresh. Remaining role screens will adopt the same helper as
their live data wiring lands.

### 10.3 Background jobs

There are no in-process workers. Scheduled and asynchronous work runs on
Supabase:

-   `pg_cron` job `nightly-ops-digest` runs at 02:30 UTC (05:30 EAT)
    and calls the `daily-digest` Edge Function through `pg_net`.
-   `daily-digest` computes missing or overdue cylinders, unpaid orders
    and due routes, then inserts `notifications` rows.
-   `mpesa-callback` receives Safaricom Daraja callbacks, finds the order
    by `AccountReference`, inserts a `payments` row and recomputes the
    order payment status. It is idempotent on `CheckoutRequestID`.
-   Supabase Vault stores the project URL and anon key used by
    `pg_cron`; the functions use the service-role key server-side.

### 10.4 Event model

Business events are currently implicit in database rows and GraphQL
mutations. There is no event bus, transactional outbox or published
domain-event contract.

**Target:** publish important events through a transactional outbox so
database commits and event publication cannot drift apart. Candidate
events include cylinder registration, custody transfer, inventory
movement, refill completion, seal lifecycle changes, order and delivery
transitions, and compliance alerts. Consumers must be idempotent.

### 10.5 Ledger and correction strategy

For stock, cylinder custody and refill history, retain an
append-oriented event history. Current balances and current status are
projections derived from accepted records.

`CylinderMovement` and `CylinderSafetyInspection` rows are append-only.
The transfer model includes a status field, but no cancellation or
compensating-transfer mutation is implemented yet.
**Target:** explicit reversal / correction events with reason, actor and
reference to the original event, not silent edits to historical
quantities.

## 11. Offline-first plant and field workflows

Connectivity may be unreliable at filling plants, depots and retailer
locations.

**Implemented today:** in demo mode, the vendor and distributor
applications are installable PWAs with service workers and web manifests
(`/vendor/install`, `/distributor/install`). The service worker supports
app-shell caching. In live mode, these layouts render a not-connected
state. No operational API mutations are wired from the screens yet;
demo interactions update local UI state only. There is no durable
offline action queue, conflict resolution or deferred synchronization.

**Target:** the mobile / field applications should support:

1.  Local encrypted storage for the minimum operational data required.
2.  A durable local queue of actions created offline.
3.  Unique client-generated event IDs and idempotency keys.
4.  Device identity and operator attribution.
5.  Local timestamps plus server receipt timestamps.
6.  Explicit pending, accepted, rejected and conflict states.
7.  Retry with backoff and safe duplicate handling.
8.  Supervisor review for conflicts or high-risk actions.

Offline mode cannot guarantee live authorization. For high-risk
operations, define whether the organization is allowed to proceed under
a controlled offline policy, must hold the cylinder, or requires
supervisor approval. The UI must clearly communicate the status and
never label an un-synchronized action as centrally verified.

## 12. Integrations

| Integration | Status | Notes |
| --- | --- | --- |
| M-Pesa Daraja | Callback ingestion implemented | `mpesa-callback` Edge Function; STK initiation is not in this repository |
| Manual / cash payments | Implemented | `recordPayment` mutation; order payment status is derived automatically |
| Google Identity | Implemented | `googleAuth` mutation; client IDs configured on both frontend and backend |
| Supabase services | Implemented | Database, Realtime (scoped RLS), pg_cron, Edge Functions, Storage, Vault |
| Maps / routing | Heuristic implemented | Nearest-neighbour plus haversine; Google Maps Distance Matrix is planned |
| SMS / email / messaging | Target | Notifications are in-app only today |
| ERP / POS systems | Target | Adapters and webhooks not implemented |
| Regulatory systems | Target | EPRA access is a workspace shell, not a system integration |

The integration gateway should eventually support:

-   Brand ERP and cylinder-management systems.
-   Distributor inventory and accounting software.
-   Retail POS systems.
-   Filling plant systems and scanners.
-   Payment providers.
-   SMS, email and messaging providers.
-   Geocoding, maps and route optimization.
-   Approved regulatory systems.

Integration design requirements:

-   Per-organization credentials and scopes.
-   Signed webhooks and replay protection.
-   API versioning and documented schemas.
-   Idempotency and retry policies.
-   Dead-letter handling and operational dashboards.
-   Data mapping and reconciliation reports.
-   Clear ownership of source-of-truth fields.
-   Consent, legal basis and contractual controls for shared data.

Do not assume every partner will allow real-time access. Support
scheduled imports, batch reconciliation and manual assisted onboarding
where necessary.

## 13. Deployment and technology direction

| Layer | Implemented technology | Responsibility |
| --- | --- | --- |
| Web applications | Next.js 14 App Router, React 18, TypeScript, Tailwind CSS, Apollo Client | Public site, authentication, live vendor PWA reads and order creation, and demo-data UI for the remaining roles |
| Frontend data layer | Demo fixtures plus a vendor live adapter | Demo mode uses fixtures; the vendor PWA overlays GraphQL data; other live screens show not-connected |
| Mobile / field | Installable PWAs with service workers and web manifests | Live vendor reads and ordering; demo distributor UI; preview scanning and install flows |
| Backend | Django 6, Graphene-Django, graphql-jwt, WhiteNoise | Domain logic, authorization, GraphQL API, static files |
| Database | Supabase PostgreSQL (pooled connection); local Postgres / SQLite fallback | Transactional system of record |
| Realtime | Supabase Realtime | Publications + scoped RLS; Django-signed JWTs via BFF; vendor + notifications screens subscribe live |
| Background processing | Supabase `pg_cron` and Edge Functions (Deno) | Digest, callbacks and scheduled work |
| Cache | Django local-memory cache | Lightweight caching only (no Redis) |
| File storage | WhiteNoise for Django static; Supabase Storage (required in production) for media/uploads | Production static and uploads |
| Payments | M-Pesa callback plus manual / cash entry | Payment recording |
| Routing | Haversine heuristic (Google Maps planned) | Route planning baseline |
| Observability | Django console logging (centralized stack planned) | Development visibility (production stack planned) |
| Deployment | Docker Compose with `web`, `frontend` and optional local `db` | Single-server baseline |

Supabase provides managed PostgreSQL and selected supporting services,
but Django remains the authority for business rules and privileged
operations. Avoid relying on client-side access to bypass the backend's
domain authorization.

### Deployment topology

``` mermaid
flowchart TB
    USERS["Users and partner systems"] --> NEXT["Next.js application<br/>server rendering and BFF routes"]
    NEXT --> API["Django API<br/>Gunicorn workers"]
    NEXT --> SUPA["Supabase services"]
    API --> DB[("Supabase PostgreSQL")]
    API --> FILES[("Static and media files")]
    SUPA --> RT[("Realtime")]
    SUPA --> CRON["pg_cron"]
    CRON --> FN["Edge Functions"]
    FN --> DB
    FN --> MPESA["M-Pesa Daraja"]
    API --> OBS["Console logs<br/>centralized logging target"]
    DB --> BACKUP["Supabase backups<br/>recovery testing target"]
```

Start with the modular monolith and a separately deployed frontend.
Keep database migrations, secrets, backups and environment configuration
under controlled deployment practices. Separate development, staging and
production environments. A CDN / WAF, a transactional outbox and a
warehouse are target additions.

### Testing and quality

-   Backend: `pytest` with `pytest-django` and `pytest-cov`; test
    modules live alongside each Django app.
-   Frontend: `npm run lint`, `npm run typecheck` and
    `npm run check:isolation` (demo / live separation guard).
-   No CI workflows are configured in the repository at this time.

## 14. Operating modes: demo and live

The frontend exposes two explicit modes. There is no hidden third state
where the interface appears live but is populated with demo fixtures.

-   **Live mode (default):** authenticated production shell. Sign-in,
    session lookup and route protection call the live GraphQL API. The
    vendor PWA loads its profile, inventory, orders, payments, brands and
    cylinders from live GraphQL and can place orders. Distributor, customer and workspace
    layouts still render `LiveNotConnected` and never fall back to
    sample data.
-   **Demo mode (opt-in):** deterministic fictional data for previews,
    training and usability testing. Demo mode is enabled with
    `APP_MODE=demo` or by entering through `/demo`; the backend enables
    demo accounts and the `demoLogin` mutation only when `DEMO_MODE` is
    true. Demo mode populates every screen; the vendor PWA also has live
    data in live mode.

Isolation rules:

-   Separate data providers (`frontend/src/lib/data/demo-provider.ts` vs
    `live-provider.ts`), storage prefixes and credentials.
-   Demo mode displays a persistent indicator and uses fictional people,
    organizations, phone numbers, transaction references and cylinder
    identifiers.
-   Demo actions never contact real users or payment providers.
-   Demo state can be reset without affecting live data.
-   `npm run check:isolation` verifies the separation.

## 15. Commercial and entitlement architecture

Product access should eventually be controlled by subscription
entitlements, not hard-coded assumptions in the frontend.

**Implemented today:** brand `commission_rate`, per-size `BrandPrice`
rows, `BrandDistributor` credit limits and targets, and vendor credit
limits / outstanding balances. There are no plans, subscriptions,
invoices or entitlement checks.

Target entitlements:

-   Brand plan: CylinderControl, brand dashboard, cylinder and seal
    quotas, refill / movement analytics, integrations.
-   Distributor plan: DistributorOS users, locations, order volumes,
    route tools, reconciliation and integrations.
-   Retailer: free RetailConnect account with appropriate usage limits
    and optional paid capabilities only if validated.
-   Regulator: contracted ComplianceDesk scope, authorized organizations
    / regions, reporting and audit access.
-   Plant: licensed plant access, scanning devices, operators and
    offline capabilities.

A brand-sponsored distributor subscription should be represented as a
payer / beneficiary relationship. The distributor remains an independent
tenant and controls its own operational data, while the sponsoring brand
receives only the agreed visibility.

Prices such as the proposed \$49--\$399 per month for distributors and
\$15K--\$120K annual regulator contracts are commercial hypotheses to
validate, not established market rates or committed revenue.

## 16. Delivery roadmap

### Phase 1 --- Foundation (implemented baseline)

Implemented:

-   Django models and GraphQL schema for brands, plants, distributors,
    vendors, cylinders, orders, payments, routing and notifications.
-   JWT, Google and demo authentication with role memberships.
-   Demo-data UI for the vendor and distributor PWAs, the customer
    preview and five role workspaces.
-   Batch inventory transfers with denormalized inventory balances.
-   Orders, order lines, payments and M-Pesa callback ingestion.
-   Route optimisation heuristic and route / stop tracking.
-   Supabase Realtime, nightly digest and Edge Functions.
-   Scoped RLS policies for Realtime with vendor, distributor and admin JWT claims.
-   WhiteNoise static serving and a Supabase Storage adapter for media/uploads.
-   Demo / live mode separation and isolation checks.
-   Vendor PWA live reads for profile, inventory, orders, payments,
    brands and cylinders, plus live order creation.

Still open in the foundation:

-   Wire the distributor, customer and dashboard screens to the GraphQL
    API and replace their live not-connected state with authoritative
    data.
-   Extend Realtime subscriptions and the notifications UI to the
    distributor, customer and dashboard screens.
-   Per-cylinder QR tracking promoted from deprecated mutations to a
    first-class workflow.
-   Deploy cloud Edge Functions and set Vault secrets for the nightly digest.
-   Automated test coverage for tenant-style authorization boundaries.
-   Production observability, backups and deployment hardening.

**Exit criteria:** a pilot brand and selected distributors can register
stock, reconcile movements and operate a multi-brand inventory workflow
with role isolation tested.

### Phase 2 --- Refill and distribution operations

-   Filling Plant App refill queue and authorization decisions.
-   Replaceable tamper-evident seal lifecycle.
-   Dedicated refill event capture.
-   Digital proof of delivery and signature capture.
-   Offline synchronization and conflict handling.
-   Google Maps distance and traffic-aware routing.
-   SMS / email / WhatsApp notifications.

**Exit criteria:** a cylinder can be traced through a pilot workflow
from authorized refill through distributor, vendor and customer issue /
return, with gaps clearly identified.

### Phase 3 --- Security, investigations and compliance pilot

-   Duplicate scan and retired-seal detection.
-   Unauthorized refill and missing-custody alerts.
-   Investigation workflow and case management.
-   Brand compliance dashboards.
-   Controlled regulator access pilot.
-   Regulatory reporting requirements and data-sharing agreements.

**Exit criteria:** alerts are explainable, investigated and auditable;
access policies are approved by participating stakeholders.

### Phase 4 --- Ecosystem expansion and intelligence

-   Additional brand and distributor integrations.
-   White-label experiences.
-   Secure NFC / RFID options where justified.
-   Advanced operational analytics and a warehouse.
-   Aggregated market intelligence.
-   Partner APIs and validated risk indicators.
-   Commercial expansion to insurers, lenders and other approved users.

**Exit criteria:** multiple independent brands and distribution networks
can participate without exposing one another's confidential data.

## 17. Key architecture decisions and open questions

| Topic | Current decision | Still needs validation |
| --- | --- | --- |
| API style | Single GraphQL endpoint (Graphene-Django) | Versioning, public partner API and webhook contracts |
| Backend | Django modular monolith | Hosting and scaling configuration |
| Data store | Supabase PostgreSQL; no PostGIS yet | Capacity planning, geospatial approach and workload tests |
| Background work | Supabase `pg_cron` and Edge Functions | When to introduce a durable queue or outbox |
| Cache | Django local memory | Whether Redis is needed for throttling or shared state |
| Cylinder identity | Serial plus QR UUID; batch transfers first | Tag supplier, durability and field pilot |
| Refill source | Plant inspection and transfer records | Plant operating procedures and refill event integration |
| Security seals | Not implemented | Seal specification, anti-counterfeit threat model and lifecycle |
| Multi-brand access | Role memberships and resolver checks | Commercial agreements and data-sharing rules |
| Tenant isolation | Application-level checks; scoped Realtime RLS with Django-minted Supabase JWTs | Shared organization model |
| Regulatory access | EPRA workspace shell | EPRA requirements, legal basis and procurement |
| Offline operation | PWA shell only | Permitted offline actions and conflict policy |
| Analytics | Operational GraphQL reads | Data quality, aggregation and monetization |
| Mobile delivery | Responsive PWA | Device mix, scanning and offline constraints |
| Billing / entitlements | Not implemented | Plan packaging and entitlement enforcement |

## 18. Success measures

Track adoption and data quality, not only software activity.

**Adoption**

-   Active brands, distributors, vendors and filling plants.
-   Percentage of pilot stock represented in the platform.
-   Weekly active operational users.
-   Distributor and vendor order volume.

**Traceability**

-   Percentage of cylinders individually identified.
-   Percentage of refill events recorded by authorized plants.
-   Percentage of transfers acknowledged by both parties.
-   Unreconciled stock and custody records.
-   Seal issuance, retirement and verification rates (target).

**Operations**

-   Order-to-dispatch and order-to-delivery times.
-   Delivery completion rates.
-   Full / empty reconciliation accuracy.
-   Inventory discrepancy rates.

**Security and compliance**

-   Duplicate / compromised seal alerts (target).
-   Unauthorized refill attempts detected (target).
-   Alert investigation and resolution times.
-   False-positive rate.
-   Audit completeness and access-policy violations.

Instrumentation for most of these measures is not yet built; the demo
dashboards expose sample operational counts and status summaries only.

## 19. Final proposition

LPG Intelligence should be built as the shared digital operating and
intelligence layer for the LPG industry.

-   **DistributorOS** drives practical adoption through everyday
    distribution operations.
-   **CylinderControl** creates the cylinder identity and traceability
    network that differentiates the platform.
-   **Filling Plant App** establishes refill events at their operational
    source.
-   **RetailConnect** brings retailers into the network with minimal
    adoption friction.
-   **ComplianceDesk** provides governed regulatory visibility and
    investigation support.
-   **Data & Intelligence** turns verified, permissioned activity into
    future industry insight.

The repository already delivers the backend operating baseline: a
shared GraphQL API, batch inventory and order workflows, M-Pesa payment
ingestion, routing and notifications. The frontend delivers the public
site, authentication, demo/live separation, a complete demo-data UI for
every role plus live GraphQL reads and order creation for the vendor
PWA. Wiring the remaining role screens to live data is the immediate
next step. The strategic advantage comes from extending these workflows
through shared infrastructure while preserving the independence and
commercial confidentiality of every participating organization.

**Positioning:** LPG distribution. Better connected.

**Product ambition:** The connected operating and intelligence
infrastructure for the LPG industry.
