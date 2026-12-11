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
                    acceptTerms: true
                ) {
                    ok
                    distributor { businessName isApproved }
                }
            }
        """)
        assert result.errors is None
        assert result.data["registerDistributor"]["ok"] is True
        assert result.data["registerDistributor"]["distributor"]["isApproved"] is False
        from distributors.models import Distributor

        distributor = Distributor.objects.get(business_name="New Distributor")
        assert distributor.phone_verified is False
        assert distributor.terms_accepted_at is not None

    def test_register_distributor_creates_portal_membership(self, execute_query):
        from core.models import UserMembership
        from distributors.models import Distributor

        result = execute_query("""
            mutation {
                registerDistributor(
                    username: "newdist2"
                    password: "securepass123"
                    email: "dist2@test.com"
                    businessName: "Membership Distributor"
                    registrationNumber: "DREG-998"
                    licenseNumber: "DLIC-998"
                    phoneNumber: "+254722999998"
                    warehouseAddress: "Test Warehouse"
                    city: "Nairobi"
                    county: "Nairobi"
                    fleetSize: 2
                    warehouseCapacity: 250
                    acceptTerms: true
                ) {
                    ok
                }
            }
        """)
        assert result.errors is None
        distributor = Distributor.objects.get(business_name="Membership Distributor")
        membership = UserMembership.objects.get(
            user=distributor.user, role="distributor-manager"
        )
        assert membership.organization == "Membership Distributor"
        assert membership.is_demo is False

    def test_approve_distributor_requires_staff(self, execute_query, user):
        dist = DistributorFactory(is_approved=False)

        denied = execute_query(
            """
            mutation Approve($id: ID!) {
              approveDistributor(distributorId: $id) {
                ok
                distributor { isApproved }
              }
            }
            """,
            {"id": str(dist.pk)},
        )
        assert denied.errors is not None
        assert "staff" in str(denied.errors[0]).lower()

        user.is_staff = True
        user.save(update_fields=["is_staff"])
        allowed = execute_query(
            """
            mutation Approve($id: ID!) {
              approveDistributor(distributorId: $id) {
                ok
                distributor { isApproved }
              }
            }
            """,
            {"id": str(dist.pk)},
        )
        assert allowed.errors is None
        assert allowed.data["approveDistributor"]["distributor"]["isApproved"] is True
        dist.refresh_from_db()
        assert dist.is_approved is True
        assert dist.approval_date is not None


@pytest.mark.django_db
class TestDistributorQueries:
    def test_all_distributors(self, execute_query):
        DistributorFactory.create_batch(2)
        result = execute_query("{ allDistributors { id businessName } }")
        assert result.errors is None
        assert len(result.data["allDistributors"]) == 2
