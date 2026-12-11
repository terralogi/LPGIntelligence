import { gql } from '@apollo/client';

import type { CylinderSize } from '@/lib/domain-types';
import { normalizeCylinderSize } from '@/lib/data/live-brands';

export const DRIVER_BASE_QUERY = gql`
  query DriverBase {
    myDriver {
      id
      fullName
      phoneNumber
      licenceNumber
      isApproved
      distributor {
        id
        businessName
        registrationNumber
      }
      vehicle {
        id
        plateNumber
        model
        cylinderCapacity
      }
    }
  }
`;

export const DRIVER_ROUTES_QUERY = gql`
  query DriverRoutes($distributorId: ID!, $routeDate: Date!) {
    deliveryRoutes(distributorId: $distributorId, routeDate: $routeDate) {
      id
      routeNumber
      routeDate
      status
      stopCount
      totalDistanceKm
      vehicle { id }
      stops {
        id
        stopOrder
        status
        vendor {
          id
          businessName
          city
          county
          physicalAddress
        }
        order {
          id
          orderNumber
        }
      }
    }
  }
`;

export const DRIVER_MOVEMENTS_QUERY = gql`
  query DriverMovements {
    myDriver {
      id
      fullName
      distributor {
        id
        businessName
        registrationNumber
      }
    }
    myDriverTransfers(limit: 50) {
      id
      transferType
      createdAt
      fromDistributor { id businessName }
      toDistributor { id businessName }
      fromVendor { id businessName }
      toVendor { id businessName }
      fromPlant { id name }
      toPlant { id name }
      items {
        id
        quantity
        cylinderSize
        cylinderStatus
        brand { id name }
      }
    }
    allVendors(isActive: true) {
      id
      businessName
    }
    allFillingPlants(isActive: true) {
      id
      name
    }
    allBrands(isActive: true) {
      id
      name
    }
  }
`;

export const DRIVER_INVENTORY_QUERY = gql`
  query DriverInventory {
    myDriver {
      id
      fullName
      distributor {
        id
        businessName
        inventory {
          id
          cylinderSize
          cylinderStatus
          count
          brand { id name code }
        }
      }
    }
  }
`;

export const DRIVER_PROFILE_QUERY = gql`
  query DriverProfile {
    myDriver {
      id
      fullName
      phoneNumber
      licenceNumber
      isApproved
      approvalDate
      phoneVerified
      distributor {
        id
        businessName
        registrationNumber
      }
      vehicle {
        id
        plateNumber
        model
        cylinderCapacity
      }
    }
  }
`;

export const SET_DRIVER_DEPOT_MUTATION = gql`
  mutation SetDriverDepot($depotRegistrationNumber: String!) {
    setDriverDepot(depotRegistrationNumber: $depotRegistrationNumber) {
      ok
      driver {
        id
        isApproved
        approvalDate
        distributor {
          id
          businessName
          registrationNumber
        }
        vehicle {
          id
          plateNumber
          model
          cylinderCapacity
        }
      }
    }
  }
`;

export const RECORD_DRIVER_TRANSFER_MUTATION = gql`
  mutation RecordDriverTransfer(
    $transferType: String!
    $fromId: ID
    $toId: ID
    $items: [TransferItemInput]!
  ) {
    recordInventoryTransfer(
      transferType: $transferType
      fromId: $fromId
      toId: $toId
      items: $items
    ) {
      ok
      transfer {
        id
        transferType
      }
    }
  }
`;

export type DriverVehicle = {
  id: string;
  plateNumber: string;
  model: string;
  cylinderCapacity: number;
};

export type DriverInfo = {
  id: string;
  fullName: string;
  phoneNumber?: string;
  licenceNumber?: string;
  isApproved?: boolean;
  approvalDate?: string | null;
  phoneVerified?: boolean;
  distributor: {
    id: string;
    businessName: string;
    registrationNumber: string;
  };
  vehicle: DriverVehicle | null;
};

export type DriverRouteStop = {
  id: string;
  stopOrder: number;
  status: string;
  vendor: {
    id: string;
    businessName: string;
    city: string;
    county: string;
    physicalAddress: string;
  } | null;
  order: { id: string; orderNumber: string } | null;
};

export type DriverRoute = {
  id: string;
  routeNumber: string;
  routeDate: string;
  status: string;
  stopCount: number;
  totalDistanceKm: string | null;
  vehicle: { id: string } | null;
  stops: DriverRouteStop[];
};

export type DriverBaseData = {
  myDriver: DriverInfo | null;
};

export type DriverRoutesData = {
  deliveryRoutes: DriverRoute[];
};

export type DriverTransferItem = {
  id: string;
  quantity: number;
  cylinderSize: string;
  cylinderStatus: string;
  brand: { id: string; name: string } | null;
};

export type DriverTransfer = {
  id: string;
  transferType: string;
  createdAt: string;
  fromDistributor: { id: string; businessName: string } | null;
  toDistributor: { id: string; businessName: string } | null;
  fromVendor: { id: string; businessName: string } | null;
  toVendor: { id: string; businessName: string } | null;
  fromPlant: { id: string; name: string } | null;
  toPlant: { id: string; name: string } | null;
  items: DriverTransferItem[];
};

export type DriverMovementsData = {
  myDriver: DriverInfo | null;
  myDriverTransfers: DriverTransfer[];
  allVendors: { id: string; businessName: string }[];
  allFillingPlants: { id: string; name: string }[];
  allBrands: { id: string; name: string }[];
};

export type DriverInventoryRow = {
  id: string;
  cylinderSize: string;
  cylinderStatus: string;
  count: number;
  brand: { id: string; name: string; code: string } | null;
};

export type DriverInventoryData = {
  myDriver:
    | (DriverInfo & {
        distributor: {
          id: string;
          businessName: string;
          inventory: DriverInventoryRow[];
        };
      })
    | null;
};

export type DriverProfileInfo = Omit<DriverInfo, 'distributor'> & {
  distributor: DriverInfo['distributor'] | null;
};

export type DriverProfileData = {
  myDriver: DriverProfileInfo | null;
};

export const TRANSFER_LABELS: Record<string, string> = {
  DISTRIBUTOR_TO_VENDOR: 'Depot → Vendor',
  VENDOR_TO_DISTRIBUTOR: 'Vendor → Depot',
  DISTRIBUTOR_TO_PLANT: 'Depot → Plant',
  PLANT_TO_DISTRIBUTOR: 'Plant → Depot',
};

export type MovementType =
  | 'depot_to_vendor'
  | 'vendor_to_depot'
  | 'depot_to_plant'
  | 'plant_to_depot';

export const MOVEMENT_TYPES: {
  value: MovementType;
  label: string;
  transferType: string;
  status: 'full' | 'empty';
  endpoint: 'vendor' | 'plant';
}[] = [
  {
    value: 'depot_to_vendor',
    label: 'Depot → Vendor (full cylinders)',
    transferType: 'distributor_to_vendor',
    status: 'full',
    endpoint: 'vendor',
  },
  {
    value: 'vendor_to_depot',
    label: 'Vendor → Depot (empty cylinders)',
    transferType: 'vendor_to_distributor',
    status: 'empty',
    endpoint: 'vendor',
  },
  {
    value: 'depot_to_plant',
    label: 'Depot → Plant (empty cylinders)',
    transferType: 'distributor_to_plant',
    status: 'empty',
    endpoint: 'plant',
  },
  {
    value: 'plant_to_depot',
    label: 'Plant → Depot (full cylinders)',
    transferType: 'plant_to_distributor',
    status: 'full',
    endpoint: 'plant',
  },
];

export function counterpartyLabel(transfer: DriverTransfer) {
  return (
    transfer.toVendor?.businessName ||
    transfer.fromVendor?.businessName ||
    transfer.toPlant?.name ||
    transfer.fromPlant?.name ||
    transfer.toDistributor?.businessName ||
    transfer.fromDistributor?.businessName ||
    ''
  );
}

export function transferSize(value: string): CylinderSize | null {
  return normalizeCylinderSize(value);
}
