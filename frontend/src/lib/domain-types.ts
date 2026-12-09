/**
 * Shared domain types used by both the demo fixtures and live data adapters.
 *
 * Keep this module free of fixture values so the data-boundary check can
 * distinguish runtime demo imports from type-only domain contracts.
 */

export type CylinderSize = '3kg' | '6kg' | '13kg' | '22kg' | '26.5kg' | '48kg';

export type OrderStatus =
  | 'draft'
  | 'pending'
  | 'confirmed'
  | 'assigned'
  | 'in_transit'
  | 'delivered'
  | 'cancelled';

export type PaymentStatus = 'unpaid' | 'partial' | 'paid';

export type Brand = {
  id: string;
  name: string;
  code: string;
  color: string;
  compliance: number;
  prices: Record<CylinderSize, number>;
};

export type StockItem = {
  brandId: string;
  size: CylinderSize;
  full: number;
  empty: number;
  quarantined: number;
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

export type Txn = {
  id: string;
  ref: string;
  method: 'M-Pesa' | 'Cash';
  amountKes: number;
  status: 'completed' | 'pending' | 'failed' | 'refunded';
  date: string;
  note: string;
};

export type Cylinder = {
  serial: string;
  brandId: string;
  size: CylinderSize;
  status: 'full' | 'empty' | 'in_transit' | 'refilling' | 'condemned' | 'lost';
  location: string;
  daysIdle: number;
  inspectionDue: boolean;
};
