/**
 * Deterministic demo fixtures for the Kenyan LPG workflows.
 *
 * This module is a demonstration-data source only. Runtime screens access it
 * through `lib/data/demo-provider.ts`; live-provider modules must never import
 * these values. Mock Local Storage keys use the versioned demo namespace.
 */

export type CylinderSize = '3kg' | '6kg' | '13kg' | '26.5kg' | '48kg';
export type OrderStatus =
  | 'draft'
  | 'pending'
  | 'confirmed'
  | 'assigned'
  | 'in_transit'
  | 'delivered'
  | 'cancelled';
export type PaymentStatus = 'unpaid' | 'partial' | 'paid';

export const CYLINDER_SIZES: CylinderSize[] = ['3kg', '6kg', '13kg', '26.5kg', '48kg'];
export const KENYA_LOCATIONS = [
  'Nairobi',
  'Mombasa',
  'Kisumu',
  'Nakuru',
  'Eldoret',
  'Karen',
  'Kilimani',
  'Westlands',
  'Ngong Road',
];

export type Brand = {
  id: string;
  name: string;
  code: string;
  color: string;
  compliance: number;
  prices: Record<CylinderSize, number>;
};

export const brands: Brand[] = [
  {
    id: 'total',
    name: 'Total Energies',
    code: 'TOTAL',
    color: '#EA4335',
    compliance: 98,
    prices: { '3kg': 1100, '6kg': 1900, '13kg': 3200, '26.5kg': 6200, '48kg': 11500 },
  },
  {
    id: 'rubis',
    name: 'Rubis Energy',
    code: 'RUBIS',
    color: '#1B4578',
    compliance: 96,
    prices: { '3kg': 1050, '6kg': 1850, '13kg': 3150, '26.5kg': 6100, '48kg': 11200 },
  },
  {
    id: 'shell',
    name: 'Shell',
    code: 'SHELL',
    color: '#FBBC04',
    compliance: 94,
    prices: { '3kg': 1150, '6kg': 1950, '13kg': 3250, '26.5kg': 6300, '48kg': 11700 },
  },
  {
    id: 'kgas',
    name: 'K-Gas',
    code: 'KGAS',
    color: '#34A853',
    compliance: 91,
    prices: { '3kg': 1000, '6kg': 1800, '13kg': 3050, '26.5kg': 5900, '48kg': 10900 },
  },
  {
    id: 'progas',
    name: 'ProGas',
    code: 'PROGAS',
    color: '#F7941D',
    compliance: 88,
    prices: { '3kg': 1020, '6kg': 1820, '13kg': 3100, '26.5kg': 6000, '48kg': 11000 },
  },
  {
    id: 'hashi',
    name: 'Hashi Energy',
    code: 'HASHI',
    color: '#7C3AED',
    compliance: 85,
    prices: { '3kg': 980, '6kg': 1780, '13kg': 3000, '26.5kg': 5800, '48kg': 10700 },
  },
];

export const brandById = (id: string) => brands.find((b) => b.id === id);

export type StockItem = {
  brandId: string;
  size: CylinderSize;
  full: number;
  empty: number;
  quarantined: number;
};

export const vendorStock: StockItem[] = [
  { brandId: 'total', size: '13kg', full: 24, empty: 8, quarantined: 1 },
  { brandId: 'rubis', size: '13kg', full: 11, empty: 16, quarantined: 0 },
  { brandId: 'shell', size: '6kg', full: 6, empty: 4, quarantined: 0 },
  { brandId: 'kgas', size: '13kg', full: 3, empty: 9, quarantined: 1 },
  { brandId: 'progas', size: '26.5kg', full: 5, empty: 2, quarantined: 0 },
  { brandId: 'hashi', size: '6kg', full: 0, empty: 7, quarantined: 2 },
];

export const vendor = {
  id: 'v-1024',
  name: 'Wanjiku Gas Point',
  owner: 'Mary Wanjiku',
  phone: '0712345678',
  shopType: 'Retail shop',
  location: 'Ngong Road, Nairobi',
  county: 'Nairobi',
  kraPin: 'P051234567X',
  brandsCarried: ['Total Energies', 'Rubis Energy', 'Shell', 'K-Gas'],
  balanceKes: 12400,
  creditLimitKes: 50000,
  rating: 4.8,
};

export type OrderItem = {
  brandId: string;
  size: CylinderSize;
  quantity: number;
  unitPriceKes: number;
};

export type Order = {
  id: string;
  orderNumber: string;
  vendorId: string;
  vendorName: string;
  vendorPhone: string;
  status: OrderStatus;
  paymentStatus: PaymentStatus;
  items: OrderItem[];
  deliveryAddress: string;
  deliveryPreference: 'ASAP' | 'Tomorrow' | 'Scheduled';
  scheduledFor: string;
  createdAt: string;
  driverName?: string;
  driverPhone?: string;
  vehicle?: string;
  timeline: { label: string; at: string; done: boolean }[];
};

const lineTotal = (i: OrderItem) => i.unitPriceKes * i.quantity;
export const orderTotal = (o: Order) => o.items.reduce((sum, i) => sum + lineTotal(i), 0);

export const orders: Order[] = [
  {
    id: 'o-1042',
    orderNumber: 'LPG-2026-1042',
    vendorId: 'v-1024',
    vendorName: 'Wanjiku Gas Point',
    vendorPhone: '0712345678',
    status: 'in_transit',
    paymentStatus: 'paid',
    items: [
      { brandId: 'total', size: '13kg', quantity: 4, unitPriceKes: 3200 },
      { brandId: 'rubis', size: '6kg', quantity: 2, unitPriceKes: 1850 },
    ],
    deliveryAddress: 'Wanjiku Gas Point, Ngong Road, Nairobi',
    deliveryPreference: 'ASAP',
    scheduledFor: '2026-12-02T10:00:00+03:00',
    createdAt: '2026-12-02T06:20:00+03:00',
    driverName: 'Peter Otieno',
    driverPhone: '0722334455',
    vehicle: 'KDJ 482K',
    timeline: [
      { label: 'Order placed', at: '2026-12-02T06:20:00+03:00', done: true },
      { label: 'Confirmed by distributor', at: '2026-12-02T06:31:00+03:00', done: true },
      { label: 'Assigned to driver', at: '2026-12-02T07:05:00+03:00', done: true },
      { label: 'Out for delivery', at: '2026-12-02T07:42:00+03:00', done: true },
      { label: 'Delivered', at: '', done: false },
    ],
  },
  {
    id: 'o-1041',
    orderNumber: 'LPG-2026-1041',
    vendorId: 'v-1024',
    vendorName: 'Wanjiku Gas Point',
    vendorPhone: '0712345678',
    status: 'delivered',
    paymentStatus: 'paid',
    items: [{ brandId: 'kgas', size: '13kg', quantity: 6, unitPriceKes: 3050 }],
    deliveryAddress: 'Wanjiku Gas Point, Ngong Road, Nairobi',
    deliveryPreference: 'Tomorrow',
    scheduledFor: '2026-12-01T09:00:00+03:00',
    createdAt: '2026-11-30T16:10:00+03:00',
    driverName: 'Peter Otieno',
    driverPhone: '0722334455',
    vehicle: 'KDJ 482K',
    timeline: [
      { label: 'Order placed', at: '2026-11-30T16:10:00+03:00', done: true },
      { label: 'Confirmed by distributor', at: '2026-11-30T16:22:00+03:00', done: true },
      { label: 'Assigned to driver', at: '2026-12-01T07:00:00+03:00', done: true },
      { label: 'Out for delivery', at: '2026-12-01T07:30:00+03:00', done: true },
      { label: 'Delivered', at: '2026-12-01T09:14:00+03:00', done: true },
    ],
  },
  {
    id: 'o-1039',
    orderNumber: 'LPG-2026-1039',
    vendorId: 'v-1024',
    vendorName: 'Wanjiku Gas Point',
    vendorPhone: '0712345678',
    status: 'cancelled',
    paymentStatus: 'unpaid',
    items: [{ brandId: 'hashi', size: '6kg', quantity: 10, unitPriceKes: 1780 }],
    deliveryAddress: 'Wanjiku Gas Point, Ngong Road, Nairobi',
    deliveryPreference: 'Scheduled',
    scheduledFor: '2026-11-29T12:00:00+03:00',
    createdAt: '2026-11-28T11:05:00+03:00',
    timeline: [
      { label: 'Order placed', at: '2026-11-28T11:05:00+03:00', done: true },
      { label: 'Cancelled — brand out of stock', at: '2026-11-28T13:40:00+03:00', done: true },
    ],
  },
  {
    id: 'o-1036',
    orderNumber: 'LPG-2026-1036',
    vendorId: 'v-1024',
    vendorName: 'Wanjiku Gas Point',
    vendorPhone: '0712345678',
    status: 'delivered',
    paymentStatus: 'paid',
    items: [
      { brandId: 'total', size: '13kg', quantity: 3, unitPriceKes: 3200 },
      { brandId: 'progas', size: '26.5kg', quantity: 1, unitPriceKes: 6000 },
    ],
    deliveryAddress: 'Wanjiku Gas Point, Ngong Road, Nairobi',
    deliveryPreference: 'ASAP',
    scheduledFor: '2026-11-26T15:00:00+03:00',
    createdAt: '2026-11-26T10:15:00+03:00',
    driverName: 'Grace Kamau',
    driverPhone: '0733445566',
    vehicle: 'KDK 119T',
    timeline: [
      { label: 'Order placed', at: '2026-11-26T10:15:00+03:00', done: true },
      { label: 'Confirmed by distributor', at: '2026-11-26T10:30:00+03:00', done: true },
      { label: 'Assigned to driver', at: '2026-11-26T13:00:00+03:00', done: true },
      { label: 'Out for delivery', at: '2026-11-26T13:30:00+03:00', done: true },
      { label: 'Delivered', at: '2026-11-26T15:05:00+03:00', done: true },
    ],
  },
  {
    id: 'o-1045',
    orderNumber: 'LPG-2026-1045',
    vendorId: 'v-2091',
    vendorName: 'Kilimani Gas Mart',
    vendorPhone: '0723456789',
    status: 'pending',
    paymentStatus: 'unpaid',
    items: [{ brandId: 'shell', size: '13kg', quantity: 8, unitPriceKes: 3250 }],
    deliveryAddress: 'Kilimani Gas Mart, Argwings Kodhek Rd, Nairobi',
    deliveryPreference: 'ASAP',
    scheduledFor: '2026-12-02T12:00:00+03:00',
    createdAt: '2026-12-02T07:10:00+03:00',
    timeline: [
      { label: 'Order placed', at: '2026-12-02T07:10:00+03:00', done: true },
      { label: 'Awaiting distributor confirmation', at: '', done: false },
    ],
  },
  {
    id: 'o-1044',
    orderNumber: 'LPG-2026-1044',
    vendorId: 'v-3310',
    vendorName: 'Westlands Energy Hub',
    vendorPhone: '0734567890',
    status: 'confirmed',
    paymentStatus: 'partial',
    items: [
      { brandId: 'rubis', size: '13kg', quantity: 5, unitPriceKes: 3150 },
      { brandId: 'kgas', size: '6kg', quantity: 4, unitPriceKes: 1800 },
    ],
    deliveryAddress: 'Westlands Energy Hub, Ring Rd, Nairobi',
    deliveryPreference: 'Tomorrow',
    scheduledFor: '2026-12-03T09:00:00+03:00',
    createdAt: '2026-12-02T06:05:00+03:00',
    timeline: [
      { label: 'Order placed', at: '2026-12-02T06:05:00+03:00', done: true },
      { label: 'Confirmed by distributor', at: '2026-12-02T06:40:00+03:00', done: true },
      { label: 'Assigned to driver', at: '', done: false },
    ],
  },
  {
    id: 'o-1043',
    orderNumber: 'LPG-2026-1043',
    vendorId: 'v-4412',
    vendorName: 'Karen Country Gas',
    vendorPhone: '0745678901',
    status: 'assigned',
    paymentStatus: 'paid',
    items: [{ brandId: 'progas', size: '26.5kg', quantity: 3, unitPriceKes: 6000 }],
    deliveryAddress: 'Karen Country Gas, Karen Rd, Nairobi',
    deliveryPreference: 'Scheduled',
    scheduledFor: '2026-12-02T14:00:00+03:00',
    createdAt: '2026-12-01T18:20:00+03:00',
    driverName: 'Grace Kamau',
    driverPhone: '0733445566',
    vehicle: 'KDK 119T',
    timeline: [
      { label: 'Order placed', at: '2026-12-01T18:20:00+03:00', done: true },
      { label: 'Confirmed by distributor', at: '2026-12-01T18:45:00+03:00', done: true },
      { label: 'Assigned to driver', at: '2026-12-02T07:15:00+03:00', done: true },
      { label: 'Out for delivery', at: '', done: false },
    ],
  },
  {
    id: 'o-1048',
    orderNumber: 'DRAFT-0007',
    vendorId: 'v-1024',
    vendorName: 'Wanjiku Gas Point',
    vendorPhone: '0712345678',
    status: 'draft',
    paymentStatus: 'unpaid',
    items: [
      { brandId: 'rubis', size: '6kg', quantity: 4, unitPriceKes: 1850 },
      { brandId: 'hashi', size: '6kg', quantity: 6, unitPriceKes: 1780 },
    ],
    deliveryAddress: 'Wanjiku Gas Point, Ngong Road, Nairobi',
    deliveryPreference: 'Tomorrow',
    scheduledFor: '2026-12-03T09:00:00+03:00',
    createdAt: '2026-12-02T08:05:00+03:00',
    timeline: [
      { label: 'Draft saved on this device', at: '2026-12-02T08:05:00+03:00', done: true },
      { label: 'Online review required before submission', at: '', done: false },
    ],
  },
];

export const vendorOrders = orders.filter((o) => o.vendorId === vendor.id);

export type RouteStop = {
  id: string;
  sequence: number;
  orderId: string;
  vendorName: string;
  address: string;
  status: 'pending' | 'arrived' | 'delivered';
  paymentStatus: PaymentStatus;
  cylinders: number;
  valueKes: number;
  checklist: { scan: boolean; photo: boolean; signature: boolean; payment: boolean };
};

export type Route = {
  id: string;
  routeNumber: string;
  date: string;
  driver: string;
  driverPhone: string;
  vehicle: string;
  status: 'optimised' | 'dispatched' | 'in_progress' | 'completed';
  distanceKm: number;
  revenueKes: number;
  stops: RouteStop[];
};

export const routes: Route[] = [
  {
    id: 'r-208',
    routeNumber: 'RT-2026-208',
    date: '2026-12-02',
    driver: 'Peter Otieno',
    driverPhone: '0722334455',
    vehicle: 'KDJ 482K',
    status: 'in_progress',
    distanceKm: 38.4,
    revenueKes: 41800,
    stops: [
      {
        id: 's-1',
        sequence: 1,
        orderId: 'o-1042',
        vendorName: 'Wanjiku Gas Point',
        address: 'Ngong Road, Nairobi',
        status: 'delivered',
        paymentStatus: 'paid',
        cylinders: 6,
        valueKes: 16500,
        checklist: { scan: true, photo: true, signature: true, payment: true },
      },
      {
        id: 's-2',
        sequence: 2,
        orderId: 'o-1043',
        vendorName: 'Karen Country Gas',
        address: 'Karen Road, Nairobi',
        status: 'arrived',
        paymentStatus: 'paid',
        cylinders: 3,
        valueKes: 18000,
        checklist: { scan: true, photo: false, signature: false, payment: false },
      },
      {
        id: 's-3',
        sequence: 3,
        orderId: 'o-1044',
        vendorName: 'Westlands Energy Hub',
        address: 'Ring Road, Westlands',
        status: 'pending',
        paymentStatus: 'partial',
        cylinders: 9,
        valueKes: 22950,
        checklist: { scan: false, photo: false, signature: false, payment: false },
      },
      {
        id: 's-4',
        sequence: 4,
        orderId: 'o-1045',
        vendorName: 'Kilimani Gas Mart',
        address: 'Argwings Kodhek Rd, Kilimani',
        status: 'pending',
        paymentStatus: 'unpaid',
        cylinders: 8,
        valueKes: 26000,
        checklist: { scan: false, photo: false, signature: false, payment: false },
      },
    ],
  },
  {
    id: 'r-207',
    routeNumber: 'RT-2026-207',
    date: '2026-12-02',
    driver: 'Grace Kamau',
    driverPhone: '0733445566',
    vehicle: 'KDK 119T',
    status: 'dispatched',
    distanceKm: 27.1,
    revenueKes: 31200,
    stops: [
      {
        id: 's-5',
        sequence: 1,
        orderId: 'o-1036',
        vendorName: 'Wanjiku Gas Point',
        address: 'Ngong Road, Nairobi',
        status: 'pending',
        paymentStatus: 'paid',
        cylinders: 4,
        valueKes: 15600,
        checklist: { scan: false, photo: false, signature: false, payment: false },
      },
      {
        id: 's-6',
        sequence: 2,
        orderId: 'o-1041',
        vendorName: 'Kilimani Gas Mart',
        address: 'Argwings Kodhek Rd, Kilimani',
        status: 'pending',
        paymentStatus: 'paid',
        cylinders: 6,
        valueKes: 18300,
        checklist: { scan: false, photo: false, signature: false, payment: false },
      },
    ],
  },
];

export const activeRoute = routes[0];

export const incomingOrders = [
  {
    id: 'o-1045',
    orderNumber: 'LPG-2026-1045',
    vendorName: 'Kilimani Gas Mart',
    location: 'Kilimani, Nairobi',
    cylinders: 8,
    valueKes: 26000,
    distanceKm: 4.2,
    placed: '35m ago',
  },
  {
    id: 'o-1046',
    orderNumber: 'LPG-2026-1046',
    vendorName: 'Mombasa Road Gas',
    location: 'Mombasa Road, Nairobi',
    cylinders: 12,
    valueKes: 38400,
    distanceKm: 9.8,
    placed: '12m ago',
  },
  {
    id: 'o-1047',
    orderNumber: 'LPG-2026-1047',
    vendorName: 'Eastleigh LPG Depot',
    location: 'Eastleigh, Nairobi',
    cylinders: 5,
    valueKes: 15500,
    distanceKm: 7.4,
    placed: '1h ago',
  },
];

export const acceptedOrders = [
  {
    id: 'o-1044',
    orderNumber: 'LPG-2026-1044',
    vendorName: 'Westlands Energy Hub',
    location: 'Westlands, Nairobi',
    cylinders: 9,
    valueKes: 22950,
    day: 'Today',
    time: '14:00',
  },
  {
    id: 'o-1043',
    orderNumber: 'LPG-2026-1043',
    vendorName: 'Karen Country Gas',
    location: 'Karen, Nairobi',
    cylinders: 3,
    valueKes: 18000,
    day: 'Today',
    time: '16:30',
  },
  {
    id: 'o-1041',
    orderNumber: 'LPG-2026-1041',
    vendorName: 'Kilimani Gas Mart',
    location: 'Kilimani, Nairobi',
    cylinders: 6,
    valueKes: 18300,
    day: 'Tomorrow',
    time: '09:00',
  },
];

export type StockRow = {
  brandId: string;
  size: CylinderSize;
  full: number;
  empty: number;
  quarantined: number;
};

export const truckStock: StockRow[] = [
  { brandId: 'total', size: '13kg', full: 42, empty: 6, quarantined: 1 },
  { brandId: 'rubis', size: '13kg', full: 28, empty: 11, quarantined: 0 },
  { brandId: 'shell', size: '6kg', full: 35, empty: 3, quarantined: 0 },
  { brandId: 'kgas', size: '13kg', full: 18, empty: 9, quarantined: 1 },
  { brandId: 'progas', size: '26.5kg', full: 12, empty: 2, quarantined: 0 },
];

export const depotStock: StockRow[] = [
  { brandId: 'total', size: '13kg', full: 240, empty: 68, quarantined: 4 },
  { brandId: 'rubis', size: '13kg', full: 186, empty: 94, quarantined: 2 },
  { brandId: 'shell', size: '6kg', full: 150, empty: 41, quarantined: 1 },
  { brandId: 'kgas', size: '13kg', full: 98, empty: 55, quarantined: 3 },
  { brandId: 'progas', size: '26.5kg', full: 64, empty: 22, quarantined: 0 },
  { brandId: 'hashi', size: '6kg', full: 31, empty: 12, quarantined: 5 },
];

export const driver = {
  name: 'Peter Otieno',
  phone: '0722334455',
  employeeId: 'DRV-0218',
  vehicle: { plate: 'KDJ 482K', model: 'Isuzu NQR', capacity: 260 },
  rating: 4.9,
  deliveriesThisMonth: 164,
  onTimeRate: 97,
  earnings: {
    todayKes: 4200,
    weekKes: 28600,
    monthKes: 112400,
    pendingKes: 6400,
  },
};

export type DriverDeliveryStatus = 'pending' | 'in_progress' | 'delivered' | 'exception';

export type DriverDelivery = {
  id: string;
  orderNumber: string;
  vendorName: string;
  location: string;
  cylinders: number;
  valueKes: number;
  status: DriverDeliveryStatus;
  window: string;
  paymentStatus: PaymentStatus;
  note?: string;
};

export const driverDeliveries: DriverDelivery[] = [
  {
    id: 'dd-1042',
    orderNumber: 'LPG-2026-1042',
    vendorName: 'Wanjiku Gas Point',
    location: 'Ngong Road, Nairobi',
    cylinders: 6,
    valueKes: 16500,
    status: 'delivered',
    window: '10:00–12:00',
    paymentStatus: 'paid',
  },
  {
    id: 'dd-1043',
    orderNumber: 'LPG-2026-1043',
    vendorName: 'Karen Country Gas',
    location: 'Karen Road, Nairobi',
    cylinders: 3,
    valueKes: 18000,
    status: 'in_progress',
    window: '14:00–16:00',
    paymentStatus: 'paid',
  },
  {
    id: 'dd-1044',
    orderNumber: 'LPG-2026-1044',
    vendorName: 'Westlands Energy Hub',
    location: 'Ring Road, Westlands',
    cylinders: 9,
    valueKes: 22950,
    status: 'pending',
    window: '16:00–18:00',
    paymentStatus: 'partial',
  },
  {
    id: 'dd-1045',
    orderNumber: 'LPG-2026-1045',
    vendorName: 'Kilimani Gas Mart',
    location: 'Argwings Kodhek Rd, Kilimani',
    cylinders: 8,
    valueKes: 26000,
    status: 'pending',
    window: '16:00–18:00',
    paymentStatus: 'unpaid',
    note: 'Customer unavailable — call before arriving.',
  },
  {
    id: 'dd-1046',
    orderNumber: 'LPG-2026-1046',
    vendorName: 'Mombasa Road Gas',
    location: 'Mombasa Road, Nairobi',
    cylinders: 12,
    valueKes: 38400,
    status: 'exception',
    window: '17:00–19:00',
    paymentStatus: 'unpaid',
    note: 'Reported damaged cylinders at the depot; pending depot resolution.',
  },
];

export type Txn = {
  id: string;
  ref: string;
  method: 'M-Pesa' | 'Cash';
  amountKes: number;
  status: 'completed' | 'pending' | 'failed';
  date: string;
  note: string;
};

export const transactions: Txn[] = [
  { id: 't1', ref: 'QHX7AB12CD', method: 'M-Pesa', amountKes: 16500, status: 'completed', date: '2026-12-02T07:41:00+03:00', note: 'Order LPG-2026-1042' },
  { id: 't2', ref: 'QHX6ZZ98LM', method: 'M-Pesa', amountKes: 18300, status: 'completed', date: '2026-12-01T09:13:00+03:00', note: 'Order LPG-2026-1041' },
  { id: 't3', ref: 'QHX5RT44PQ', method: 'M-Pesa', amountKes: 15600, status: 'completed', date: '2026-11-26T15:06:00+03:00', note: 'Order LPG-2026-1036' },
  { id: 't4', ref: 'CASH-8821', method: 'Cash', amountKes: 2500, status: 'completed', date: '2026-11-24T13:20:00+03:00', note: 'Deposit top-up' },
  { id: 't5', ref: 'QHX3NM22JK', method: 'M-Pesa', amountKes: 6400, status: 'pending', date: '2026-11-23T17:02:00+03:00', note: 'Order LPG-2026-1030' },
];

export const vendorActivity = [
  { id: 'a1', title: 'Order out for delivery', detail: 'LPG-2026-1042 · Peter Otieno', at: '2026-12-02T07:42:00+03:00', tone: 'primary' as const },
  { id: 'a2', title: 'Payment received', detail: 'KES 16,500 · M-Pesa QHX7AB12CD', at: '2026-12-02T07:41:00+03:00', tone: 'success' as const },
  { id: 'a3', title: 'Low stock alert', detail: 'K-Gas 13kg · 3 full cylinders left', at: '2026-12-02T07:00:00+03:00', tone: 'warning' as const },
  { id: 'a4', title: 'Cylinder returned', detail: '8 empties collected on route RT-2026-208', at: '2026-12-01T16:20:00+03:00', tone: 'primary' as const },
];

export type Cylinder = {
  serial: string;
  brandId: string;
  size: CylinderSize;
  status: 'full' | 'empty' | 'in_transit' | 'refilling' | 'condemned';
  location: string;
  daysIdle: number;
  inspectionDue: boolean;
};

export const cylinders: Cylinder[] = [
  { serial: 'TOTAL-13-88420', brandId: 'total', size: '13kg', status: 'full', location: 'Wanjiku Gas Point', daysIdle: 2, inspectionDue: false },
  { serial: 'RUBIS-13-61277', brandId: 'rubis', size: '13kg', status: 'in_transit', location: 'RT-2026-208', daysIdle: 0, inspectionDue: false },
  { serial: 'SHELL-6-40118', brandId: 'shell', size: '6kg', status: 'empty', location: 'Nairobi Depot', daysIdle: 6, inspectionDue: false },
  { serial: 'KGAS-13-20983', brandId: 'kgas', size: '13kg', status: 'refilling', location: 'Nairobi Plant', daysIdle: 1, inspectionDue: false },
  { serial: 'PROGAS-26-11470', brandId: 'progas', size: '26.5kg', status: 'full', location: 'Westlands Energy Hub', daysIdle: 11, inspectionDue: true },
  { serial: 'HASHI-6-00921', brandId: 'hashi', size: '6kg', status: 'condemned', location: 'Nairobi Depots', daysIdle: 34, inspectionDue: true },
  { serial: 'TOTAL-13-88501', brandId: 'total', size: '13kg', status: 'empty', location: 'Ruaraka', daysIdle: 9, inspectionDue: true },
  { serial: 'RUBIS-6-33214', brandId: 'rubis', size: '6kg', status: 'full', location: 'Karen Country Gas', daysIdle: 3, inspectionDue: false },
];

/* ---------------------------- Web dashboard data --------------------------- */

export const brandManagerKpis = {
  revenueKes: 18450000,
  activeVendors: 1284,
  cylindersDistributed: 48210,
  avgDeliveryHours: 4.6,
};

export const monthlyRevenue = [
  { month: 'Jul', revenue: 9.8, target: 9.0 },
  { month: 'Aug', revenue: 11.2, target: 10.0 },
  { month: 'Sep', revenue: 12.6, target: 11.0 },
  { month: 'Oct', revenue: 14.1, target: 12.5 },
  { month: 'Nov', revenue: 16.8, target: 14.0 },
  { month: 'Dec', revenue: 18.5, target: 16.0 },
];

export const regionalDistribution = [
  { name: 'Nairobi', value: 42, color: '#1B4578' },
  { name: 'Mombasa', value: 21, color: '#F7941D' },
  { name: 'Kisumu', value: 13, color: '#34A853' },
  { name: 'Nakuru', value: 12, color: '#FBBC04' },
  { name: 'Eldoret', value: 7, color: '#7C3AED' },
  { name: 'Other', value: 5, color: '#94A3B8' },
];

export const sizeDistribution = [
  { size: '3kg', cylinders: 4200 },
  { size: '6kg', cylinders: 9800 },
  { size: '13kg', cylinders: 21400 },
  { size: '26.5kg', cylinders: 8600 },
  { size: '48kg', cylinders: 4210 },
];

export const topDistributors = [
  { id: 'd1', name: 'Nairobi Central Depot', city: 'Nairobi', orders: 4820, revenueKes: 6240000, compliance: 98, trend: 12 },
  { id: 'd2', name: 'Coast Gas Logistics', city: 'Mombasa', orders: 3110, revenueKes: 4380000, compliance: 95, trend: 8 },
  { id: 'd3', name: 'Lake Region Distributors', city: 'Kisumu', orders: 2280, revenueKes: 3120000, compliance: 92, trend: 5 },
  { id: 'd4', name: 'Rift Valley Energy', city: 'Nakuru', orders: 1940, revenueKes: 2640000, compliance: 90, trend: -2 },
  { id: 'd5', name: 'Highlands Gas Supply', city: 'Eldoret', orders: 1560, revenueKes: 2070000, compliance: 89, trend: 3 },
];

export const cylinderMapMarkers = [
  { id: 'm1', city: 'Nairobi', x: 52, y: 58, cylinders: 21400, tone: 'primary' as const },
  { id: 'm2', city: 'Mombasa', x: 78, y: 82, cylinders: 9800, tone: 'accent' as const },
  { id: 'm3', city: 'Kisumu', x: 26, y: 50, cylinders: 5210, tone: 'success' as const },
  { id: 'm4', city: 'Nakuru', x: 44, y: 48, cylinders: 4720, tone: 'warning' as const },
  { id: 'm5', city: 'Eldoret', x: 30, y: 32, cylinders: 3080, tone: 'primary' as const },
];

export const distributorManagerKpis = {
  activeVehicles: 38,
  pendingOrders: 62,
  totalVendors: 412,
  todayRevenueKes: 684500,
};

export const fleet = [
  { id: 'f1', driver: 'Peter Otieno', vehicle: 'KDJ 482K', status: 'On route', load: 214, capacity: 260, deliveries: 9, zone: 'Ngong / Karen', x: 48, y: 62 },
  { id: 'f2', driver: 'Grace Kamau', vehicle: 'KDK 119T', status: 'On route', load: 168, capacity: 260, deliveries: 6, zone: 'Westlands / Kilimani', x: 55, y: 48 },
  { id: 'f3', driver: 'Samuel Mwangi', vehicle: 'KCX 774B', status: 'Loading', load: 240, capacity: 260, deliveries: 11, zone: 'Eastleigh', x: 66, y: 44 },
  { id: 'f4', driver: 'Aisha Noor', vehicle: 'KDG 309P', status: 'Idle', load: 34, capacity: 260, deliveries: 0, zone: 'Depot', x: 40, y: 70 },
  { id: 'f5', driver: 'Brian Wekesa', vehicle: 'KDB 221C', status: 'On route', load: 190, capacity: 260, deliveries: 7, zone: 'Mombasa Road', x: 62, y: 76 },
];

export const fleetSummary = { onRoute: 3, loading: 1, idle: 1, deliveries: 33 };

export const kanbanColumns = [
  { id: 'pending', title: 'Pending', tone: 'warning' as const, orders: orders.filter((o) => o.status === 'pending') },
  { id: 'confirmed', title: 'Confirmed', tone: 'primary' as const, orders: orders.filter((o) => o.status === 'confirmed') },
  { id: 'assigned', title: 'Assigned', tone: 'accent' as const, orders: orders.filter((o) => o.status === 'assigned') },
  { id: 'in_transit', title: 'In transit', tone: 'success' as const, orders: orders.filter((o) => o.status === 'in_transit') },
];

export const vendorDirectory = [
  { id: 'v-1024', name: 'Wanjiku Gas Point', city: 'Nairobi', orders: 96, revenueKes: 412000, lastOrder: '2h ago', balanceKes: 12400 },
  { id: 'v-2091', name: 'Kilimani Gas Mart', city: 'Nairobi', orders: 78, revenueKes: 336000, lastOrder: '35m ago', balanceKes: 0 },
  { id: 'v-3310', name: 'Westlands Energy Hub', city: 'Nairobi', orders: 64, revenueKes: 298000, lastOrder: '1h ago', balanceKes: 8600 },
  { id: 'v-4412', name: 'Karen Country Gas', city: 'Nairobi', orders: 51, revenueKes: 241000, lastOrder: 'yesterday', balanceKes: 0 },
  { id: 'v-5010', name: 'Mombasa Road Gas', city: 'Nairobi', orders: 44, revenueKes: 198000, lastOrder: '12m ago', balanceKes: 15200 },
];

export const paymentsSummary = {
  collectedTodayKes: 684500,
  outstandingKes: 1284000,
  mpesaShare: 82,
  cashShare: 18,
};

export const plantKpis = {
  dailyCapacity: 24000,
  currentOutput: 18420,
  utilisation: 77,
  pendingInspections: 146,
};

export const capacitySeries = [
  { time: '06:00', filled: 1200, inspected: 980 },
  { time: '08:00', filled: 2400, inspected: 2100 },
  { time: '10:00', filled: 3600, inspected: 3300 },
  { time: '12:00', filled: 4200, inspected: 3950 },
  { time: '14:00', filled: 3800, inspected: 3700 },
  { time: '16:00', filled: 3220, inspected: 2980 },
];

export const weeklyProduction = [
  { day: 'Mon', target: 22000, actual: 21400 },
  { day: 'Tue', target: 22000, actual: 22800 },
  { day: 'Wed', target: 22000, actual: 20100 },
  { day: 'Thu', target: 22000, actual: 23600 },
  { day: 'Fri', target: 22000, actual: 22400 },
  { day: 'Sat', target: 16000, actual: 14900 },
  { day: 'Sun', target: 8000, actual: 7200 },
];

export const refillQueue = [
  { id: 'q1', batch: 'RF-8901', brand: 'Total Energies', size: '13kg', quantity: 840, priority: 'High', eta: '09:30' },
  { id: 'q2', batch: 'RF-8902', brand: 'Rubis Energy', size: '13kg', quantity: 620, priority: 'High', eta: '10:15' },
  { id: 'q3', batch: 'RF-8903', brand: 'Shell', size: '6kg', quantity: 1180, priority: 'Medium', eta: '11:00' },
  { id: 'q4', batch: 'RF-8904', brand: 'K-Gas', size: '13kg', quantity: 460, priority: 'Medium', eta: '12:30' },
  { id: 'q5', batch: 'RF-8905', brand: 'ProGas', size: '26.5kg', quantity: 210, priority: 'Low', eta: '14:00' },
];

export const inspections = [
  { id: 'i1', serial: 'TOTAL-13-88420', brand: 'Total', size: '13kg', status: 'Pass', inspector: 'J. Mwangi', at: '08:12' },
  { id: 'i2', serial: 'RUBIS-13-61277', brand: 'Rubis', size: '13kg', status: 'Pending', inspector: '—', at: '—' },
  { id: 'i3', serial: 'SHELL-6-40118', brand: 'Shell', size: '6kg', status: 'Fail', inspector: 'A. Odhiambo', at: '08:40' },
  { id: 'i4', serial: 'KGAS-13-20983', brand: 'K-Gas', size: '13kg', status: 'Pass', inspector: 'J. Mwangi', at: '09:05' },
  { id: 'i5', serial: 'PROGAS-26-11470', brand: 'ProGas', size: '26.5kg', status: 'Pending', inspector: '—', at: '—' },
];

export const regulatorKpis = {
  monitoredBrands: 6,
  activeViolations: 14,
  complianceRate: 93,
  inspectionsThisMonth: 2840,
};

export const violationTrend = [
  { month: 'Jul', violations: 32 },
  { month: 'Aug', violations: 28 },
  { month: 'Sep', violations: 24 },
  { month: 'Oct', violations: 21 },
  { month: 'Nov', violations: 17 },
  { month: 'Dec', violations: 14 },
];

export const violationTypes = [
  { name: 'Unsafe cylinders', value: 38, color: '#EA4335' },
  { name: 'Missing QR labels', value: 24, color: '#F7941D' },
  { name: 'Overdue inspection', value: 21, color: '#FBBC04' },
  { name: 'Cross-brand filling', value: 17, color: '#7C3AED' },
];

export const brandCompliance = brands.map((b) => ({
  id: b.id,
  name: b.name,
  code: b.code,
  color: b.color,
  score: b.compliance,
  violations: Math.max(1, Math.round((100 - b.compliance) / 2)),
  trend: b.compliance >= 94 ? 2 : -1,
}));

export const activeViolations = [
  { id: 'mv1', brand: 'Hashi Energy', type: 'Unsafe cylinders', severity: 'High', location: 'Nairobi', reported: '2h ago', status: 'Open' },
  { id: 'mv2', brand: 'ProGas', type: 'Overdue inspection', severity: 'High', location: 'Mombasa', reported: '5h ago', status: 'Investigating' },
  { id: 'mv3', brand: 'K-Gas', type: 'Missing QR labels', severity: 'Medium', location: 'Kisumu', reported: '1d ago', status: 'Open' },
  { id: 'mv4', brand: 'ProGas', type: 'Cross-brand filling', severity: 'Medium', location: 'Nakuru', reported: '2d ago', status: 'Resolved' },
  { id: 'mv5', brand: 'Hashi Energy', type: 'Overdue inspection', severity: 'Low', location: 'Eldoret', reported: '3d ago', status: 'Open' },
];

export const adminKpis = {
  totalUsers: 5820,
  activeSessions: 412,
  systemHealth: 99.98,
  pendingApprovals: 27,
};

export const pendingApprovals = [
  { id: 'pa1', type: 'Vendor registration', name: 'Kibera Gas Centre', submitted: '2h ago', risk: 'Low' },
  { id: 'pa2', type: 'License renewal', name: 'Coast Gas Logistics', submitted: '4h ago', risk: 'Medium' },
  { id: 'pa3', type: 'Vendor registration', name: 'Thika Road LPG', submitted: '6h ago', risk: 'Low' },
  { id: 'pa4', type: 'License renewal', name: 'Rift Valley Energy', submitted: '1d ago', risk: 'High' },
];

export type AdminOrganization = {
  id: string;
  name: string;
  type: string;
  status: string;
  members: number;
  updatedAt: string;
  note: string;
};

export const adminOrganizations: AdminOrganization[] = [
  {
    id: 'org-1',
    name: 'Wanjiku Gas Point',
    type: 'Vendor',
    status: 'Active',
    members: 2,
    updatedAt: '2026-11-20T09:00:00+03:00',
    note: 'Verified vendor · Ngong Road',
  },
  {
    id: 'org-2',
    name: 'Nairobi Central Depot',
    type: 'Distributor',
    status: 'Active',
    members: 18,
    updatedAt: '2026-11-18T14:30:00+03:00',
    note: 'Depot approved · Nairobi',
  },
  {
    id: 'org-3',
    name: 'Nairobi Filling Plant',
    type: 'Plant',
    status: 'Active',
    members: 24,
    updatedAt: '2026-11-12T10:15:00+03:00',
    note: 'Plant operator · Nairobi',
  },
  {
    id: 'org-4',
    name: 'Coast Gas Logistics',
    type: 'Distributor',
    status: 'Active',
    members: 9,
    updatedAt: '2026-10-30T16:40:00+03:00',
    note: 'Licence renewal pending',
  },
  {
    id: 'org-5',
    name: 'Rift Valley Energy',
    type: 'Distributor',
    status: 'Under review',
    members: 7,
    updatedAt: '2026-11-28T11:05:00+03:00',
    note: 'Licence renewal pending review',
  },
];

export const adminUsers = [
  { id: 'u1', name: 'Mary Wanjiku', role: 'Vendor', org: 'Wanjiku Gas Point', status: 'Active', lastSeen: '2m ago' },
  { id: 'u2', name: 'Peter Otieno', role: 'Driver', org: 'Nairobi Central Depot', status: 'Active', lastSeen: '5m ago' },
  { id: 'u3', name: 'Grace Kamau', role: 'Driver', org: 'Nairobi Central Depot', status: 'Active', lastSeen: '12m ago' },
  { id: 'u4', name: 'Samuel Mwangi', role: 'Distributor Manager', org: 'Coast Gas Logistics', status: 'Active', lastSeen: '1h ago' },
  { id: 'u5', name: 'Aisha Noor', role: 'Plant Operator', org: 'Nairobi Filling Plant', status: 'Suspended', lastSeen: '3d ago' },
  { id: 'u6', name: 'EPRA Inspector', role: 'Regulator', org: 'EPRA', status: 'Active', lastSeen: '20m ago' },
];

export const auditLogs = [
  { id: 'al1', actor: 'admin@lpgintel.co.ke', action: 'Approved vendor registration', target: 'Wanjiku Gas Point', at: '2026-12-02T08:42:00+03:00' },
  { id: 'al2', actor: 'mary.w@wanjiku.co.ke', action: 'Placed order LPG-2026-1042', target: 'Order', at: '2026-12-02T06:20:00+03:00' },
  { id: 'al3', actor: 'peter.o@nairobi.co.ke', action: 'Confirmed delivery stop', target: 'RT-2026-208 / Stop 1', at: '2026-12-02T08:15:00+03:00' },
  { id: 'al4', actor: 'system', action: 'Flagged overdue inspection', target: 'TOTAL-13-88501', at: '2026-12-02T07:00:00+03:00' },
  { id: 'al5', actor: 'regulator@epra.go.ke', action: 'Exported compliance report', target: 'Nov 2026', at: '2026-12-01T17:30:00+03:00' },
];

export const systemHealth = [
  { id: 'sh1', service: 'GraphQL API', status: 'Operational', uptime: '99.99%', latency: '84 ms' },
  { id: 'sh2', service: 'Supabase Postgres', status: 'Operational', uptime: '99.98%', latency: '12 ms' },
  { id: 'sh3', service: 'M-Pesa gateway', status: 'Operational', uptime: '99.95%', latency: '310 ms' },
  { id: 'sh4', service: 'Notifications worker', status: 'Degraded', uptime: '99.20%', latency: '1.8 s' },
];

export const notifications = [
  { id: 'n1', title: 'Low stock: K-Gas 13kg', body: '3 full cylinders left at Wanjiku Gas Point.', severity: 'warning' as const, at: '2026-12-02T07:00:00+03:00', unread: true },
  { id: 'n2', title: 'Delivery out for delivery', body: 'Order LPG-2026-1042 is with Peter Otieno.', severity: 'primary' as const, at: '2026-12-02T07:42:00+03:00', unread: true },
  { id: 'n3', title: 'Payment received', body: 'KES 16,500 via M-Pesa QHX7AB12CD.', severity: 'success' as const, at: '2026-12-02T07:41:00+03:00', unread: false },
];
