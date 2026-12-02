# LPGINTELLIGENCE - Multi-Platform LPG Distribution System

A complete multi-sided LPG distribution coordination platform for Kenya (East Africa).

## Design System

### Brand Colors
- **Primary (Deep Blue):** #1B4578
- **Accent (Flame Orange):** #F7941D
- **Success:** #34A853
- **Warning:** #FBBC04
- **Error:** #EA4335
- **Background:** #F5F7FA

### Typography
- **Font:** Inter (all weights)
- **Mobile-first readability**

### Currency
- Always formatted as: **KES 3,200**

---

## 📱 Platform 1: Vendor PWA App

**Purpose:** For gas shop owners to order, track, and manage LPG inventory

### Screens (9 total)

1. **Onboarding (4-step flow)**
   - Welcome with illustration
   - Phone OTP login (+254)
   - Shop setup (name, GPS location, KRA PIN)
   - Brand selection (Total, Rubis, Shell, K-Gas, etc.)

2. **Home Screen**
   - Greeting with user name
   - Account balance & M-Pesa quick pay
   - Stock cards per brand (Full vs Empty cylinders)
   - Quick actions (New Order, Scan QR, Pickup, Deliveries)
   - Recent activity feed

3. **New Order Flow (4 steps)**
   - Brand selection grid
   - Cylinder selection with steppers (3kg–48kg)
   - Delivery preferences (ASAP, Tomorrow, Schedule)
   - Order summary & confirmation with WhatsApp share

4. **Orders Tab**
   - Tabs: Active / Completed / Cancelled
   - Order cards with status badges and timeline
   - Filterable order list

5. **Order Detail**
   - Status timeline with progress tracking
   - Driver info with call/message buttons
   - Item breakdown with pricing
   - Delivery location
   - Track on map option

6. **QR Scanner**
   - Camera overlay for scanning cylinders
   - Cylinder details display
   - Actions: Mark as Sold / Empty / Damaged

7. **Payments**
   - Balance card with M-Pesa integration
   - Transaction history
   - Payment flow

8. **Inventory**
   - Stock table with filters (Brand, Size)
   - Low stock alerts
   - Summary cards

9. **Profile**
   - Shop information
   - Settings (Notifications, Language toggle EN/SW)
   - Support & Help

---

## 🚚 Platform 2: Distributor PWA App

**Purpose:** For drivers to manage routes and deliveries

### Screens (4 total)

1. **Routes (Primary Screen)**
   - Route summary (stops count, total revenue)
   - Interactive map view with route line
   - List view toggle
   - Delivery checklist per stop:
     - Scan cylinders
     - Take photo
     - Get signature
     - Confirm payment
   - Navigate & Arrived buttons

2. **Orders**
   - Tabs: Incoming / Accepted
   - Incoming orders with Accept/Reject/Reschedule
   - Accepted orders grouped by date

3. **Inventory**
   - Tabs: Truck Stock / Depot Stock
   - Real-time stock levels
   - Scan to update
   - Transfer stock flow

4. **Profile**
   - Driver information
   - Performance stats (deliveries, rating)
   - Earnings dashboard
   - Vehicle information

---

## 🖥️ Platform 3: Web Dashboard

**Purpose:** Desktop-first management portal for different roles

### Layout
- **Left Sidebar:** Role-based navigation
- **Top Bar:** Search, notifications, organization switcher, user menu
- **Main Content:** Data-heavy tables, charts, and dashboards

### Role-Based Dashboards (5 total)

#### 1. Brand Manager Dashboard
- **KPIs:** Revenue, Active Vendors, Cylinders Distributed, Avg Delivery Time
- **Revenue Trend Chart** (6 months)
- **Regional Distribution** (Pie chart - Nairobi, Mombasa, Kisumu, etc.)
- **Cylinder Distribution by Size** (Bar chart)
- **Top Distributors Table** (Performance & Revenue)
- **Interactive Cylinder Tracking Map** (Kenya-wide)

#### 2. Distributor Manager Dashboard
- **Stats:** Active Vehicles, Pending Orders, Total Vendors, Today's Revenue
- **Live Fleet Map** (Real-time driver locations)
- **Tabs:**
  - Fleet Management (vehicle load, status, deliveries)
  - Kanban Order Board (drag & drop)
  - Vendor List (orders, revenue, last order)
  - Payments Dashboard

#### 3. Plant Operator Dashboard
- **Stats:** Daily Capacity, Current Output, Utilization, Pending Inspections
- **Real-time Capacity Chart** (Filled vs Inspected)
- **Weekly Production Overview** (Target vs Actual)
- **Refill Queue Table** (Priority-based)
- **Inspection Tracking** (Pass/Fail/Pending status)

#### 4. EPRA Regulator Dashboard (Read-Only)
- **Compliance Stats:** Monitored Brands, Active Violations, Compliance Rate
- **Violation Trend Chart** (6 months)
- **Violation Types** (Pie chart)
- **Brand Compliance Table** (Scores & violations)
- **Active Violations** (Severity tracking)
- **Export Compliance Reports**

#### 5. Admin Panel
- **System Stats:** Total Users, Active Sessions, System Health
- **Pending Approvals** (Vendor registrations, license renewals)
- **Tabs:**
  - User Management (CRUD operations)
  - Audit Logs (All system actions)
  - System Health (Metrics & monitoring)

---

## 🧩 Reusable Components

### Custom LPGINTELLIGENCE Components
- **StatusBadge** - Color-coded order status
- **MobileHeader** - Consistent mobile header
- **MobileNav** - Bottom navigation for mobile apps
- **OrderCard** - Order display card
- **StockCard** - Brand stock overview
- **QuickAction** - Icon-based action button
- **CylinderStepper** - Quantity selector for cylinders

### UI Components (shadcn/ui based)
- Buttons (Primary, Secondary, Outline, Ghost, Danger)
- Inputs (Text, Number, Phone, OTP)
- Cards
- Tables (Sortable, Filterable)
- Tabs
- Badges
- Dropdowns
- Charts (Recharts integration)

---

## 📐 Design Rules

### Mobile (375px width)
- Touch targets: 44px minimum
- Spacing: 8px grid system
- Card radius: 8px
- Clean shadows for depth
- Icons + labels for low literacy users

### Desktop
- Data-dense layouts
- Scannable tables
- Interactive charts
- Multi-column grids

---

## 🌍 Kenyan Context

### Real Data
- **Brands:** Total Energies, Rubis Energy, Shell, K-Gas, ProGas, Hashi Energy
- **Locations:** Nairobi, Mombasa, Kisumu, Nakuru, Eldoret, Karen, Kilimani, Westlands, Ngong Road
- **Currency:** KES (Kenyan Shillings)
- **Phone Format:** +254 7XX XXX XXX
- **Regulatory:** EPRA (Energy and Petroleum Regulatory Authority)
- **Payment:** M-Pesa integration

### Cylinder Sizes
- 3kg, 6kg, 13kg, 26.5kg, 48kg

---

## 🚀 Navigation

Visit the platform selector at **/** to access:
- Vendor App → `/vendor/onboarding`
- Distributor App → `/distributor/routes`
- Web Dashboard → `/dashboard/brand-manager`

---

## 💡 Key Features

✅ **Mobile-First Design** - Optimized for low-end Android devices
✅ **Multi-Language Support** - English/Swahili toggle
✅ **Low Literacy UX** - Icons + labels, clear visual hierarchy
✅ **Real-time Tracking** - Live fleet maps, order status
✅ **QR Code Integration** - Cylinder tracking and verification
✅ **M-Pesa Payments** - Local payment method integration
✅ **Compliance Monitoring** - EPRA regulatory dashboard
✅ **Role-Based Access** - Different views for different user types
✅ **Responsive Design** - Mobile apps + desktop dashboard
✅ **Data Visualization** - Charts, graphs, maps for insights

---

© 2026 LPGINTELLIGENCE. All rights reserved.
