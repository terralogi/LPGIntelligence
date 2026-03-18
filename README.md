# 🔥 LPGDel - Multi-Sided LPG Distribution Coordination Platform

[![License: MIT](https://img.shields.io/badge/License-MIT-yellow.svg)](https://opensource.org/licenses/MIT)
[![Build Status](https://img.shields.io/badge/build-passing-brightgreen.svg)](#)
[![Version](https://img.shields.io/badge/version-2.0.0-blue.svg)](#)
[![Market Focus](https://img.shields.io/badge/market-East_Africa-orange.svg)](#)
[![BCRM Compliant](https://img.shields.io/badge/BCRM-compliant-green.svg)](#)

> **Connecting the entire LPG value chain through intelligent coordination and multi-sided marketplace dynamics**

LPGDel is the central coordination platform for LPG distribution across East Africa, connecting brands, filling plants, distributors, and vendors through smart automation, real-time cylinder tracking, and integrated financial services. Starting with Kenya's Brand Cylinder Recirculation Model (BCRM), we're building the digital backbone for efficient, compliant, and profitable LPG distribution.

## 🌍 Market Overview

### East African LPG Market Opportunity
- **Regional Market Size**: $2.8B+ LPG market growing at 8.5% annually
- **Kenya Focus**: 2M+ cylinders in active circulation across major brands
- **Target Brands**: Rubis, Total, Shell/Vivo, OLA, Proto Energy, Stabex
- **Distribution Network**: 100+ distributors serving 3,000+ retail vendors
- **Regulatory Environment**: BCRM compliance requirements driving digitization

### Multi-Sided Platform Problems Solved

#### For LPG Brands
- **Cylinder Circulation Visibility**: Real-time tracking of brand assets
- **Distributor Performance**: Data-driven distributor management
- **Market Intelligence**: Consumer demand patterns and market penetration
- **Compliance Reporting**: Automated BCRM compliance documentation

#### For Distributors
- **Route Optimization**: AI-powered delivery route planning
- **Multi-Brand Coordination**: Efficient handling of multiple brand cylinders
- **Demand Forecasting**: Predictive analytics for inventory planning
- **Payment Digitization**: Integrated mobile money and digital payments

#### For Vendors (Retailers)
- **Simplified Ordering**: Single platform for all LPG brand orders
- **Inventory Management**: Real-time stock tracking and reorder alerts
- **Credit Access**: Formal credit facilities replacing informal lending
- **Delivery Tracking**: Live updates on cylinder delivery status

## 🚀 Platform Architecture

### 🎯 Multi-Sided Coordination Engine

#### Cylinder Lifecycle Management
- **QR Code Tracking**: Every cylinder uniquely identified and tracked
- **BCRM Compliance**: Automated brand cylinder recirculation monitoring
- **Lifecycle Visibility**: Plant → Distributor → Vendor → Consumer → Return cycle
- **Safety Protocols**: Automated refill date and safety check enforcement

#### Intelligent Logistics Coordination
- **Multi-Brand Route Optimization**: Deliver multiple brands in single trips
- **Demand Aggregation**: Cluster vendor orders by geography and timing
- **Filling Plant Scheduling**: Coordinate empty cylinder returns and refills
- **Fleet Utilization**: Optimize distributor vehicle capacity and routes

### 🏢 Stakeholder Portals

#### 🏷️ LPG Brand Management Console
- **Cylinder Asset Tracking**: Real-time visibility of brand cylinder locations
- **Distributor Network Analytics**: Performance metrics and KPI dashboards
- **Market Intelligence**: Sales patterns, vendor performance, demand forecasting
- **Compliance Reporting**: Automated BCRM and regulatory report generation

#### 🏭 Filling Plant Operations
- **Refill Batch Management**: Coordinate cylinder processing and quality checks
- **Capacity Planning**: Optimize plant utilization based on distributor schedules
- **Safety Documentation**: Digital safety checks and compliance tracking
- **Inventory Management**: Track empty/full cylinder stocks by brand

#### 🚛 Distributor Coordination Hub
- **Multi-Brand Order Management**: Consolidated view of vendor orders across brands
- **Route Optimization Engine**: AI-powered delivery planning and scheduling
- **Depot Inventory Tracking**: Real-time cylinder stock management by brand
- **Performance Analytics**: Delivery efficiency, cost per cylinder, vendor satisfaction

#### 📱 Distributor Mobile App
- **Real-Time Location Tracking**: GPS tracking for delivery vehicles and routes
- **Route Navigation**: Turn-by-turn directions with optimized delivery sequences
- **Digital Proof of Delivery**: Photo capture and digital signatures
- **Inventory Management**: Scan QR codes to update cylinder status on-the-go
- **WhatsApp Integration**: Receive orders and updates via WhatsApp Business API
- **Offline Capability**: Core functions work without internet connectivity

#### 🏪 Vendor (Retailer) Mobile App
- **Universal Ordering**: Order from any brand through single interface
- **Inventory Management**: Track cylinder stock levels and sales patterns
- **Delivery Tracking**: Real-time updates on cylinder delivery status
- **Digital Payments**: M-Pesa, Airtel Money, and bank payment integration
- **Credit Management**: Access to formal credit facilities and payment history

### EPRA 
- **Dashboard**: To view complience and irregularities

### 💱 MVP Financial Services

#### Simple Digital Payments
- **M-Pesa Integration**: Primary payment method for Kenya
- **Cash Recording**: Track cash transactions digitally
- **Basic Invoicing**: Simple PDF invoice generation
- **Payment Status**: Track paid/pending transactions

#### Future Credit Services (Phase 2)
- **Vendor Credit Scoring**: Based on transaction history
- **BNPL Integration**: Formal credit replacing distributor lending
- **Payment Terms**: Flexible schedules for vendors

## 🏗️ MVP Technical Stack

### Simple Architecture
```
┌───────────────┐    ┌────────────────────┐
│ Vendor Mobile  │    │   Web Dashboard   │
│ (React Native) │    │     (Next.js)     │
└───────┬───────┘    └─────────┬──────────┘
       │                         │
       └───────────────────────┘
                    │
┌───────────────────▼────────────────────────────────────────────────────┐
│              Django Backend + Graphene-Django                          │
│       Unified GraphQL Endpoint: /graphql/                             │
├───────────────────────────────────────────────────────────────────────┤
│  brands/ │ cylinders/ │ orders/ │ payments/ │ vendors/ │ distributors/│
│  (module)│  (module)  │(module) │  (module) │ (module) │   (module)   │
├───────────────────────────────────────────────────────────────────────┤
│             Celery Worker + Redis Queue                               │
├─────────────────────────────────┬─────────────────────────────────────┤
│        PostgreSQL Database      │         Redis Cache                 │
└─────────────────────────────────┴─────────────────────────────────────┘
```

### MVP Technology Stack
- **Backend**: Django + Graphene-Django (Modular Monolith with unified GraphQL schema)
- **GraphQL**: Single endpoint — all domain schemas composed in `lpgdel/schema.py`
- **Modules**: brands, cylinders, orders, payments, vendors, distributors, plants
- **Database**: PostgreSQL (shared) + Redis (cache/sessions)
- **Frontend**: Next.js (web dashboard), React Native (mobile apps)
- **Mobile Apps**: React Native for Vendor app & Distributor app
- **Deployment**: Docker Compose (single server)
- **Payments**: M-Pesa API integration
- **Maps**: Google Maps API for route optimization
- **Notifications**: WhatsApp Business API for messaging
- **Monitoring**: Django logging + GraphQL error tracking

## 📊 Expected Business Impact

### Operational Efficiency Improvements
- **40% Reduction** in distributor delivery trips through route optimization
- **30% Cost Savings** in overall distribution expenses for brands
- **48-hour Turnaround** from empty cylinder to full delivery (vs 7-day average)
- **75% Fleet Utilization** improvement for distributor vehicles
- **25% Revenue Increase** for vendors through better stock availability

### Market Transformation Goals
- **Digital Payment Adoption**: 90% of transactions via mobile money within 12 months
- **Credit Access**: Provide formal credit to 500+ vendors in first year
- **BCRM Compliance**: 100% automated compliance reporting for participating brands
- **Cylinder Loss Reduction**: <0.5% loss rate through digital tracking
- **Safety Improvements**: 90% reduction in cylinder-related incidents

### Platform Growth Targets

#### Year 1 (Kenya Focus)
- **3 Major Brands**: Rubis, Total, Shell/Vivo onboarded
- **200+ Vendors**: Active on platform across Nairobi and Mombasa
- **50+ Distributors**: Integrated with platform logistics
- **10,000+ Monthly** cylinder movements tracked
- **$500K+ Monthly GMV**: Gross merchandise value processed

#### Year 2-3 (East Africa Expansion)
- **All Major Brands**: Complete brand coverage in Kenya
- **1,500+ Vendors**: Expanded across major Kenyan cities
- **Uganda & Tanzania**: Platform launched in new markets
- **100,000+ Monthly** transactions processed
- **$5M+ Monthly GMV**: Regional market leadership

## 🛠️ MVP Development Setup

### Prerequisites (Simplified)
```bash
# Required software
Python >= 3.9 (for Django GraphQL services)
Node.js >= 18 (for Apollo Gateway only)
PostgreSQL >= 12
Redis >= 6
Docker & Docker Compose
```

### Quick Start
```bash
# Clone repository
git clone https://github.com/yourusername/LPGDel.git
cd LPGDel

# Backend setup (Django GraphQL Federation)
cd backend
pip install -r requirements.txt  # Install Python dependencies
cd gateway && npm install && cd .. # Install Node.js dependencies for Gateway

# Frontend setup
cd ../frontend && npm install
cd ../vendor_app && npm install
cd ../distributor_app && npm install

# Environment setup
cd ../backend
cp .env.example .env
# Edit .env with your settings

# Database setup
python manage.py migrate
python manage.py create_sample_data

# Start with Docker Compose (Recommended)
cd .. && docker-compose up -d

# Or start manually
cd backend
python manage.py runserver  # Django GraphQL API
cd gateway && npm run dev    # Apollo Federation Gateway
cd ../../frontend && npm run dev   # Web dashboard
cd ../vendor_app && npm start      # Vendor mobile app
cd ../distributor_app && npm start # Distributor mobile app
```

### MVP Environment Configuration
```env
# Database
DATABASE_URL=postgresql://user:pass@localhost:5432/lpgdel
REDIS_URL=redis://localhost:6379/0

# GraphQL Federation
APOLLO_GATEWAY_PORT=4000
BRANDS_SERVICE_PORT=4001
CYLINDERS_SERVICE_PORT=4002
ORDERS_SERVICE_PORT=4003
PAYMENTS_SERVICE_PORT=4004

# Essential APIs
MPESA_CONSUMER_KEY=your_mpesa_key
MPESA_CONSUMER_SECRET=your_mpesa_secret
GOOGLE_MAPS_API_KEY=your_maps_key
WHATSAPP_BUSINESS_TOKEN=your_whatsapp_token
WHATSAPP_PHONE_NUMBER_ID=your_phone_number_id

# Security
JWT_SECRET=your-jwt-secret
GRAPHQL_INTROSPECTION=true  # Disable in production
GRAPHQL_PLAYGROUND=true     # Disable in production

# Settings
NODE_ENV=development
ALLOWED_ORIGINS=http://localhost:3000,http://127.0.0.1:3000
```

### Simple Docker Deployment
```yaml
# docker-compose.yml (MVP GraphQL Federation)
version: '3.8'
services:
  gateway:
    build: ./gateway
    ports:
      - "4000:4000"
    environment:
      - DATABASE_URL=postgresql://postgres:password@db:5432/lpgdel
      - REDIS_URL=redis://redis:6379/0
    depends_on:
      - db
      - redis
      - brands-service
      - cylinders-service
      - orders-service
      - payments-service
  
  brands-service:
    build: ./services/brands
    environment:
      - DATABASE_URL=postgresql://postgres:password@db:5432/lpgdel
      - PORT=4001
  
  cylinders-service:
    build: ./services/cylinders
    environment:
      - DATABASE_URL=postgresql://postgres:password@db:5432/lpgdel
      - PORT=4002
  
  orders-service:
    build: ./services/orders
    environment:
      - DATABASE_URL=postgresql://postgres:password@db:5432/lpgdel
      - PORT=4003
  
  payments-service:
    build: ./services/payments
    environment:
      - DATABASE_URL=postgresql://postgres:password@db:5432/lpgdel
      - MPESA_CONSUMER_KEY=${MPESA_CONSUMER_KEY}
      - PORT=4004
  
  db:
    image: postgres:14
    environment:
      POSTGRES_DB: lpgdel
      POSTGRES_USER: postgres
      POSTGRES_PASSWORD: password
    volumes:
      - postgres_data:/var/lib/postgresql/data
  
  redis:
    image: redis:7-alpine
    volumes:
      - redis_data:/data

volumes:
  postgres_data:
  redis_data:
```

## 🔄 MVP Roadmap

### Phase 1: Foundation (Q1-Q2 2026) ✅
- [x] Django API with cylinder tracking
- [x] QR code scanning system
- [x] Basic vendor mobile app (React Native)
- [x] M-Pesa payment integration
- [ ] Distributor web portal
- [ ] Simple route optimization
- [ ] Basic analytics dashboard

### Phase 2: Optimization (Q3 2026)
- [ ] Enhanced route optimization with Google Maps
- [ ] Vendor digital wallet
- [ ] Filling plant coordination module
- [ ] Offline mobile app support
- [ ] WhatsApp Business API integration
- [ ] Advanced analytics and reporting

### Phase 3: Scale (Q4 2026 - Q1 2027)
- [ ] Credit scoring and BNPL features
- [ ] Uganda and Tanzania expansion
- [ ] IoT sensor integration (smart cylinders)
- [ ] Consumer-facing mobile app
- [ ] Machine learning demand forecasting
- [ ] Cross-border operations support

## 🤝 Contributing Guidelines

### Development Process
```bash
# Feature development
git checkout -b feature/your-feature

# Testing requirements
pytest tests/ --cov=80             # Django services tests
npm test                         # Apollo Gateway tests
npm run test:integration         # Federation integration tests
npm run test:mobile             # React Native tests
flake8 . --max-line-length=88   # Python linting
pylint services/                 # Python code quality

# BCRM compliance check
python manage.py check_bcrm_compliance

# GraphQL schema validation
npm run validate:schema

# Mobile app testing
npx react-native run-android    # Test on Android
npx react-native run-ios        # Test on iOS
```

### MVP Development Standards
- **Mobile-First**: All features must work on mobile
- **GraphQL Schema**: Strongly typed GraphQL schemas with federation
- **Offline Support**: Core features work without internet
- **Payment Security**: PCI DSS compliance for M-Pesa
- **BCRM Compliance**: All cylinder tracking meets regulatory requirements
- **Performance**: <3 second mobile app load times, <200ms GraphQL queries
- **Error Handling**: Graceful degradation for network issues
- **Schema Governance**: Federated schema compatibility and versioning

## 📞 Support & Resources

### Documentation
- **API Documentation**: [graphql.lpgdel.com](https://graphql.lpgdel.com) (GraphQL Playground)
- **Schema Documentation**: [schema.lpgdel.com](https://schema.lpgdel.com) (Federation Schema)
- **Integration Guides**: [docs.lpgdel.com](https://docs.lpgdel.com)
- **BCRM Compliance**: [compliance.lpgdel.com](https://compliance.lpgdel.com)
- **Mobile App Guides**: [mobile.lpgdel.com](https://mobile.lpgdel.com)

### Business Enquiries
- **Brand Partnerships**: brands@lpgdel.com
- **Distributor Onboarding**: distributors@lpgdel.com
- **Vendor Support**: vendors@lpgdel.com
- **Technical Integration**: integration@lpgdel.com

### Community & Support
- **GitHub Issues**: [github.com/lpgdel/platform/issues](https://github.com/lpgdel/platform/issues)
- **Developer Forum**: [forum.lpgdel.com](https://forum.lpgdel.com)
- **WhatsApp Support**: +254-XXX-XXX-XXX (Vendors)
- **Email Support**: support@lpgdel.com

---

**🌍 Built for East Africa** | **🔥 Powering Efficient LPG Distribution** | **💱 Enabling Financial Inclusion**

*LPGDel is committed to transforming energy access across East Africa through technology, making LPG distribution more efficient, transparent, and financially inclusive for all stakeholders.*