import { gql } from '@apollo/client';

import type {
  Brand,
  Cylinder,
  CylinderSize,
  Order,
  OrderStatus,
  PaymentStatus,
  StockItem,
  Txn,
} from '@/lib/domain-types';
import { normalizeCylinderSize } from '@/lib/data/live-brands';

/**
 * Live GraphQL data for the vendor PWA.
 *
 * The demo dataset is intentionally synchronous; live data is fetched with
 * Apollo and mapped into the same shape so the existing vendor screens can
 * consume it through the shared `usePortalData` context.
 */
export const VENDOR_LIVE_QUERY = gql`
  query VendorLive {
    myVendor {
      id
      businessName
      ownerName
      phoneNumber
      shopType
      physicalAddress
      city
      county
      registrationNumber
      creditLimitKes
      outstandingBalanceKes
      isVerified
      distributor {
        id
        businessName
        registrationNumber
      }
      inventory {
        id
        cylinderSize
        cylinderStatus
        count
        brand {
          id
          name
          code
          bcrmComplianceScore
        }
      }
    }
    myVendorOrders {
      id
      orderNumber
      status
      paymentStatus
      preferredDeliveryDate
      actualDeliveryDate
      createdAt
      updatedAt
      totalAmountKes
      deliveryFeeKes
      vendor {
        id
        businessName
        phoneNumber
        physicalAddress
      }
      items {
        id
        cylinderSize
        quantity
        unitPriceKes
        lineTotalKes
        brand {
          id
          name
          code
        }
      }
    }
    myVendorPayments {
      id
      transactionId
      method
      status
      amountKes
      mpesaReceipt
      mpesaPhone
      paidAt
      createdAt
      notes
      order {
        id
        orderNumber
      }
    }
    myVendorCylinders {
      id
      serialNumber
      size
      status
      lastKnownLocation
      daysSinceLastMovement
      isInspectionOverdue
      brand {
        id
        name
        code
      }
    }
    allBrands(isActive: true) {
      id
      name
      code
      bcrmComplianceScore
      prices {
        cylinderSize
        refillPriceKes
      }
    }
  }
`;

export const SET_VENDOR_DEPOT_MUTATION = gql`
  mutation SetVendorDepot($depotRegistrationNumber: String!) {
    setVendorDepot(depotRegistrationNumber: $depotRegistrationNumber) {
      ok
      vendor {
        id
        distributor {
          id
          businessName
          registrationNumber
        }
      }
    }
  }
`;

export const CREATE_ORDER_MUTATION = gql`
  mutation CreateVendorOrder(
    $vendorId: ID!
    $preferredDeliveryDate: Date!
    $items: [OrderItemInput!]!
  ) {
    createOrder(
      vendorId: $vendorId
      preferredDeliveryDate: $preferredDeliveryDate
      items: $items
    ) {
      ok
      order {
        id
        orderNumber
      }
    }
  }
`;

export type CreateOrderResult = {
  createOrder: {
    ok: boolean;
    order: { id: string; orderNumber: string } | null;
  } | null;
};

type GqlBrandPrice = {
  cylinderSize: string;
  refillPriceKes: string;
};

type GqlBrand = {
  id: string;
  name: string;
  code: string;
  bcrmComplianceScore: number | null;
  prices: GqlBrandPrice[] | null;
};

type GqlInventoryRow = {
  id: string;
  cylinderSize: string;
  cylinderStatus: string;
  count: number;
  brand: GqlBrand;
};

type GqlVendor = {
  id: string;
  businessName: string;
  ownerName: string;
  phoneNumber: string;
  shopType: string;
  physicalAddress: string;
  city: string;
  county: string;
  registrationNumber: string;
  creditLimitKes: string;
  outstandingBalanceKes: string;
  isVerified: boolean;
  distributor: {
    id: string;
    businessName: string;
    registrationNumber: string;
  } | null;
  inventory: GqlInventoryRow[] | null;
};

type GqlOrderItem = {
  id: string;
  cylinderSize: string;
  quantity: number;
  unitPriceKes: string;
  lineTotalKes: string;
  brand: { id: string; name: string; code: string } | null;
};

type GqlOrder = {
  id: string;
  orderNumber: string;
  status: string;
  paymentStatus: string;
  preferredDeliveryDate: string;
  actualDeliveryDate: string | null;
  createdAt: string;
  updatedAt: string;
  totalAmountKes: string;
  deliveryFeeKes: string;
  vendor: {
    id: string;
    businessName: string;
    phoneNumber: string;
    physicalAddress: string;
  } | null;
  items: GqlOrderItem[];
};

type GqlPayment = {
  id: string;
  transactionId: string;
  method: string;
  status: string;
  amountKes: string;
  mpesaReceipt: string;
  mpesaPhone: string;
  paidAt: string | null;
  createdAt: string;
  notes: string;
  order: { id: string; orderNumber: string } | null;
};

type GqlCylinder = {
  id: string;
  serialNumber: string;
  size: string;
  status: string;
  lastKnownLocation: string;
  daysSinceLastMovement: number | null;
  isInspectionOverdue: boolean | null;
  brand: { id: string; name: string; code: string } | null;
};

export type VendorLiveQueryResult = {
  myVendor: GqlVendor | null;
  myVendorOrders: GqlOrder[] | null;
  myVendorPayments: GqlPayment[] | null;
  myVendorCylinders: GqlCylinder[] | null;
  allBrands: GqlBrand[] | null;
};

type LiveVendorProfile = {
  id: string;
  name: string;
  owner: string;
  phone: string;
  shopType: string;
  location: string;
  county: string;
  kraPin: string;
  brandsCarried: string[];
  balanceKes: number;
  creditLimitKes: number;
  rating: number;
  depot: {
    id: string;
    businessName: string;
    registrationNumber: string;
  } | null;
};

export type VendorLiveData = {
  vendor: LiveVendorProfile;
  brands: Brand[];
  brandById: (id: string) => Brand | undefined;
  orderTotal: (order: Order) => number;
  CYLINDER_SIZES: CylinderSize[];
  vendorStock: StockItem[];
  vendorOrders: Order[];
  orders: Order[];
  transactions: Txn[];
  cylinders: Cylinder[];
};

const SIZE_ORDER: CylinderSize[] = [
  '3kg',
  '6kg',
  '13kg',
  '22kg',
  '26.5kg',
  '48kg',
];


const SHOP_TYPE_LABELS: Record<string, string> = {
  standalone: 'Retail shop',
  supermarket: 'Supermarket',
  kiosk: 'Kiosk',
  petrol_station: 'Petrol station',
  other: 'Other',
};

const BRAND_COLORS = [
  '#1B4578',
  '#F7941D',
  '#34A853',
  '#EA4335',
  '#7C3AED',
  '#FBBC04',
  '#0891B2',
  '#DB2777',
];

function colorFor(code: string) {
  let hash = 0;
  for (const char of code) {
    hash = (hash * 31 + char.charCodeAt(0)) >>> 0;
  }
  return BRAND_COLORS[hash % BRAND_COLORS.length];
}

function normalizePhone(value: string) {
  const digits = (value ?? '').replace(/\D/g, '');
  if (digits.startsWith('254') && digits.length >= 12) {
    return `0${digits.slice(3)}`;
  }
  return value;
}

function emptyPrices(): Record<CylinderSize, number> {
  return {
    '3kg': 0,
    '6kg': 0,
    '13kg': 0,
    '22kg': 0,
    '26.5kg': 0,
    '48kg': 0,
  };
}

function mapBrand(row: GqlBrand): Brand {
  const prices = emptyPrices();
  for (const price of row.prices ?? []) {
    const size = normalizeCylinderSize(price.cylinderSize);
    if (size) {
      prices[size] = Number(price.refillPriceKes);
    }
  }
  return {
    id: String(row.id),
    name: row.name,
    code: row.code,
    color: colorFor(row.code || row.name),
    compliance: row.bcrmComplianceScore ?? 0,
    prices,
  };
}

function mapVendor(
  row: GqlVendor,
  inventory: GqlInventoryRow[],
): LiveVendorProfile {
  const brandNames = Array.from(
    new Set(inventory.map((item) => item.brand.name).filter(Boolean)),
  );
  const location =
    row.physicalAddress ||
    [row.city, row.county].filter(Boolean).join(', ') ||
    row.county ||
    '';

  return {
    id: String(row.id),
    name: row.businessName,
    owner: row.ownerName || row.businessName,
    phone: normalizePhone(row.phoneNumber),
    shopType: SHOP_TYPE_LABELS[row.shopType] ?? row.shopType,
    location,
    county: row.county,
    kraPin: row.registrationNumber || '',
    brandsCarried: brandNames,
    balanceKes: Number(row.outstandingBalanceKes),
    creditLimitKes: Number(row.creditLimitKes),
    rating: 0,
    depot: row.distributor
      ? {
          id: String(row.distributor.id),
          businessName: row.distributor.businessName,
          registrationNumber: row.distributor.registrationNumber,
        }
      : null,
  };
}

function mapStock(inventory: GqlInventoryRow[]): StockItem[] {
  const grouped = new Map<string, StockItem>();
  for (const row of inventory) {
    const brandId = String(row.brand.id);
    const size = normalizeCylinderSize(row.cylinderSize);
    if (!size) continue;
    const key = `${brandId}|${size}`;
    const current =
      grouped.get(key) ??
      {
        brandId,
        size,
        full: 0,
        empty: 0,
        quarantined: 0,
      };

    if (row.cylinderStatus === 'full') current.full += row.count;
    else if (row.cylinderStatus === 'empty') current.empty += row.count;

    grouped.set(key, current);
  }
  return Array.from(grouped.values());
}

function mapOrder(row: GqlOrder): Order {
  const status = row.status as OrderStatus;
  const confirmed = ['confirmed', 'assigned', 'in_transit', 'delivered'].includes(
    status,
  );
  const assigned = ['assigned', 'in_transit', 'delivered'].includes(status);
  const moving = ['in_transit', 'delivered'].includes(status);
  const delivered = status === 'delivered';

  const timeline: Order['timeline'] = [
    { label: 'Order placed', at: row.createdAt, done: true },
  ];

  if (status === 'cancelled') {
    timeline.push({ label: 'Cancelled', at: row.updatedAt, done: true });
  } else {
    timeline.push({
      label: 'Confirmed by distributor',
      at: confirmed ? row.updatedAt : '',
      done: confirmed,
    });
    timeline.push({
      label: 'Assigned to driver',
      at: assigned ? row.updatedAt : '',
      done: assigned,
    });
    timeline.push({
      label: 'Out for delivery',
      at: moving ? row.updatedAt : '',
      done: moving,
    });
    timeline.push({
      label: 'Delivered',
      at: delivered ? row.updatedAt : '',
      done: delivered,
    });
  }

  const preferredDay = (row.preferredDeliveryDate ?? '').slice(0, 10);
  const today = new Date().toISOString().slice(0, 10);

  return {
    id: String(row.id),
    orderNumber: row.orderNumber,
    vendorId: String(row.vendor?.id ?? ''),
    vendorName: row.vendor?.businessName ?? '',
    vendorPhone: normalizePhone(row.vendor?.phoneNumber ?? ''),
    status,
    paymentStatus: row.paymentStatus as PaymentStatus,
    items: row.items.map((item) => ({
      brandId: String(item.brand?.id ?? ''),
      size: normalizeCylinderSize(item.cylinderSize) ?? '13kg',
      quantity: item.quantity,
      unitPriceKes: Number(item.unitPriceKes),
    })),
    deliveryAddress: row.vendor?.physicalAddress ?? '',
    deliveryPreference: preferredDay === today ? 'ASAP' : 'Scheduled',
    scheduledFor: row.preferredDeliveryDate,
    createdAt: row.createdAt,
    timeline,
  };
}

function mapTransaction(row: GqlPayment): Txn {
  const status: Txn['status'] =
    row.status === 'completed'
      ? 'completed'
      : row.status === 'pending'
        ? 'pending'
        : row.status === 'refunded'
          ? 'refunded'
          : 'failed';

  const note = row.notes || (row.order ? `Order ${row.order.orderNumber}` : '');

  return {
    id: String(row.id),
    ref: row.mpesaReceipt || row.transactionId,
    method: row.method === 'mpesa' ? 'M-Pesa' : 'Cash',
    amountKes: Number(row.amountKes),
    status,
    date: row.paidAt || row.createdAt,
    note: note || 'Payment',
  };
}

function orderTotal(order: Order) {
  return order.items.reduce(
    (sum, item) => sum + item.unitPriceKes * item.quantity,
    0,
  );
}

function mapCylinder(row: GqlCylinder): Cylinder {
  const location = row.lastKnownLocation?.startsWith('vendor:')
    ? 'At your shop'
    : row.lastKnownLocation?.startsWith('distributor:')
      ? 'At distributor'
      : row.lastKnownLocation?.startsWith('plant:')
        ? 'At filling plant'
        : 'Unknown';

  return {
    serial: row.serialNumber,
    brandId: String(row.brand?.id ?? ''),
    size: normalizeCylinderSize(row.size) ?? '13kg',
    status: row.status as Cylinder['status'],
    location,
    daysIdle: row.daysSinceLastMovement ?? 0,
    inspectionDue: Boolean(row.isInspectionOverdue),
  };
}

export function mapVendorLiveData(data: VendorLiveQueryResult): VendorLiveData {
  const brands = (data.allBrands ?? []).map(mapBrand);
  const inventory = data.myVendor?.inventory ?? [];
  const vendorStock = mapStock(inventory);
  const orders = (data.myVendorOrders ?? []).map(mapOrder);
  const transactions = (data.myVendorPayments ?? []).map(mapTransaction);
  const cylinders = (data.myVendorCylinders ?? []).map(mapCylinder);

  const seenSizes = new Set<CylinderSize>();
  for (const brand of brands) {
    for (const size of SIZE_ORDER) {
      if (brand.prices[size] > 0) seenSizes.add(size);
    }
  }
  for (const item of vendorStock) seenSizes.add(item.size);

  const sizes = SIZE_ORDER.filter((size) => seenSizes.has(size));
  const cylinderSizes = sizes.length
    ? sizes
    : (['6kg', '13kg', '22kg', '48kg'] as CylinderSize[]);

  const brandById = (id: string) => brands.find((brand) => brand.id === id);

  return {
    vendor: data.myVendor
      ? mapVendor(data.myVendor, inventory)
      : {
          id: '',
          name: '',
          owner: '',
          phone: '',
          shopType: '',
          location: '',
          county: '',
          kraPin: '',
          brandsCarried: [],
          balanceKes: 0,
          creditLimitKes: 0,
          rating: 0,
          depot: null,
        },
    brands,
    brandById,
    orderTotal,
    CYLINDER_SIZES: cylinderSizes,
    vendorStock,
    vendorOrders: orders,
    orders,
    transactions,
    cylinders,
  };
}
