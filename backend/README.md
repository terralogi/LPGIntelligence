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
- **Database**: PostgreSQL 14+
- **Cache/Queue**: Redis 6+
- **Background Tasks**: Celery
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

- PostgreSQL 14+
- Redis 6+

### Installation

```bash
# 1. Create virtual environment
python -m venv venv
source venv/bin/activate

# 2. Install dependencies
pip install -r requirements.txt

# 3. Set up database
cp .env.example .env
# Edit .env with your config

# 4. Run migrations
python manage.py migrate

# 5. Create superuser
python manage.py createsuperuser

# 6. Start server
python manage.py runserver
```

Access at:
- **GraphQL API**: http://localhost:8000/graphql/
- **Admin**: http://localhost:8000/admin/graphql
- **Admin**: http://localhost:4001/admin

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
- **PaUnified schema: All combined in single endpointing
- **Authentication**: JWT middleware pending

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
    address: "Industrial Area"
    city: "Nairobi"
    country: "Kenya"
  ) {
    brand {
      id
      name
      code
    }
    success
    message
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

## 🧪 Testing

```bash
# Run all tests
python manage.py test

# Test specific module
python manage.py test brands
python manage.py test services.brands

# With coverage
coverage run --source='.' manage.py test
coverage report
```

## 📖 Documentation

- [ARCHITECTURE.md](ARCHITECTURE.md) - Detailed architecture documentation
- [QUICKSTART.md](QUICKSTART.md) - Development setup and workflows
- [API Documentation](http://localhost:4000/graphql) - GraphQL Playground

## 🔐 Environment Variables

Required environment variables (see `.env.example`):
(modular monolith)
- [QUICKSTART.md](QUICKSTART.md) - Development setup and workflows
- [API Documentation](http://localhost:8000/graphql/
SECRET_KEY=your-secret-key
DEBUG=True
ALLOWED_HOSTS=localhost,127.0.0.1

# Database
DB_NAME=lpgdel
DB_USER=postgres
DB_PASSWORD=your-password
DB_HOST=localhost
DB_PORT=5432

# Redis
REDIS_URL=redis://localhost:6379/0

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
