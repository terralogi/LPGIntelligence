"""Tests for Vendor models and GraphQL operations."""

import pytest
from core.factories import VendorFactory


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
