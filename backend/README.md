# LPGDel Backend

GraphQL Federation backend for LPGDel - East Africa's LPG distribution coordination platform.

## 🏗️ Architecture

This backend follows **Clean Architecture** with a **Modular Monolith** approach.

### Three-Layer Architecture

```
┌─────────────────────────────────────────────┐
│    GraphQL Layer (Presentation)              │
│  Unified endpoint combining all subgraphs    │
│      http://localhost:8000/graphql/          │
└──────────────────┬──────────────────────────┘
                   │
┌──────────────────▼──────────────────────────┐
│      Business Logic Layer (Services)         │
│  BrandService, CylinderService, etc.        │
│  Validation, Business Rules, Orchestration   │
└──────────────────┬──────────────────────────┘
                   │
┌──────────────────▼──────────────────────────┐
│         Data Layer (Django Models)           │
│  brands/, cylinders/, orders/, payments/    │
│        PostgreSQL Database                   │
└─────────────────────────────────────────────┘
```

### Key Technologies

- **Backend Framework**: Django 4.2+
- **GraphQL**: Graphene-Django (Python)
- **Architecture**: Modular Monolith (can migrate to microservices later)
- **Database**: Supabase Postgres (primary; `DATABASE_URL`, pooled port 6543)
- **Background Tasks**: Supabase pg_cron + Edge Functions (no Celery/Redis)
- **Payments**: M-Pesa API Integration

## 📁 Project Structure

```
backend/
├── brands/              # Brand models (DB layer)
├── cylinders/           # Cylinder models (DB layer)
├── orders/              # Order models (DB layer)
├── payments/            # Payment models (DB layer)
│
├── services/            # Business logic (Service layer)
│   ├── brands/
│   ├── cylinders/
│   ├── orders/
│   └── payments/
│
├── graphql/             # GraphQL API (Presentation layer)
│   ├── subgraphs/      # Modular schemas
│   │   ├── brands/     # Brands module
│   │   ├── cylinders/  # Cylinders module
│   │   ├── orders/     # Orders module
│   │   └── payments/   # Payments module
│   ├── gateway/        # Apollo Gateway (for future microservices)
│   └── shared/         # Shared utilities
│
├── shared/              # Cross-cutting concerns
├── core/                # Core utilities
├── notifications/       # Notification service
└── lpgdel/             # Django project settings
    └── schema.py       # Unified GraphQL schema
```

See [ARCHITECTURE.md](ARCHITECTURE.md) for detailed documentation.

## 🚀 Quick Start

### Prerequisites

- Python 3.12+
- A Supabase project (primary database) — or Docker for the local Postgres fallback

### Installation

```bash
# 1. Create virtual environment
python -m venv venv
source venv/bin/activate

# 2. Install dependencies
pip install -r requirements.txt

# 3. Set up database — paste your Supabase pooled connection string
cp .env.example .env
# Edit .env: set DATABASE_URL (Dashboard → Project Settings → Database)

# 4. Run migrations
python manage.py migrate

# 5. Create superuser
python manage.py createsuperuser

# 6. Seed the cylinder brand catalogue used by public onboarding
python manage.py seed_catalogue --admin-username <your-superuser>

# 7. Start server
python manage.py runserver
```

Access at:
- **GraphQL API**: http://localhost:8000/graphql/
- **Admin Panel**: http://localhost:8000/admin/

See [QUICKSTART.md](QUICKSTART.md) for detailed setup and development guide.

## 📊 Current Status

### ✅ Implemented

- **Brands Module**
  - ✅ Models: Brand, FillingPlant, Distributor, BrandDistributor, PlantAuthorization
  - ✅ Services: BrandService, PlantService, DistributorService
  - ✅ GraphQL: Complete subgraph with queries and mutations
  - ✅ Federation: Apollo Gateway configuration

### 🚧 In Progress

- **Cylinders Module**: Models and services pending
- **Orders Module**: Models and services pending
- **Unified Schema**: All domain schemas combined in a single GraphQL endpoint
- **Authentication**: JWT auth with username/password and Google Identity Services
  ID-token verification. Portal roles are stored in `core.UserMembership` and
  exposed through `me`.
- **Demo accounts**: isolated in `core/demo.py` + `core/demo_accounts.json` and only
  added to the GraphQL schema when `DEMO_MODE=True`. Seed them with
  `python manage.py seed_demo_accounts`. Demo emails use the reserved
  `demo.lpgintel.test` domain and have no usable password unless `DEMO_PASSWORD` is
  explicitly set for local development.
- **Onboarding catalogue**: `python manage.py seed_catalogue` creates or updates
  the canonical cylinder brands and prices used by vendor/customer onboarding.
  Registration creates real accounts; phone verification stays pending until an
  SMS provider is configured, and distributor accounts require staff approval.
- **Driver onboarding**: `registerDriver` creates the driver account; the driver
  then links an approved depot from their profile with `setDriverDepot`.
  Changing depot resets approval, and `approveDriver` lets the depot owner or
  platform staff approve the driver. `myDriver` / `myDriverTransfers` expose the
  driver workspace and movement history; movements use
  `recordInventoryTransfer` for depot↔vendor and depot↔plant handoffs.
- **Vendor depot link**: `setVendorDepot` links a signed-in vendor to an approved
  depot by registration number from the vendor profile.

## 🔌 API Example

### Creating a Brand

```graphql
mutation {
  createBrand(
    name: "Rubis Energy"
    code: "RUB"
    companyName: "Rubis Energy Kenya Ltd"
    licenseNumber: "LPG-2024-001"
    contactPerson: "John Doe"
    email: "info@rubis.co.ke"
    phoneNumber: "+254712345678"
    headquartersAddress: "Industrial Area"
    city: "Nairobi"
  ) {
    brand {
      id
      name
      code
    }
    ok
  }
}
```

### Querying Brands

```graphql
query {
  allBrands(isActive: true) {
    id
    name
    code
    city
    country
  }
}
```

### Recording an Inventory Transfer

```graphql
mutation {
  recordInventoryTransfer(
    transferType: "distributor_to_vendor"
    fromId: "5"
    toId: "12"
    orderId: "42"
    items: [
      { brandId: "1", cylinderSize: "13kg", cylinderStatus: "full", quantity: 10 }
      { brandId: "2", cylinderSize: "6kg", cylinderStatus: "full", quantity: 5 }
    ]
    notes: "Morning delivery"
  ) {
    ok
    transfer {
      transferNumber
      transferType
      items {
        quantity
        cylinderSize
        cylinderStatus
      }
    }
  }
}
```

### Querying Transfer History

```graphql
query {
  inventoryTransfers(
    holderType: "vendor"
    holderId: "12"
    dateFrom: "2026-03-01"
    dateTo: "2026-03-19"
  ) {
    transferNumber
    transferType
    createdAt
    items {
      quantity
      cylinderSize
      cylinderStatus
    }
    order {
      orderNumber
    }
  }
}
```

## 🧪 Testing

```bash
# Run all tests
pytest

# Test specific module
pytest brands/tests.py -q

# HTTP/JWT/GraphQL end-to-end suite: every demo persona plus vendor,
# distributor and admin business flows (real /graphql/ URL + JWT middleware)
pytest core/test_e2e_personas.py -q

# Login → role activities → logout for each actor: brand manager, distributor
# manager, plant operator, EPRA regulator, admin, vendor and anonymous consumer
pytest core/test_e2e_actor_journeys.py -q

# With coverage
pytest --cov=.
```

## 📖 Documentation

- [ARCHITECTURE.md](ARCHITECTURE.md) - Detailed architecture documentation
  (modular monolith)
- [QUICKSTART.md](QUICKSTART.md) - Development setup and workflows
- [API Documentation](http://localhost:8000/graphql/) - GraphQL Playground

## 🔐 Environment Variables

Required environment variables (see `.env.example`):

```
SECRET_KEY=your-secret-key
DEBUG=True
ALLOWED_HOSTS=localhost,127.0.0.1

# Database — Supabase Postgres (primary)
DATABASE_URL=postgresql://postgres.<ref>:<password>@aws-0-<region>.pooler.supabase.com:6543/postgres?sslmode=require

# M-Pesa (for payments service)
MPESA_CONSUMER_KEY=your-key
MPESA_CONSUMER_SECRET=your-secret
MPESA_PASSKEY=your-passkey
```

## 🚢 Deployment

### Development
```bash
python manage.py runserver 4001
```

### Production (Docker)
```bash
docker-compose up -d
```

## 🤝 Contributing

1. Create feature branch: `git checkout -b feature/amazing-feature`
2. Follow clean architecture patterns
3. Add tests for new features
4. Run tests: `python manage.py test`
5. Commit changes: `git commit -m 'Add amazing feature'`
6. Push to branch: `git push origin feature/amazing-feature`
7. Open Pull Request

## 📝 License

MIT License - see [LICENSE](../LICENSE) file

## 📞 Support

- Documentation: [./docs](./docs)
- Issues: [GitHub Issues](https://github.com/lpgdel/lpgdel/issues)
- Email: dev@lpgdel.com

---

Built with ❤️ for East Africa's LPG distribution ecosystem
