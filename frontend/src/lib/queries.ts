import { gql } from '@apollo/client';

// camelCase in GraphQL matches graphene auto-camelcase (allBrands etc.)
// Note: graphene auto-converts snake_case fields to camelCase.

export const NOTIFICATIONS_QUERY = gql`
  query Notifications($unreadOnly: Boolean) {
    notifications(unreadOnly: $unreadOnly, limit: 10) {
      id
      severity
      title
      body
      linkUrl
      isRead
      createdAt
    }
  }
`;

export const MARK_NOTIFICATION_READ_MUTATION = gql`
  mutation MarkNotificationRead($notificationId: ID!) {
    markNotificationRead(notificationId: $notificationId) {
      ok
    }
  }
`;

export const ME_QUERY = gql`
  query Me {
    me {
      id
      username
      email
      firstName
      isStaff
    }
  }
`;

export const LOGIN_MUTATION = gql`
  mutation Login($username: String!, $password: String!) {
    tokenAuth(username: $username, password: $password) {
      token
    }
  }
`;

export const DASHBOARD_OVERVIEW_QUERY = gql`
  query DashboardOverview {
    allBrands(isActive: true) {
      id
      name
      code
      bcrmComplianceScore
      prices {
        id
        cylinderSize
        refillPriceKes
      }
    }
    allVendors {
      id
      businessName
      isActive
      isVerified
      outstandingBalanceKes
      creditLimitKes
    }
    allDistributors {
      id
      businessName
      isActive
      isApproved
    }
    allFillingPlants {
      id
      name
      isActive
      totalDailyCapacity
    }
    inventoryTransfers(limit: 20) {
      id
      transferNumber
      transferType
      status
      createdAt
      items {
        id
        quantity
        cylinderSize
        cylinderStatus
        brand {
          id
          name
          code
        }
      }
    }
    deliveryRoutes(limit: 10) {
      id
      routeNumber
      routeDate
      status
      stopCount
      totalDistanceKm
    }
    missingCylinders(limit: 5) {
      id
      serialNumber
      size
      status
      daysSinceLastMovement
    }
    overdueInspections(limit: 5) {
      id
      serialNumber
      size
      isInspectionOverdue
    }
  }
`;

export const ORDERS_BY_DISTRIBUTOR_QUERY = gql`
  query OrdersByDistributor($distributorId: ID!) {
    ordersByDistributor(distributorId: $distributorId) {
      id
      orderNumber
      status
      paymentStatus
      preferredDeliveryDate
      actualDeliveryDate
      totalAmountKes
      deliveryFeeKes
      grandTotalKes
      createdAt
      vendor {
        id
        businessName
        phoneNumber
        city
      }
      items {
        id
        quantity
        cylinderSize
        unitPriceKes
        lineTotalKes
        brand {
          id
          name
          code
        }
      }
    }
  }
`;

export const TRANSFERS_QUERY = gql`
  query Transfers($transferType: String, $limit: Int) {
    inventoryTransfers(transferType: $transferType, limit: $limit) {
      id
      transferNumber
      transferType
      status
      notes
      createdAt
      items {
        id
        quantity
        cylinderSize
        cylinderStatus
        brand {
          id
          name
          code
        }
      }
    }
  }
`;

export const RECORD_TRANSFER_MUTATION = gql`
  mutation RecordTransfer(
    $transferType: String!
    $fromId: ID
    $toId: ID
    $orderId: ID
    $notes: String
    $items: [TransferItemInput]!
  ) {
    recordInventoryTransfer(
      transferType: $transferType
      fromId: $fromId
      toId: $toId
      orderId: $orderId
      notes: $notes
      items: $items
    ) {
      ok
      transfer {
        id
        transferNumber
        status
      }
    }
  }
`;

export const CYLINDERS_QUERY = gql`
  query Cylinders($status: String, $brandId: ID) {
    allCylinders(status: $status, brandId: $brandId) {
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
  }
`;

export const ROUTES_QUERY = gql`
  query Routes($distributorId: ID, $status: String) {
    deliveryRoutes(distributorId: $distributorId, status: $status) {
      id
      routeNumber
      routeDate
      status
      stopCount
      totalDistanceKm
      fuelCostKes
      vehicle {
        id
        plateNumber
      }
      stops {
        id
        stopOrder
        status
        vendor {
          id
          businessName
        }
        order {
          id
          orderNumber
        }
      }
    }
  }
`;

export const NETWORK_QUERY = gql`
  query Network {
    allBrands {
      id
      name
      code
      city
      bcrmComplianceScore
      isActive
      prices {
        id
        cylinderSize
        refillPriceKes
        cylinderDepositKes
      }
    }
    allDistributors {
      id
      businessName
      city
      county
      fleetSize
      isActive
      isApproved
      inventory {
        id
        cylinderSize
        cylinderStatus
        count
        brand {
          id
          code
        }
      }
    }
    allVendors {
      id
      businessName
      shopType
      city
      county
      phoneNumber
      isActive
      isVerified
      outstandingBalanceKes
      creditLimitKes
    }
    allFillingPlants {
      id
      name
      code
      city
      county
      isActive
      totalDailyCapacity
      capacities {
        id
        cylinderSize
        dailyCapacity
      }
    }
  }
`;

export const UPDATE_ORDER_STATUS_MUTATION = gql`
  mutation UpdateOrderStatus($orderId: ID!, $status: String!) {
    updateOrderStatus(orderId: $orderId, status: $status) {
      ok
      order {
        id
        status
      }
    }
  }
`;

export const UPDATE_ROUTE_STATUS_MUTATION = gql`
  mutation UpdateRouteStatus($routeId: ID!, $status: String!) {
    updateRouteStatus(routeId: $routeId, status: $status) {
      ok
      route {
        id
        status
      }
    }
  }
`;

export const OPTIMISE_ROUTES_MUTATION = gql`
  mutation OptimiseRoutes($distributorId: ID!, $routeDate: Date!) {
    optimiseRoutes(distributorId: $distributorId, routeDate: $routeDate) {
      ok
      result {
        totalRoutes
        totalStops
        totalDistanceKm
        routes {
          id
          routeNumber
          status
          stopCount
        }
      }
    }
  }
`;
