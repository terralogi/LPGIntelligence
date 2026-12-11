"""Actor journeys: login → role activities → logout for every portal actor.

Each test drives the real /graphql/ URL with a real JWT, performs the
activities that actor is responsible for, verifies the persisted effect, and
then drops the token to assert the session is no longer usable.

Note: logout is client-side (the BFF clears the httpOnly cookie); these tests
simulate it by sending no Authorization header afterwards. Role enforcement is
still authentication-only for many mutations, so these are positive activity
tests plus the few tenant boundaries the API actually enforces.
"""

from __future__ import annotations

import datetime
import json
import random
import string
import uuid
from decimal import Decimal

import pytest
from django.contrib.auth import get_user_model
from django.test import Client

from brands.models import BrandDistributor, BrandPlantAuthorization
from core.demo import load_demo_accounts
from core.factories import (
    BrandFactory,
    BrandPriceFactory,
    CylinderFactory,
    DistributorFactory,
    FillingPlantFactory,
    OrderFactory,
    OrderItemFactory,
    UserFactory,
    VendorFactory,
)
from cylinders.models import CylinderInventory
from notifications.models import Notification

pytestmark = pytest.mark.django_db

GRAPHQL_URL = "/graphql/"
JWT_SECRET = "e2e-actor-journey-secret-with-at-least-32-bytes"
TODAY = datetime.date.today()

User = get_user_model()
DEMO_KEYS = {account["key"] for account in load_demo_accounts()}


# ── GraphQL helpers ───────────────────────────────────────────────


def post_graphql(client, query, variables=None, token=None):
    headers = {"HTTP_AUTHORIZATION": f"JWT {token}"} if token else {}
    response = client.post(
        GRAPHQL_URL,
        data=json.dumps({"query": query, "variables": variables or {}}),
        content_type="application/json",
        **headers,
    )
    assert response.status_code == 200, response.content
    return response.json()


def gql(client, query, variables=None, token=None):
    payload = post_graphql(client, query, variables, token)
    assert not payload.get("errors"), payload["errors"]
    return payload["data"]


def gql_errors(client, query, variables=None, token=None):
    payload = post_graphql(client, query, variables, token)
    assert payload.get("errors"), payload
    return " ".join(error.get("message", "") for error in payload["errors"])


def login_demo(client, key):
    data = gql(
        client,
        """
        mutation DemoLogin($key: String!) {
          demoLogin(accountKey: $key) {
            token
            user { id username memberships { role } }
          }
        }
        """,
        {"key": key},
    )["demoLogin"]
    return data["token"], data["user"]


def login_password(client, username, password="testpass123"):
    data = gql(
        client,
        """
        mutation Login($username: String!, $password: String!) {
          login(username: $username, password: $password) {
            token
            user { id username }
          }
        }
        """,
        {"username": username, "password": password},
    )["login"]
    return data["token"], data["user"]


def assert_logged_out(client):
    data = gql(client, "{ me { id } realtimeToken }")
    assert data["me"] is None
    assert data["realtimeToken"] is None
    assert "Authentication required" in gql_errors(client, "{ myVendorOrders { id } }")


def suffix() -> str:
    return uuid.uuid4().hex[:8].upper()


def letters(length: int = 6) -> str:
    return "".join(random.choice(string.ascii_uppercase) for _ in range(length))


# ── Mutations used by the journeys ────────────────────────────────

CREATE_BRAND = """
  mutation CreateBrand(
    $name: String!
    $code: String!
    $companyName: String!
    $licenseNumber: String!
    $contactPerson: String!
    $email: String!
    $phoneNumber: String!
    $headquartersAddress: String!
    $city: String!
  ) {
    createBrand(
      name: $name
      code: $code
      companyName: $companyName
      licenseNumber: $licenseNumber
      contactPerson: $contactPerson
      email: $email
      phoneNumber: $phoneNumber
      headquartersAddress: $headquartersAddress
      city: $city
    ) {
      ok
      brand { id name code isActive }
    }
  }
"""

SET_BRAND_PRICE = """
  mutation SetPrice(
    $brandId: ID!
    $cylinderSize: String!
    $refill: Decimal!
    $deposit: Decimal!
  ) {
    setBrandPrice(
      brandId: $brandId
      cylinderSize: $cylinderSize
      refillPriceKes: $refill
      cylinderDepositKes: $deposit
    ) {
      ok
      price { id cylinderSize refillPriceKes cylinderDepositKes }
    }
  }
"""

AUTHORIZE_DISTRIBUTOR = """
  mutation AuthorizeDistributor(
    $brandId: ID!
    $distributorId: ID!
    $contractNumber: String!
  ) {
    authorizeDistributor(
      brandId: $brandId
      distributorId: $distributorId
      contractNumber: $contractNumber
    ) {
      ok
      authorization { id }
    }
  }
"""

AUTHORIZE_PLANT = """
  mutation AuthorizePlant(
    $brandId: ID!
    $plantId: ID!
    $contractNumber: String!
    $processingFee: Decimal!
  ) {
    authorizePlant(
      brandId: $brandId
      fillingPlantId: $plantId
      contractNumber: $contractNumber
      processingFeeKes: $processingFee
    ) {
      ok
      authorization { id }
    }
  }
"""

REGISTER_CYLINDER = """
  mutation RegisterCylinder(
    $serial: String!
    $brandId: ID!
    $size: String!
    $plantId: ID
  ) {
    registerCylinder(
      serialNumber: $serial
      brandId: $brandId
      size: $size
      currentPlantId: $plantId
    ) {
      ok
      cylinder {
        id
        serialNumber
        qrCode
        status
        currentPlant { id }
      }
    }
  }
"""

CREATE_PLANT = """
  mutation CreatePlant(
    $name: String!
    $code: String!
    $license: String!
    $address: String!
    $city: String!
    $county: String!
    $manager: String!
    $email: String!
    $phone: String!
  ) {
    createFillingPlant(
      name: $name
      code: $code
      licenseNumber: $license
      address: $address
      city: $city
      county: $county
      managerName: $manager
      email: $email
      phoneNumber: $phone
    ) {
      ok
      plant { id name code }
    }
  }
"""

SET_PLANT_CAPACITY = """
  mutation SetCapacity($plantId: ID!, $size: String!, $capacity: Int!) {
    setPlantCapacity(
      plantId: $plantId
      cylinderSize: $size
      dailyCapacity: $capacity
    ) {
      ok
      capacity { id cylinderSize dailyCapacity }
    }
  }
"""

RECORD_INSPECTION = """
  mutation Inspect(
    $cylinderId: ID!
    $result: String!
    $inspector: String!
    $plantId: ID
  ) {
    recordSafetyInspection(
      cylinderId: $cylinderId
      result: $result
      inspectorName: $inspector
      plantId: $plantId
    ) {
      ok
      inspection { id result }
      cylinder { id status lastInspectionDate }
    }
  }
"""

RECORD_TRANSFER = """
  mutation Transfer(
    $type: String!
    $fromId: ID
    $toId: ID
    $items: [TransferItemInput]!
  ) {
    recordInventoryTransfer(
      transferType: $type
      fromId: $fromId
      toId: $toId
      items: $items
    ) {
      ok
      transfer {
        id
        transferNumber
        transferType
        items { quantity cylinderStatus }
      }
    }
  }
"""

CREATE_VEHICLE = """
  mutation CreateVehicle(
    $distributorId: ID!
    $plate: String!
    $capacity: Int!
    $weight: Decimal!
  ) {
    createVehicle(
      distributorId: $distributorId
      plateNumber: $plate
      cylinderCapacity: $capacity
      weightCapacityKg: $weight
    ) {
      ok
      vehicle { id plateNumber }
    }
  }
"""

OPTIMISE_ROUTES = """
  mutation Optimise(
    $distributorId: ID!
    $routeDate: Date!
    $vehicleId: ID
  ) {
    optimiseRoutes(
      distributorId: $distributorId
      routeDate: $routeDate
      vehicleId: $vehicleId
    ) {
      ok
      result {
        totalRoutes
        totalStops
        routes { id status stopCount }
      }
    }
  }
"""

UPDATE_ROUTE_STATUS = """
  mutation UpdateRoute($routeId: ID!, $status: String!) {
    updateRouteStatus(routeId: $routeId, status: $status) {
      ok
      route { id status }
    }
  }
"""

UPDATE_ORDER_STATUS = """
  mutation UpdateOrder($orderId: ID!, $status: String!) {
    updateOrderStatus(orderId: $orderId, status: $status) {
      ok
      order { id status }
    }
  }
"""

REGISTER_DISTRIBUTOR = """
  mutation RegisterDistributor(
    $username: String!
    $password: String!
    $email: String!
    $businessName: String!
    $registrationNumber: String!
    $licenseNumber: String!
    $phoneNumber: String!
    $warehouseAddress: String!
    $city: String!
    $county: String!
    $fleetSize: Int!
    $warehouseCapacity: Int!
  ) {
    registerDistributor(
      username: $username
      password: $password
      email: $email
      businessName: $businessName
      registrationNumber: $registrationNumber
      licenseNumber: $licenseNumber
      phoneNumber: $phoneNumber
      warehouseAddress: $warehouseAddress
      city: $city
      county: $county
      fleetSize: $fleetSize
      warehouseCapacity: $warehouseCapacity
      acceptTerms: true
    ) {
      ok
      distributor { id businessName }
    }
  }
"""

REGISTER_VENDOR = """
  mutation RegisterVendor(
    $username: String!
    $password: String!
    $businessName: String!
    $phoneNumber: String!
    $email: String
    $city: String
    $county: String
  ) {
    registerVendor(
      username: $username
      password: $password
      businessName: $businessName
      phoneNumber: $phoneNumber
      email: $email
      city: $city
      county: $county
      acceptTerms: true
    ) {
      ok
      vendor { id businessName }
    }
  }
"""

CREATE_ORDER = """
  mutation CreateOrder(
    $vendorId: ID!
    $date: Date!
    $items: [OrderItemInput!]!
  ) {
    createOrder(
      vendorId: $vendorId
      preferredDeliveryDate: $date
      items: $items
    ) {
      ok
      order {
        id
        orderNumber
        status
        paymentStatus
        grandTotalKes
      }
    }
  }
"""


# ── Journeys ──────────────────────────────────────────────────────


def test_brand_manager_journey(settings):
    settings.DEMO_MODE = True
    settings.SUPABASE_JWT_SECRET = JWT_SECRET
    client = Client()
    token, _ = login_demo(client, "u-amina")

    tag = suffix()
    created = gql(
        client,
        CREATE_BRAND,
        {
            "name": f"E2E Brand {tag}",
            "code": letters(6),
            "companyName": f"E2E Brand {tag} Ltd",
            "licenseNumber": f"LIC-{tag}",
            "contactPerson": "Amina Mwangi",
            "email": "amina@demo.lpgintel.test",
            "phoneNumber": "+254712345678",
            "headquartersAddress": "Industrial Area",
            "city": "Nairobi",
        },
        token,
    )["createBrand"]
    assert created["ok"] is True
    brand = created["brand"]
    # Brand approval is not modelled yet; new brands are active by default.
    assert brand["isActive"] is True

    price = gql(
        client,
        SET_BRAND_PRICE,
        {
            "brandId": brand["id"],
            "cylinderSize": "13kg",
            "refill": "1800.00",
            "deposit": "2500.00",
        },
        token,
    )["setBrandPrice"]
    assert price["ok"] is True

    distributor = DistributorFactory()
    plant = FillingPlantFactory()
    authorised_dist = gql(
        client,
        AUTHORIZE_DISTRIBUTOR,
        {
            "brandId": brand["id"],
            "distributorId": str(distributor.pk),
            "contractNumber": f"BD-{tag}",
        },
        token,
    )["authorizeDistributor"]
    assert authorised_dist["ok"] is True
    authorised_plant = gql(
        client,
        AUTHORIZE_PLANT,
        {
            "brandId": brand["id"],
            "plantId": str(plant.pk),
            "contractNumber": f"BP-{tag}",
            "processingFee": "150.00",
        },
        token,
    )["authorizePlant"]
    assert authorised_plant["ok"] is True

    cylinder = gql(
        client,
        REGISTER_CYLINDER,
        {
            "serial": f"E2E-{tag}",
            "brandId": brand["id"],
            "size": "13kg",
            "plantId": str(plant.pk),
        },
        token,
    )["registerCylinder"]
    assert cylinder["ok"] is True
    assert cylinder["cylinder"]["qrCode"]
    assert cylinder["cylinder"]["currentPlant"]["id"] == str(plant.pk)

    read = gql(
        client,
        """
        query ReadBrand($id: ID!) {
          brand(id: $id) {
            id
            name
            isActive
            prices { cylinderSize refillPriceKes cylinderDepositKes }
          }
          allBrands(isActive: true) { id }
        }
        """,
        {"id": brand["id"]},
        token,
    )
    assert read["brand"]["prices"][0]["refillPriceKes"] == "1800.00"
    assert read["brand"]["prices"][0]["cylinderDepositKes"] == "2500.00"
    assert {"id": brand["id"]} in read["allBrands"]
    assert BrandDistributor.objects.filter(brand_id=brand["id"]).count() == 1
    assert BrandPlantAuthorization.objects.filter(brand_id=brand["id"]).count() == 1

    assert_logged_out(client)


def test_distributor_manager_journey(settings):
    settings.DEMO_MODE = True
    settings.SUPABASE_JWT_SECRET = JWT_SECRET
    client = Client()
    login_demo(client, "u-samuel")

    user = User.objects.get(username="u-samuel")
    distributor = DistributorFactory(user=user)
    # Re-login so the Supabase Realtime claims pick up the distributor profile.
    token, _ = login_demo(client, "u-samuel")

    tag = suffix()
    vehicle = gql(
        client,
        CREATE_VEHICLE,
        {
            "distributorId": str(distributor.pk),
            "plate": f"KDA{tag[:3]}",
            "capacity": 20,
            "weight": "3000.00",
        },
        token,
    )["createVehicle"]
    assert vehicle["ok"] is True

    brand = BrandFactory()
    vendor = VendorFactory(
        latitude=Decimal("-1.2921000"), longitude=Decimal("36.8219000")
    )
    order = OrderFactory(
        vendor=vendor,
        distributor=distributor,
        status="confirmed",
        preferred_delivery_date=TODAY,
    )
    OrderItemFactory(order=order, brand=brand, quantity=2)
    CylinderInventory.objects.create(
        distributor=distributor,
        brand=brand,
        cylinder_size="13kg",
        cylinder_status="full",
        count=10,
    )

    optimised = gql(
        client,
        OPTIMISE_ROUTES,
        {
            "distributorId": str(distributor.pk),
            "routeDate": TODAY.isoformat(),
            "vehicleId": vehicle["vehicle"]["id"],
        },
        token,
    )["optimiseRoutes"]
    assert optimised["ok"] is True
    assert optimised["result"]["totalRoutes"] == 1
    route_id = optimised["result"]["routes"][0]["id"]

    dispatched = gql(
        client,
        UPDATE_ROUTE_STATUS,
        {"routeId": route_id, "status": "dispatched"},
        token,
    )["updateRouteStatus"]
    assert dispatched["route"]["status"] == "DISPATCHED"

    assigned = gql(
        client,
        UPDATE_ORDER_STATUS,
        {"orderId": str(order.pk), "status": "assigned"},
        token,
    )["updateOrderStatus"]
    assert assigned["order"]["status"] == "ASSIGNED"

    transfer = gql(
        client,
        RECORD_TRANSFER,
        {
            "type": "distributor_to_vendor",
            "fromId": str(distributor.pk),
            "toId": str(vendor.pk),
            "items": [
                {
                    "brandId": str(brand.pk),
                    "cylinderSize": "13kg",
                    "cylinderStatus": "full",
                    "quantity": 2,
                }
            ],
        },
        token,
    )["recordInventoryTransfer"]
    assert transfer["ok"] is True

    assert (
        CylinderInventory.objects.get(
            distributor=distributor,
            brand=brand,
            cylinder_size="13kg",
            cylinder_status="full",
        ).count
        == 8
    )
    assert (
        CylinderInventory.objects.get(
            vendor=vendor,
            brand=brand,
            cylinder_size="13kg",
            cylinder_status="full",
        ).count
        == 2
    )

    read = gql(
        client,
        """
        query DistributorReads($id: ID!) {
          ordersByDistributor(distributorId: $id) { id status }
          deliveryRoutes(distributorId: $id) { id status stopCount }
          vehicles(distributorId: $id) { id plateNumber }
        }
        """,
        {"id": str(distributor.pk)},
        token,
    )
    assert read["ordersByDistributor"][0]["id"] == str(order.pk)
    assert read["deliveryRoutes"][0]["id"] == route_id
    assert read["vehicles"][0]["id"] == vehicle["vehicle"]["id"]

    assert_logged_out(client)


def test_plant_operator_journey(settings):
    settings.DEMO_MODE = True
    settings.SUPABASE_JWT_SECRET = JWT_SECRET
    client = Client()
    token, _ = login_demo(client, "u-aisha")

    tag = suffix()
    plant_data = gql(
        client,
        CREATE_PLANT,
        {
            "name": f"E2E Plant {tag}",
            "code": f"P{tag[:6]}",
            "license": f"PL-{tag}",
            "address": "Industrial Area",
            "city": "Nairobi",
            "county": "Nairobi",
            "manager": "Aisha Noor",
            "email": "aisha@demo.lpgintel.test",
            "phone": "+254712345678",
        },
        token,
    )["createFillingPlant"]
    assert plant_data["ok"] is True
    plant_id = plant_data["plant"]["id"]

    capacity = gql(
        client,
        SET_PLANT_CAPACITY,
        {"plantId": plant_id, "size": "13kg", "capacity": 500},
        token,
    )["setPlantCapacity"]
    assert capacity["ok"] is True

    brand = BrandFactory()
    cylinder = gql(
        client,
        REGISTER_CYLINDER,
        {
            "serial": f"PL-{tag}",
            "brandId": str(brand.pk),
            "size": "13kg",
            "plantId": plant_id,
        },
        token,
    )["registerCylinder"]
    assert cylinder["ok"] is True
    cylinder_id = cylinder["cylinder"]["id"]

    inspection = gql(
        client,
        RECORD_INSPECTION,
        {
            "cylinderId": cylinder_id,
            "result": "pass",
            "inspector": "Aisha Noor",
            "plantId": plant_id,
        },
        token,
    )["recordSafetyInspection"]
    assert inspection["ok"] is True
    assert inspection["cylinder"]["status"] == "EMPTY"
    assert inspection["cylinder"]["lastInspectionDate"]

    distributor = DistributorFactory()
    CylinderInventory.objects.create(
        distributor=distributor,
        brand=brand,
        cylinder_size="13kg",
        cylinder_status="empty",
        count=5,
    )
    received = gql(
        client,
        RECORD_TRANSFER,
        {
            "type": "distributor_to_plant",
            "fromId": str(distributor.pk),
            "toId": plant_id,
            "items": [
                {
                    "brandId": str(brand.pk),
                    "cylinderSize": "13kg",
                    "cylinderStatus": "empty",
                    "quantity": 3,
                }
            ],
        },
        token,
    )["recordInventoryTransfer"]
    assert received["ok"] is True

    read = gql(
        client,
        """
        query PlantReads($id: ID!) {
          fillingPlant(id: $id) {
            id
            totalDailyCapacity
            capacities { cylinderSize dailyCapacity }
          }
        }
        """,
        {"id": plant_id},
        token,
    )["fillingPlant"]
    assert read["totalDailyCapacity"] == 500

    # Started with 1 empty from registerCylinder, then received 3 more.
    assert (
        CylinderInventory.objects.get(
            plant_id=plant_id,
            brand=brand,
            cylinder_size="13kg",
            cylinder_status="empty",
        ).count
        == 4
    )

    assert_logged_out(client)


def test_epra_regulator_journey(settings):
    settings.DEMO_MODE = True
    settings.SUPABASE_JWT_SECRET = JWT_SECRET
    client = Client()
    token, _ = login_demo(client, "u-daniel")

    brand = BrandFactory()
    distributor = DistributorFactory()
    vendor = VendorFactory()
    plant = FillingPlantFactory()
    cylinder = CylinderFactory(brand=brand, current_plant=plant)
    lost = CylinderFactory(brand=brand, status="lost", current_plant=None)

    read = gql(
        client,
        """
        query RegulatorReads($brandId: ID!, $start: Date!, $end: Date!) {
          allBrands { id name }
          allDistributors { id businessName }
          allVendors { id businessName }
          allFillingPlants { id name }
          allCylinders { id serialNumber }
          missingCylinders { id serialNumber }
          bcrmComplianceReport(
            brandId: $brandId
            startDate: $start
            endDate: $end
          ) {
            totalCylinders
            complianceScore
          }
        }
        """,
        {
            "brandId": str(brand.pk),
            "start": (TODAY - datetime.timedelta(days=30)).isoformat(),
            "end": TODAY.isoformat(),
        },
        token,
    )
    assert {"id": str(brand.pk)} in [
        {"id": row["id"]} for row in read["allBrands"]
    ]
    assert str(distributor.pk) in [row["id"] for row in read["allDistributors"]]
    assert str(vendor.pk) in [row["id"] for row in read["allVendors"]]
    assert str(plant.pk) in [row["id"] for row in read["allFillingPlants"]]
    assert str(cylinder.pk) in [row["id"] for row in read["allCylinders"]]
    assert str(lost.pk) in [row["id"] for row in read["missingCylinders"]]
    assert read["bcrmComplianceReport"]["totalCylinders"] >= 2

    assert_logged_out(client)


def test_admin_journey(settings):
    settings.DEMO_MODE = True
    settings.SUPABASE_JWT_SECRET = JWT_SECRET
    client = Client()
    token, user = login_demo(client, "u-grace")
    assert user["username"] == "u-grace"

    tag = suffix()
    brand = gql(
        client,
        CREATE_BRAND,
        {
            "name": f"Admin Brand {tag}",
            "code": letters(6),
            "companyName": f"Admin Brand {tag} Ltd",
            "licenseNumber": f"AL-{tag}",
            "contactPerson": "Grace Njeri",
            "email": "grace@demo.lpgintel.test",
            "phoneNumber": "+254712345678",
            "headquartersAddress": "Head Office",
            "city": "Nairobi",
        },
        token,
    )["createBrand"]["brand"]

    gql(
        client,
        SET_BRAND_PRICE,
        {
            "brandId": brand["id"],
            "cylinderSize": "13kg",
            "refill": "1500.00",
            "deposit": "2500.00",
        },
        token,
    )

    plant = gql(
        client,
        CREATE_PLANT,
        {
            "name": f"Admin Plant {tag}",
            "code": f"A{tag[:6]}",
            "license": f"AP-{tag}",
            "address": "Industrial Area",
            "city": "Nairobi",
            "county": "Nairobi",
            "manager": "Plant Manager",
            "email": "plant@example.com",
            "phone": "+254712345678",
        },
        token,
    )["createFillingPlant"]["plant"]

    gql(
        client,
        SET_PLANT_CAPACITY,
        {"plantId": plant["id"], "size": "13kg", "capacity": 300},
        token,
    )

    distributor = gql(
        client,
        REGISTER_DISTRIBUTOR,
        {
            "username": f"dist-{tag.lower()}",
            "password": "testpass123",
            "email": "dist@example.com",
            "businessName": f"Admin Distributor {tag}",
            "registrationNumber": f"DR-{tag}",
            "licenseNumber": f"DL-{tag}",
            "phoneNumber": "+254712345678",
            "warehouseAddress": "Warehouse Road",
            "city": "Nairobi",
            "county": "Nairobi",
            "fleetSize": 2,
            "warehouseCapacity": 500,
        },
        token,
    )["registerDistributor"]
    assert distributor["ok"] is True

    vendor = gql(
        client,
        REGISTER_VENDOR,
        {
            "username": f"vendor-{tag.lower()}",
            "password": "testpass123",
            "businessName": f"Admin Vendor {tag}",
            "phoneNumber": "+254712345678",
            "email": "vendor@example.com",
            "city": "Nairobi",
            "county": "Nairobi",
        },
        token,
    )["registerVendor"]
    assert vendor["ok"] is True

    order = gql(
        client,
        CREATE_ORDER,
        {
            "vendorId": vendor["vendor"]["id"],
            "date": TODAY.isoformat(),
            "items": [
                {
                    "brandId": brand["id"],
                    "cylinderSize": "13kg",
                    "quantity": 1,
                }
            ],
        },
        token,
    )["createOrder"]
    assert order["ok"] is True

    notification = Notification.objects.create(
        severity="warning", title=f"Admin journey {tag}"
    )
    marked = gql(
        client,
        """
        mutation MarkRead($id: ID!) {
          markNotificationRead(notificationId: $id) {
            ok
            notification { id isRead }
          }
        }
        """,
        {"id": str(notification.pk)},
        token,
    )["markNotificationRead"]
    assert marked["notification"]["isRead"] is True

    reads = gql(
        client,
        """
        query AdminReads {
          allBrands { id }
          allDistributors { id }
          allVendors { id }
          allFillingPlants { id }
          notifications(limit: 5) { id isRead }
        }
        """,
        token=token,
    )
    assert str(notification.pk) in [row["id"] for row in reads["notifications"]]
    assert brand["id"] in [row["id"] for row in reads["allBrands"]]
    assert plant["id"] in [row["id"] for row in reads["allFillingPlants"]]

    assert_logged_out(client)


def test_vendor_journey(settings):
    settings.SUPABASE_JWT_SECRET = JWT_SECRET
    client = Client()

    user = UserFactory()
    vendor = VendorFactory(user=user)
    brand = BrandFactory()
    BrandPriceFactory(brand=brand, cylinder_size="13kg", refill_price_kes=1800)

    token, _ = login_password(client, user.username)

    profile = gql(
        client,
        "query { myVendor { id businessName } }",
        token=token,
    )["myVendor"]
    assert profile == {"id": str(vendor.pk), "businessName": vendor.business_name}

    order = gql(
        client,
        CREATE_ORDER,
        {
            "vendorId": str(vendor.pk),
            "date": TODAY.isoformat(),
            "items": [
                {"brandId": str(brand.pk), "cylinderSize": "13kg", "quantity": 2}
            ],
        },
        token,
    )["createOrder"]
    assert order["ok"] is True
    order_id = order["order"]["id"]

    gql(
        client,
        """
        mutation Pay($orderId: ID!, $amount: Decimal!) {
          recordPayment(
            orderId: $orderId
            method: "cash"
            amountKes: $amount
          ) {
            ok
            payment { id status }
          }
        }
        """,
        {"orderId": order_id, "amount": "3600.00"},
        token,
    )

    # Consumer purchase: vendor sells one full cylinder from stock.
    CylinderInventory.objects.create(
        vendor=vendor,
        brand=brand,
        cylinder_size="13kg",
        cylinder_status="full",
        count=3,
    )
    sale = gql(
        client,
        RECORD_TRANSFER,
        {
            "type": "vendor_sale",
            "fromId": str(vendor.pk),
            "items": [
                {
                    "brandId": str(brand.pk),
                    "cylinderSize": "13kg",
                    "cylinderStatus": "full",
                    "quantity": 1,
                }
            ],
        },
        token,
    )["recordInventoryTransfer"]
    assert sale["ok"] is True
    assert (
        CylinderInventory.objects.get(
            vendor=vendor,
            brand=brand,
            cylinder_size="13kg",
            cylinder_status="full",
        ).count
        == 2
    )

    reads = gql(
        client,
        """
        query VendorReads {
          myVendorOrders { id paymentStatus }
          myVendorPayments { id order { id } }
          myVendorCylinders { id }
        }
        """,
        token=token,
    )
    assert {"id": order_id, "paymentStatus": "PAID"} in reads["myVendorOrders"]
    assert reads["myVendorPayments"][0]["order"]["id"] == order_id

    assert_logged_out(client)


def test_consumer_can_browse_catalog_without_an_account():
    client = Client()

    catalog = gql(
        client,
        """
        query Catalog {
          allBrands(isActive: true) { id name prices { cylinderSize refillPriceKes } }
          allVendors(isActive: true) { id businessName }
        }
        """,
    )
    assert isinstance(catalog["allBrands"], list)
    assert isinstance(catalog["allVendors"], list)

    # There is no consumer account: personal reads require authentication.
    assert gql(client, "{ me { id } }")["me"] is None
    assert "Authentication required" in gql_errors(client, "{ myVendorOrders { id } }")
