"""End-to-end GraphQL tests for every demo persona and the live business flows.

Unlike the unit-style tests in ``core/tests.py`` (which execute the schema
directly with a hand-built request), these tests drive the real Django URL,
JWT authentication middleware and GraphQL view over HTTP. That makes them a
regression net for the full request path used by the Next.js BFF.

Run with:

    pytest core/test_e2e_personas.py -q
"""

from __future__ import annotations

import datetime
import json

import jwt
import pytest
from django.test import Client

from core.constants import ROLE_ORDER
from core.demo import load_demo_accounts
from core.factories import (
    BrandFactory,
    BrandPriceFactory,
    DistributorFactory,
    OrderFactory,
    UserFactory,
    VendorFactory,
)
from notifications.models import Notification

pytestmark = pytest.mark.django_db

GRAPHQL_URL = "/graphql/"
JWT_SECRET = "e2e-supabase-jwt-secret-with-at-least-32-bytes"
DEMO_ACCOUNTS = load_demo_accounts()

DEMO_LOGIN_MUTATION = """
  mutation DemoLogin($key: String!) {
    demoLogin(accountKey: $key) {
      token
      user {
        id
        username
        email
        name
        isStaff
        isDemo
        memberships { role organization }
      }
    }
  }
"""

PASSWORD_LOGIN_MUTATION = """
  mutation Login($username: String!, $password: String!) {
    login(username: $username, password: $password) {
      token
      user { id username isStaff }
    }
  }
"""

# One read per portal role, mirroring what that role's workspace loads first.
ROLE_HOME_QUERIES = {
    "brand-manager": """
      query {
        allBrands { id name }
        allDistributors { id businessName }
      }
    """,
    "distributor-manager": """
      query {
        allDistributors { id businessName }
        deliveryRoutes { id routeNumber }
        vehicles { id plateNumber }
      }
    """,
    "plant-operator": """
      query {
        allFillingPlants { id name }
        overdueInspections { id serialNumber }
        allCylinders { id serialNumber }
      }
    """,
    "epra-regulator": """
      query {
        allBrands { id name }
        allVendors { id businessName }
        allCylinders { id serialNumber }
        missingCylinders { id serialNumber }
      }
    """,
    "admin": """
      query {
        allVendors { id businessName }
        allDistributors { id businessName }
        notifications(limit: 5) { id title isRead }
      }
    """,
}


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
    return gql(client, DEMO_LOGIN_MUTATION, {"key": key})["demoLogin"]


def login_password(client, username, password="testpass123"):
    return gql(
        client,
        PASSWORD_LOGIN_MUTATION,
        {"username": username, "password": password},
    )["login"]


def realtime_claims(token):
    return jwt.decode(
        token, JWT_SECRET, algorithms=["HS256"], audience="authenticated"
    )


@pytest.mark.parametrize(
    "account", DEMO_ACCOUNTS, ids=[account["key"] for account in DEMO_ACCOUNTS]
)
def test_every_demo_persona_signs_in_and_reaches_their_workspace(
    account, settings
):
    settings.DEMO_MODE = True
    settings.SUPABASE_JWT_SECRET = JWT_SECRET
    client = Client()

    payload = login_demo(client, account["key"])
    token = payload["token"]
    user = payload["user"]
    roles = [membership["role"] for membership in account["memberships"]]

    assert token
    assert user["username"] == account["key"]
    assert user["email"] == account["email"]
    assert user["name"] == account["name"]
    assert user["isDemo"] is True
    assert user["isStaff"] is ("admin" in roles)
    assert {(m["role"], m["organization"]) for m in user["memberships"]} == {
        (m["role"], m["organization"]) for m in account["memberships"]
    }

    me = gql(
        client,
        """
        query {
          me {
            id username email name isStaff
            memberships { role organization }
          }
        }
        """,
        token=token,
    )["me"]
    assert me["id"] == user["id"]
    assert me["username"] == account["key"]
    assert me["isStaff"] is user["isStaff"]
    assert {(m["role"], m["organization"]) for m in me["memberships"]} == {
        (m["role"], m["organization"]) for m in account["memberships"]
    }

    realtime_token = gql(client, "{ realtimeToken }", token=token)["realtimeToken"]
    assert realtime_token
    claims = realtime_claims(realtime_token)
    assert claims["sub"] == user["id"]
    assert claims["role"] == "authenticated"
    assert claims["aud"] == "authenticated"
    assert claims["email"] == account["email"]
    assert claims["is_staff"] is user["isStaff"]
    assert claims["app_roles"] == [role for role in ROLE_ORDER if role in roles]
    # Demo accounts have no vendor/distributor profiles until one is attached.
    assert claims["vendor_id"] is None
    assert claims["distributor_id"] is None

    for role in roles:
        data = gql(client, ROLE_HOME_QUERIES[role], token=token)
        assert data, f"{account['key']} could not load the {role} home query"

    # Tenant-scoped reads are empty but not errors for accounts without profiles.
    assert gql(client, "{ myVendor { id } }", token=token)["myVendor"] is None
    assert gql(client, "{ myVendorOrders { id } }", token=token)["myVendorOrders"] == []
    assert gql(client, "{ myVendorPayments { id } }", token=token)["myVendorPayments"] == []


def test_anonymous_clients_cannot_read_operational_data():
    client = Client()

    me = gql(client, "{ me { id } realtimeToken }")
    assert me["me"] is None
    assert me["realtimeToken"] is None

    message = gql_errors(client, "{ myVendorOrders { id } }")
    assert "Authentication required" in message

    message = gql_errors(client, "{ myVendor { id } }")
    assert "Authentication required" in message


def test_vendor_business_flow_end_to_end(settings):
    settings.SUPABASE_JWT_SECRET = JWT_SECRET
    client = Client()

    user = UserFactory()
    vendor = VendorFactory(user=user)
    brand = BrandFactory()
    BrandPriceFactory(brand=brand, cylinder_size="13kg", refill_price_kes=1800)

    login = login_password(client, user.username)
    token = login["token"]

    claims = realtime_claims(gql(client, "{ realtimeToken }", token=token)["realtimeToken"])
    assert claims["vendor_id"] == str(vendor.pk)
    assert claims["distributor_id"] is None

    profile = gql(
        client,
        """
        query {
          myVendor { id businessName }
          myVendorOrders { id }
          myVendorPayments { id }
          myVendorCylinders { id }
        }
        """,
        token=token,
    )
    assert profile["myVendor"] == {
        "id": str(vendor.pk),
        "businessName": vendor.business_name,
    }
    assert profile["myVendorOrders"] == []
    assert profile["myVendorPayments"] == []
    assert profile["myVendorCylinders"] == []

    created = gql(
        client,
        """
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
              totalAmountKes
              grandTotalKes
              items { quantity lineTotalKes brand { id } }
            }
          }
        }
        """,
        {
            "vendorId": str(vendor.pk),
            "date": datetime.date.today().isoformat(),
            "items": [
                {"brandId": str(brand.pk), "cylinderSize": "13kg", "quantity": 2}
            ],
        },
        token=token,
    )["createOrder"]
    assert created["ok"] is True
    order = created["order"]
    assert order["orderNumber"].startswith("ORD-")
    assert order["status"] == "PENDING"
    assert order["paymentStatus"] == "UNPAID"
    assert str(order["totalAmountKes"]) == "3600.00"
    assert order["items"][0]["quantity"] == 2

    payment = gql(
        client,
        """
        mutation RecordPayment($orderId: ID!, $amount: Decimal!) {
          recordPayment(
            orderId: $orderId
            method: "cash"
            amountKes: $amount
          ) {
            ok
            payment { id method status amountKes }
          }
        }
        """,
        {"orderId": order["id"], "amount": "3600.00"},
        token=token,
    )["recordPayment"]
    assert payment["ok"] is True
    assert payment["payment"]["method"] == "CASH"
    assert payment["payment"]["status"] == "COMPLETED"

    after = gql(
        client,
        "{ myVendorOrders { id paymentStatus } myVendorPayments { id order { id } } }",
        token=token,
    )
    assert after["myVendorOrders"] == [
        {"id": order["id"], "paymentStatus": "PAID"}
    ]
    assert after["myVendorPayments"][0]["order"]["id"] == order["id"]

    other_vendor = VendorFactory()
    message = gql_errors(
        client,
        """
        mutation CreateOrder(
          $vendorId: ID!
          $date: Date!
          $items: [OrderItemInput!]!
        ) {
          createOrder(
            vendorId: $vendorId
            preferredDeliveryDate: $date
            items: $items
          ) { ok }
        }
        """,
        {
            "vendorId": str(other_vendor.pk),
            "date": datetime.date.today().isoformat(),
            "items": [
                {"brandId": str(brand.pk), "cylinderSize": "13kg", "quantity": 1}
            ],
        },
        token=token,
    )
    assert "own vendor shop" in message


def test_distributor_business_flow_end_to_end(settings):
    settings.SUPABASE_JWT_SECRET = JWT_SECRET
    client = Client()

    distributor = DistributorFactory()
    vendor = VendorFactory()
    order = OrderFactory(vendor=vendor, distributor=distributor)

    login = login_password(client, distributor.user.username)
    token = login["token"]

    claims = realtime_claims(gql(client, "{ realtimeToken }", token=token)["realtimeToken"])
    assert claims["distributor_id"] == str(distributor.pk)
    assert claims["vendor_id"] is None

    orders = gql(
        client,
        """
        query Orders($id: ID!) {
          ordersByDistributor(distributorId: $id) {
            id
            orderNumber
            status
            vendor { id businessName }
          }
        }
        """,
        {"id": str(distributor.pk)},
        token=token,
    )["ordersByDistributor"]
    assert [row["id"] for row in orders] == [str(order.pk)]
    assert orders[0]["vendor"]["id"] == str(vendor.pk)

    updated = gql(
        client,
        """
        mutation UpdateStatus($orderId: ID!, $status: String!) {
          updateOrderStatus(orderId: $orderId, status: $status) {
            ok
            order { id status }
          }
        }
        """,
        {"orderId": str(order.pk), "status": "confirmed"},
        token=token,
    )["updateOrderStatus"]
    assert updated["ok"] is True
    assert updated["order"]["status"] == "CONFIRMED"

    routes = gql(
        client,
        "query { deliveryRoutes { id routeNumber status } }",
        token=token,
    )["deliveryRoutes"]
    assert isinstance(routes, list)


def test_admin_business_flow_end_to_end(settings):
    settings.DEMO_MODE = True
    settings.SUPABASE_JWT_SECRET = JWT_SECRET
    client = Client()

    login = login_demo(client, "u-grace")
    token = login["token"]
    assert login["user"]["isStaff"] is True

    claims = realtime_claims(gql(client, "{ realtimeToken }", token=token)["realtimeToken"])
    assert claims["is_staff"] is True
    assert claims["app_roles"] == ["admin"]

    vendor = VendorFactory()
    brand = BrandFactory()
    BrandPriceFactory(brand=brand, cylinder_size="13kg", refill_price_kes=1500)

    # Staff may place orders on behalf of any vendor.
    created = gql(
        client,
        """
        mutation CreateOrder(
          $vendorId: ID!
          $date: Date!
          $items: [OrderItemInput!]!
        ) {
          createOrder(
            vendorId: $vendorId
            preferredDeliveryDate: $date
            items: $items
          ) { ok order { id vendor { id } } }
        }
        """,
        {
            "vendorId": str(vendor.pk),
            "date": datetime.date.today().isoformat(),
            "items": [
                {"brandId": str(brand.pk), "cylinderSize": "13kg", "quantity": 1}
            ],
        },
        token=token,
    )["createOrder"]
    assert created["ok"] is True
    assert created["order"]["vendor"]["id"] == str(vendor.pk)

    notification = Notification.objects.create(
        severity="warning",
        title="E2E digest",
        body="Nightly summary for the admin workspace.",
    )
    listed = gql(
        client,
        "query { notifications(limit: 5) { id title isRead } }",
        token=token,
    )["notifications"]
    assert {"id": str(notification.pk), "title": "E2E digest", "isRead": False} in listed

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
        token=token,
    )["markNotificationRead"]
    assert marked["ok"] is True
    assert marked["notification"]["isRead"] is True
