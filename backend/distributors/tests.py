"""Tests for Distributor models and GraphQL operations."""

import pytest
from core.factories import DistributorFactory


@pytest.mark.django_db
class TestDistributorModel:
    def test_create_distributor(self):
        dist = DistributorFactory(business_name="Fast Delivery")
        assert dist.pk is not None
        assert str(dist) == "Fast Delivery"


@pytest.mark.django_db
class TestDistributorMutations:
    def test_register_distributor(self, execute_query):
        result = execute_query("""
            mutation {
                registerDistributor(
                    username: "newdist"
                    password: "securepass123"
                    email: "dist@test.com"
                    businessName: "New Distributor"
                    registrationNumber: "DREG-999"
                    licenseNumber: "DLIC-999"
                    phoneNumber: "+254722999999"
                    warehouseAddress: "Test Warehouse"
                    city: "Nairobi"
                    county: "Nairobi"
                    fleetSize: 3
                    warehouseCapacity: 500
                ) {
                    ok
                    distributor { businessName }
                }
            }
        """)
        assert result.errors is None
        assert result.data["registerDistributor"]["ok"] is True


@pytest.mark.django_db
class TestDistributorQueries:
    def test_all_distributors(self, execute_query):
        DistributorFactory.create_batch(2)
        result = execute_query("{ allDistributors { id businessName } }")
        assert result.errors is None
        assert len(result.data["allDistributors"]) == 2
