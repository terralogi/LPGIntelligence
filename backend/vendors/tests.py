"""Tests for Vendor models and GraphQL operations."""

import pytest
from core.factories import (
    BrandFactory,
    BrandPriceFactory,
    CylinderFactory,
    OrderFactory,
    OrderItemFactory,
    PaymentFactory,
    VendorFactory,
)


@pytest.mark.django_db
class TestVendorModel:
    def test_create_vendor(self):
        vendor = VendorFactory(business_name="Gas Point")
        assert vendor.pk is not None
        assert "Gas Point" in str(vendor)


@pytest.mark.django_db
class TestVendorMutations:
    def test_register_vendor(self, execute_query):
        result = execute_query("""
            mutation {
                registerVendor(
                    username: "newvendor"
                    password: "securepass123"
                    businessName: "New Vendor"
                    registrationNumber: "VREG-999"
                    ownerName: "John Doe"
                    phoneNumber: "+254733999999"
                    physicalAddress: "Market St"
                    city: "Mombasa"
                    county: "Mombasa"
                ) {
                    ok
                    vendor { businessName }
                }
            }
        """)
        assert result.errors is None
        assert result.data["registerVendor"]["ok"] is True


@pytest.mark.django_db
class TestVendorQueries:
    def test_all_vendors(self, execute_query):
        VendorFactory.create_batch(3)
        result = execute_query("{ allVendors { id businessName } }")
        assert result.errors is None
        assert len(result.data["allVendors"]) == 3


@pytest.mark.django_db
class TestVendorScopedQueries:
    def test_my_vendor_requires_auth(self, graphql_request):
        from lpgdel.schema import schema

        result = schema.execute("{ myVendor { id } }", context_value=graphql_request)
        assert result.errors is not None
        assert "Authentication required" in str(result.errors[0])

    def test_my_vendor_returns_own_vendor(self, execute_query, user):
        vendor = VendorFactory(user=user, business_name="My Shop")
        VendorFactory(business_name="Other Shop")

        result = execute_query("{ myVendor { id businessName } }")
        assert result.errors is None
        assert result.data["myVendor"]["id"] == str(vendor.pk)
        assert result.data["myVendor"]["businessName"] == "My Shop"

    def test_my_vendor_returns_null_without_profile(self, execute_query):
        result = execute_query("{ myVendor { id } }")
        assert result.errors is None
        assert result.data["myVendor"] is None


VENDOR_LIVE_QUERY = """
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
    inventory {
      id
      cylinderSize
      cylinderStatus
      count
      brand { id name code bcrmComplianceScore }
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
    vendor { id businessName phoneNumber physicalAddress }
    items {
      id
      cylinderSize
      quantity
      unitPriceKes
      lineTotalKes
      brand { id name code }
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
    order { id orderNumber }
  }
  myVendorCylinders {
    id
    serialNumber
    size
    status
    lastKnownLocation
    daysSinceLastMovement
    isInspectionOverdue
    brand { id name code }
  }
  allBrands(isActive: true) {
    id
    name
    code
    bcrmComplianceScore
    prices { cylinderSize refillPriceKes }
  }
}
"""


@pytest.mark.django_db
class TestVendorLiveQuery:
    def test_vendor_live_query_shape(self, execute_query, user):
        from cylinders.models import CylinderInventory

        brand = BrandFactory(name="Live Brand", code="LIVE")
        BrandPriceFactory(brand=brand, cylinder_size="13kg", refill_price_kes=1800)
        vendor = VendorFactory(user=user, business_name="Live Shop")
        CylinderInventory.objects.create(
            vendor=vendor,
            brand=brand,
            cylinder_size="13kg",
            cylinder_status="full",
            count=5,
        )
        order = OrderFactory(vendor=vendor)
        OrderItemFactory(
            order=order,
            brand=brand,
            cylinder_size="13kg",
            quantity=2,
            unit_price_kes=1800,
        )
        payment = PaymentFactory(
            order=order, method="mpesa", status="completed", amount_kes=3600
        )
        cylinder = CylinderFactory(
            brand=brand,
            current_vendor=vendor,
            current_plant=None,
            size="13kg",
        )

        result = execute_query(VENDOR_LIVE_QUERY)
        assert result.errors is None
        data = result.data

        assert data["myVendor"]["id"] == str(vendor.pk)
        assert data["myVendor"]["inventory"][0]["count"] == 5
        assert data["myVendor"]["inventory"][0]["brand"]["id"] == str(brand.pk)

        assert data["myVendorOrders"][0]["id"] == str(order.pk)
        assert data["myVendorOrders"][0]["items"][0]["brand"]["id"] == str(brand.pk)

        assert data["myVendorPayments"][0]["id"] == str(payment.pk)
        assert data["myVendorPayments"][0]["order"]["id"] == str(order.pk)

        assert data["myVendorCylinders"][0]["id"] == str(cylinder.pk)
        assert data["myVendorCylinders"][0]["brand"]["id"] == str(brand.pk)

        assert data["allBrands"][0]["prices"][0]["refillPriceKes"] == "1800.00"
