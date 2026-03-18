# LPGDel - Multi-Sided LPG Distribution Coordination Platform

## Project Overview

LPGDel is a comprehensive multi-sided logistics and coordination platform designed to revolutionize LPG (Liquified Petroleum Gas) distribution across East Africa, starting with Kenya. The platform connects and coordinates the entire LPG value chain through intelligent automation and real-time visibility.

### Ecosystem Players Connected

1. **LPG Brands** - Rubis, Total, Shell/Vivo, OLA, Proto Energy, Stabex
2. **Filling Plants** - LPG refilling and processing facilities
3. **Distributors** - Transportation and logistics companies
4. **Distributor Depots** - Storage and sorting facilities
5. **Vendors (Retailers)** - Last-mile retail outlets
6. **Consumers** - End customers (future feature)

### Market Context & Compliance

**Target Market**: East African LPG distribution ecosystem
- **Kenya Focus**: Implementation of Brand Cylinder Recirculation Model (BCRM)
- **Market Size**: $2.8B+ LPG market in East Africa, growing at 8.5% annually
- **Platform Strategy**: Acts as coordination layer, not replacement of existing players
- **Regulatory Compliance**: Ensures adherence to BCRM regulations and safety standards

## Critical Industry Problems Addressed

### Operational Inefficiencies
- **Multi-Brand Vendor Complexity**: Vendors manage multiple LPG brands with separate processes
- **Redundant Delivery Routes**: Multiple distributors visiting same locations inefficiently
- **Poor Route Optimization**: Distributors lack data-driven route planning tools
- **Manual Cylinder Tracking**: Error-prone manual processes for 2M+ cylinders in circulation
- **Fragmented Plant Coordination**: Poor communication between distributors and filling plants

### Financial & Market Challenges
- **Informal Credit Dependencies**: Vendors rely on distributor credit without formal systems
- **Small Brand Disadvantage**: Emerging LPG brands struggle with logistics coordination
- **Payment Inefficiencies**: Cash-heavy transactions with limited digital payment options
- **Working Capital Issues**: Poor inventory visibility leading to stockouts and overstocking

### Compliance & Safety Risks
- **BCRM Compliance Gaps**: Manual processes struggle with cylinder recirculation requirements
- **Safety Protocol Enforcement**: Inconsistent safety checks and documentation
- **Regulatory Reporting**: Difficulty generating required compliance reports

## MVP Technical Architecture

### Backend (Current Implementation)
- **API Layer**: Single Django project exposing a unified GraphQL schema (Graphene)
- **Domain Modules**: Django apps for Brands, Cylinders, Orders, Payments (and others as needed) all contribute types and resolvers to the same schema
- **Database**: PostgreSQL + Redis (cache/sessions)
- **Background Tasks**: Celery + Redis (for async operations)
- **Authentication**: JWT tokens with GraphQL context
- **File Handling**: Local file storage (upgrade to cloud later)
- **Note**: Earlier designs considered Apollo Gateway and separate Django GraphQL services per domain, but the current codebase uses a single Django backend and unified schema.

### Frontend Applications
- **Vendor Mobile App**: React Native (iOS/Android)
- **Distributor Mobile App**: React Native with GPS tracking
- **Web Dashboard**: Next.js (single dashboard for all user types)
- **Admin Panel**: Django Admin (for initial management)

### MVP Infrastructure (Simplified)
- **Deployment**: Docker Compose (single server)
- **Gateway**: Apollo Gateway on port 4000
- **Services**: Individual GraphQL services on ports 4001-4004
- **Database**: PostgreSQL + Redis (both containerized)
- **Web Server**: Nginx (reverse proxy)
- **SSL**: Let's Encrypt (free certificates)
- **Monitoring**: GraphQL metrics + basic error tracking

### Essential Integrations
- **Payments**: M-Pesa API (primary), cash recording
- **Messaging**: WhatsApp Business API (notifications)
- **Maps**: Google Maps API (route optimization)
- **QR Codes**: Built-in Python libraries
- **Mobile Push**: Firebase Cloud Messaging

## Main Actors & MVP Features

### 1. LPG Brands
**Examples**: Rubis, Total, Shell/Vivo, OLA, Proto Energy, Stabex

**Responsibilities**:
- Own LPG cylinders
- Authorize filling plants
- Approve distributors

**MVP Features**:
- Basic brand management
- Cylinder inventory tracking
- Distributor performance metrics
- Simple compliance reporting

### 2. Filling Plants
**Functions**: Receive empties, refill LPG, dispatch full cylinders

**MVP Features**:
- Basic capacity tracking
- Refill batch recording
- Safety check logging
- Transaction recording

### 3. Distributors
**Functions**: Deliver full cylinders, collect empties, transport to plants

**MVP Features**:
- **Mobile App**: GPS tracking and route navigation
- **Delivery Scheduling**: Coordinated pickup and delivery planning
- **Route Optimization**: Basic geographic clustering
- **Order Management**: Multi-brand order coordination
- **Payment Tracking**: M-Pesa and cash transaction recording
- **Vehicle/Depot Inventory**: Cylinder stock management
- **WhatsApp Integration**: Order notifications and updates

### 4. Distributor Depots
**Functions**: Store cylinders, sort by brand, manage dispatches

**MVP Features**:
- Basic inventory tracking
- Cylinder status management
- Simple dispatch logging

### 5. Vendors (Retailers)
**Functions**: Sell to consumers, request refills, return empties

**MVP Features**:
- Mobile app for orders
- Basic inventory tracking
- Delivery status updates
- M-Pesa payments
- Simple credit tracking

## Core MVP Modules

### 1. Cylinder Tracking (MVP)
**Identification**: QR codes (simple, cost-effective)
**Technology**: Phone camera scanning
**Data Stored**:
- Cylinder ID (QR code)
- Brand
- Size (6kg, 13kg, etc.)
- Current status (full/empty/in-transit)
- Location (vendor/depot/plant)
- Last refill date

**Lifecycle**: Plant → Distributor → Vendor → Consumer → Return

### 2. Vendor Order Management (MVP)
**Process**: Simple order placement via mobile app
**Data**: Vendor ID, Brand, Cylinder size, Quantity, Preferred delivery date
**Aggregation**: Orders grouped by region and brand

### 3. Basic Route Optimization (MVP)
**Approach**: Simple geographic clustering
**Tools**: Google Maps Distance Matrix API
**Goal**: Reduce delivery trips by grouping nearby orders
**Algorithm**: Basic nearest-neighbor routing (advanced optimization in Phase 2)

### 4. Multi-Brand Support (MVP)
**Capability**: Single truck carries multiple brand cylinders
**Tracking**: Maintain brand separation and individual tracking
**Recording**: Log deliveries by brand for accurate billing

### 5. Payment Module (MVP)
**Vendor → Distributor**: M-Pesa integration, cash recording
**Distributor → Plant**: Cash tracking, simple invoicing
**Components**: Refill price + delivery fee
**Wallet**: Basic digital wallet (Phase 2 feature)

### 6. Basic Notifications (MVP)
**Channels**: WhatsApp Business API, mobile push notifications
**Events**: Order confirmed, delivery scheduled, payment received
**WhatsApp Features**: 
- Order confirmations via WhatsApp
- Delivery status updates
- Payment confirmations
- Route updates for distributors

### 7. Simple Analytics (MVP)
**Dashboards**: Basic Django admin interface
**Metrics**: Order volumes, delivery times, payment status
**Reports**: Simple PDF generation for compliance

## MVP Database Schema

**Core Models**:
- `Brand` (Rubis, Total, etc.)
- `Cylinder` (individual cylinders with QR codes)
- `FillingPlant` (refill locations)
- `Distributor` (logistics companies)
- `Vendor` (retail shops)
- `Order` (refill requests)
- `Delivery` (transportation records)
- `Payment` (transaction tracking)

**Relationships**:
- Brand → Cylinders (one-to-many)
- Distributor → Deliveries (one-to-many)
- Vendor → Orders (one-to-many)
- Order → Payment (one-to-one)

## Key Performance Indicators

### Operational Metrics
- **Cylinder Turnaround Time**: Target <48 hours from empty to full delivery
- **Delivery Cost per Cylinder**: Optimize to <$2 per cylinder delivered
- **Vendor Refill Frequency**: Track average days between vendor orders
- **Distributor Fleet Utilization**: Target >75% vehicle capacity utilization
- **Cylinder Loss Rate**: Maintain <0.5% cylinder loss/damage rate
- **Route Efficiency**: Reduce average delivery distance by 30%

### Business Metrics
- **Platform GMV**: Gross Merchandise Value processed monthly
- **Active Vendors**: Monthly active vendor count and growth rate
- **Transaction Volume**: Number of cylinder movements tracked
- **Payment Digital Adoption**: % of transactions via digital payments
- **Customer Satisfaction**: NPS scores from vendors and distributors
- **Platform Revenue**: Service fees and commission structure performance

### Technical Metrics
- **API Response Time**: <200ms for 95% of requests
- **System Uptime**: Target 99.5% availability
- **Mobile App Performance**: <3s load time, <5% crash rate
- **Data Accuracy**: >99% accuracy in cylinder tracking
## MVP Priority

### Phase 1: Foundation (Q1-Q2 2026)
1. **Vendor Ordering**: Mobile app for order placement
2. **Distributor Scheduling**: Basic delivery coordination
3. **Cylinder Tracking**: QR code scanning and database
4. **Payment Recording**: M-Pesa integration + cash tracking
5. **Basic Analytics**: Simple Django admin dashboards

### Phase 2: Optimization (Q3 2026)
6. **Route Optimization**: Geographic clustering algorithms
7. **Vendor Wallet**: Digital wallet for payments
8. **Plant Coordination**: Refill scheduling system
9. **Enhanced Mobile App**: Offline support, better UX
10. **Business Intelligence**: Advanced analytics and reporting

### Phase 3: Scale & Credit (Q4 2026)
11. **Credit Financing**: BNPL and formal lending
12. **Multi-region**: Uganda and Tanzania expansion
13. **IoT Integration**: Smart cylinder sensors
14. **Consumer App**: Direct-to-consumer ordering
15. **Advanced ML**: Demand forecasting and optimization

## Development Guidelines

### MVP Focus Areas
- **GraphQL Federation**: Microservices with federated schemas
- **Mobile-First**: Vendor and distributor apps are primary interfaces
- **Reliable Payments**: M-Pesa integration must be bulletproof
- **Data Accuracy**: Cylinder tracking is foundation for everything
- **Regulatory Compliance**: BCRM requirements from day one
- **Schema Governance**: Maintain backward compatibility in federated schemas

### Code Quality
- **Test Coverage**: 80%+ for payment and tracking modules
- **GraphQL**: Type-safe schemas with proper federation directives
- **Security**: Secure GraphQL endpoints, proper authentication
- **Performance**: <200ms GraphQL query response times
- **Documentation**: Clear GraphQL schema documentation
- **Monitoring**: GraphQL-specific metrics and error tracking

## Strategic Vision & Goals

### Primary Objectives
1. **Operational Excellence**: Reduce distributor trips by 40% through intelligent route optimization
2. **Digital Transformation**: Achieve 95%+ accuracy in cylinder tracking via QR/RFID technology
3. **Supply Chain Coordination**: Optimize filling plant capacity utilization to 80%+
4. **Financial Inclusion**: Enable 100% digital payment adoption for vendor transactions
5. **Ecosystem Growth**: Facilitate access to formal credit and financial services

### Scale & Expansion Strategy

#### Phase 1: Kenya Foundation (6 months)
- Deploy in Nairobi and Mombasa markets
- Onboard 3 major brands (Rubis, Total, Shell/Vivo)
- Connect 200+ vendors and 20+ distributors
- Achieve 1,000+ daily cylinder movements

#### Phase 2: Kenya Scale (12 months)
- Expand to all major Kenyan cities
- Onboard all major LPG brands
- Support 1,500+ vendors and 100+ distributors
- Process 10,000+ daily transactions

#### Phase 3: East Africa Expansion (18-24 months)
- Launch in Uganda and Tanzania
- Adapt to local regulations and payment systems
- Scale to 5,000+ vendors across the region
- Enable cross-border cylinder circulation

### Economic Impact Goals
- **Cost Reduction**: 25% reduction in overall distribution costs
- **Revenue Growth**: Enable 30% revenue increase for participating vendors
- **Financial Access**: Provide credit access to 50% of platform vendors
- **Market Efficiency**: Reduce cylinder idle time from 7 days to 2 days
- **Safety Improvement**: 90% reduction in cylinder-related safety incidents