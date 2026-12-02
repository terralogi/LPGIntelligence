# Issue #1: GraphQL Backend Architecture Implementation

## Implementation Plan

### Phase 1: Foundation Setup (Week 1-2)
- [x] Create Django project structure with proper settings
- [x] Set up four Django apps: brands, cylinders, orders, payments
- [x] Configure PostgreSQL database with proper settings
- [x] Configure Supabase Postgres as primary database (`DATABASE_URL`)
- [x] Remove Redis/Celery — background work moves to Supabase (pg_cron, Edge Functions)
- [x] Set up unified GraphQL schema configuration
- [ ] Set up base Docker configuration for development

### Phase 2: Core Models & Database (Week 2-3)
- [x] Implement Brand service models (Brand, BrandDistributor, FillingPlant)
- [ ] Implement Cylinder service models (Cylinder, CylinderMovement, CylinderRefill, CylinderIssue)
- [ ] Implement Order service models (Order, OrderItem, DeliveryRoute, OrderCylinderAllocation)
- [ ] Implement Payment service models (Payment, Wallet, WalletTransaction, CreditLimit, Invoice)
- [ ] Create and run database migrations
- [ ] Set up proper database indexing for performance

### Phase 3: GraphQL Schema Implementation (Week 3-4)
- [ ] Configure graphene-django for unified GraphQL endpoint
- [ ] Implement Brand service GraphQL schema with types and resolvers
- [ ] Implement Cylinder service GraphQL schema with types and resolvers
- [ ] Implement Order service GraphQL schema with types and resolvers
- [ ] Implement Payment service GraphQL schema with types and resolvers
- [ ] Create unified schema combining all services

### Phase 4: DataLoader Optimization (Week 4-5)
- [ ] Implement DataLoaders for Brand service to prevent N+1 queries
- [ ] Implement DataLoaders for Cylinder service to prevent N+1 queries
- [ ] Implement DataLoaders for Order service to prevent N+1 queries
- [ ] Implement DataLoaders for Payment service to prevent N+1 queries
- [ ] Set up GraphQL context management for DataLoader instances
- [ ] Performance testing and optimization

### Phase 5: Authentication & Security (Week 5)
- [ ] Implement JWT authentication for GraphQL
- [ ] Set up user roles and permissions
- [ ] Add GraphQL query complexity analysis
- [ ] Implement rate limiting for GraphQL endpoints
- [ ] Set up basic security middleware

### Phase 6: Testing & Documentation (Week 6)
- [ ] Write comprehensive unit tests for all models
- [ ] Write GraphQL resolver tests
- [ ] Write DataLoader performance tests
- [ ] Create GraphQL schema documentation
- [ ] Set up test database and fixtures
- [ ] Performance benchmarks and SLA validation

## Success Criteria
- [ ] GraphQL introspection shows complete unified schema
- [ ] DataLoaders prevent N+1 queries (verified in Django Debug Toolbar)
- [ ] API response time <200ms for 95% of queries
- [ ] All tests passing with 80%+ coverage
- [ ] Docker Compose setup working for local development
- [ ] Ready for integration with mobile apps and frontend

## Current Status: Planning Complete
**Next Action**: Start Phase 1 implementation with Django project setup

---

## Implementation Notes

### Architecture Decisions
- **Single GraphQL Endpoint**: `/graphql/` for unified API access
- **No Federation**: Simplified approach with unified schema combining all services
- **DataLoader Pattern**: Batch loading to solve N+1 query problems
- **Service Separation**: Clear boundaries between brands, cylinders, orders, payments
- **Performance First**: Supabase Pooler (port 6543) + proper database indexing from start

### Key Technologies
- **Django 4.2+**: Web framework with excellent ORM
- **graphene-django**: GraphQL integration for Django
- **Supabase Postgres**: Primary database (pooled `DATABASE_URL`, SSL required)
- **Supabase jobs**: pg_cron + Edge Functions replace Celery/Redis
- **pytest**: Testing framework with GraphQL test utilities

### Risk Mitigation
- **Performance**: Early DataLoader implementation and caching strategy
- **Complexity**: Avoid federation complexity, use unified schema approach
- **Scale**: Database indexing and query optimization from start
- **Security**: JWT auth and rate limiting built-in from beginning