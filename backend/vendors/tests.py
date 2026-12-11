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
                    acceptTerms: true
                ) {
                    ok
                    vendor { businessName }
                }
            }
        """)
        assert result.errors is None
        assert result.data["registerVendor"]["ok"] is True
        from vendors.models import Vendor

        vendor = Vendor.objects.get(business_name="New Vendor")
        assert vendor.phone_verified is False
        assert vendor.terms_accepted_at is not None

    def test_register_vendor_persists_brand_selection(self, execute_query):
        from vendors.models import Vendor

        brand = BrandFactory()
        result = execute_query(
            """
            mutation Register($brandId: ID!) {
              registerVendor(
                username: "brandvendor"
                password: "securepass123"
                email: "brandvendor@example.com"
                businessName: "Brand Vendor"
                registrationNumber: "VREG-BRAND"
                phoneNumber: "+254733999998"
                physicalAddress: "Market St"
                city: "Nairobi"
                county: "Nairobi"
                brandIds: [$brandId]
                acceptTerms: true
              ) {
                ok
                vendor { id brands { id name } }
              }
            }
            """,
            {"brandId": str(brand.pk)},
        )
        assert result.errors is None
        vendor = Vendor.objects.get(business_name="Brand Vendor")
        assert list(vendor.brands.values_list("id", flat=True)) == [brand.pk]
        assert result.data["registerVendor"]["vendor"]["brands"][0]["id"] == str(
            brand.pk
        )

    def test_verify_vendor_requires_staff(self, execute_query, user):
        from vendors.models import Vendor

        vendor = VendorFactory(is_verified=False)

        denied = execute_query(
            """
            mutation Verify($id: ID!) {
              verifyVendor(vendorId: $id) { ok vendor { isVerified } }
            }
            """,
            {"id": str(vendor.pk)},
        )
        assert denied.errors is not None
        assert "staff" in str(denied.errors[0]).lower()

        user.is_staff = True
        user.save(update_fields=["is_staff"])
        allowed = execute_query(
            """
            mutation Verify($id: ID!) {
              verifyVendor(vendorId: $id) { ok vendor { isVerified } }
            }
            """,
            {"id": str(vendor.pk)},
        )
        assert allowed.errors is None
        assert allowed.data["verifyVendor"]["vendor"]["isVerified"] is True
        vendor.refresh_from_db()
        assert vendor.is_verified is True

    def test_vendor_can_link_an_approved_depot(self, execute_query, user):
        from core.factories import DistributorFactory

        vendor = VendorFactory(user=user)
        depot = DistributorFactory(is_approved=True)

        result = execute_query(
            """
            mutation SetDepot($number: String!) {
              setVendorDepot(depotRegistrationNumber: $number) {
                ok
                vendor {
                  id
                  distributor { id businessName registrationNumber }
                }
              }
            }
            """,
            {"number": depot.registration_number},
        )
        assert result.errors is None
        assert result.data["setVendorDepot"]["ok"] is True
        assert (
            result.data["setVendorDepot"]["vendor"]["distributor"]["id"]
            == str(depot.pk)
        )
        vendor.refresh_from_db()
        assert vendor.distributor_id == depot.pk

    def test_vendor_depot_must_be_approved(self, execute_query, user):
        from core.factories import DistributorFactory

        vendor = VendorFactory(user=user)
        depot = DistributorFactory(is_approved=False)

        result = execute_query(
            """
            mutation SetDepot($number: String!) {
              setVendorDepot(depotRegistrationNumber: $number) { ok }
            }
            """,
            {"number": depot.registration_number},
        )
        assert result.errors is not None
        assert "not been approved" in str(result.errors[0])
        vendor.refresh_from_db()
        assert vendor.distributor_id is None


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
