"""Tests for Distributor models and GraphQL operations."""

import pytest
from django.contrib.auth.models import User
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


@pytest.mark.django_db
class TestDistributorScopedQueries:
    def test_my_distributor_requires_auth(self, graphql_request):
        from lpgdel.schema import schema

        result = schema.execute("{ myDistributor { id } }", context_value=graphql_request)
        assert result.errors is not None
        assert "Authentication required" in str(result.errors[0])

    def test_my_distributor_returns_own_profile(self, execute_query, user):
        dist = DistributorFactory(user=user, business_name="My Depot")
        DistributorFactory(business_name="Other Depot")

        result = execute_query("{ myDistributor { id businessName } }")
        assert result.errors is None
        assert result.data["myDistributor"]["id"] == str(dist.pk)
        assert result.data["myDistributor"]["businessName"] == "My Depot"


@pytest.mark.django_db
class TestDriverOnboarding:
    def _register(self, execute_query, depot, vehicle, email="driver@example.com"):
        return execute_query(
            """
            mutation RegisterDriver(
              $username: String!
              $password: String!
              $email: String!
              $fullName: String!
              $phoneNumber: String!
              $licenceNumber: String!
              $depotRegistrationNumber: String!
              $vehiclePlate: String
            ) {
              registerDriver(
                username: $username
                password: $password
                email: $email
                fullName: $fullName
                phoneNumber: $phoneNumber
                licenceNumber: $licenceNumber
                depotRegistrationNumber: $depotRegistrationNumber
                vehiclePlate: $vehiclePlate
                acceptTerms: true
              ) {
                ok
                driver {
                  id
                  fullName
                  isApproved
                  termsAcceptedAt
                  distributor { id businessName }
                  vehicle { id plateNumber }
                }
              }
            }
            """,
            {
                "username": email,
                "password": "securepass123",
                "email": email,
                "fullName": "Driver One",
                "phoneNumber": "+254712345678",
                "licenceNumber": f"DL-{email}",
                "depotRegistrationNumber": depot.registration_number,
                "vehiclePlate": vehicle.plate_number,
            },
        )

    def test_register_driver_joins_approved_depot(self, execute_query, user):
        from core.factories import DistributorFactory, VehicleFactory

        depot = DistributorFactory(user=user, is_approved=True)
        vehicle = VehicleFactory(distributor=depot)

        result = self._register(execute_query, depot, vehicle)
        assert result.errors is None
        payload = result.data["registerDriver"]
        assert payload["ok"] is True
        driver = payload["driver"]
        assert driver["isApproved"] is False
        assert driver["distributor"]["id"] == str(depot.pk)
        assert driver["vehicle"]["id"] == str(vehicle.pk)
        assert driver["termsAcceptedAt"] is not None

    def test_register_driver_rejects_unapproved_depot(self, execute_query):
        from core.factories import DistributorFactory, VehicleFactory

        depot = DistributorFactory(is_approved=False)
        vehicle = VehicleFactory(distributor=depot)

        result = self._register(execute_query, depot, vehicle)
        assert result.errors is not None
        assert "not been approved" in str(result.errors[0])

    def test_register_driver_without_depot(self, execute_query):
        from distributors.models import Driver

        result = execute_query(
            """
            mutation {
              registerDriver(
                username: "driver-no-depot@example.com"
                password: "securepass123"
                email: "driver-no-depot@example.com"
                fullName: "No Depot Driver"
                phoneNumber: "+254712345678"
                licenceNumber: "DL-NO-DEPOT"
                acceptTerms: true
              ) {
                ok
                driver {
                  id
                  isApproved
                  distributor { id }
                  vehicle { id }
                }
              }
            }
            """
        )
        assert result.errors is None
        driver = result.data["registerDriver"]["driver"]
        assert driver["distributor"] is None
        assert driver["vehicle"] is None
        assert Driver.objects.get(pk=driver["id"]).distributor_id is None

    def test_driver_can_link_depot_after_registration(self, execute_query, rf):
        from django.utils import timezone
        from core.dataloaders import DataLoaderRegistry
        from core.factories import DistributorFactory
        from distributors.models import Driver
        from lpgdel.schema import schema

        registered = execute_query(
            """
            mutation {
              registerDriver(
                username: "driver-link@example.com"
                password: "securepass123"
                email: "driver-link@example.com"
                fullName: "Link Driver"
                phoneNumber: "+254712345678"
                licenceNumber: "DL-LINK-DEPOT"
                acceptTerms: true
              ) {
                driver { id }
              }
            }
            """
        )
        assert registered.errors is None
        driver = Driver.objects.get(
            pk=registered.data["registerDriver"]["driver"]["id"]
        )
        driver.is_approved = True
        driver.approval_date = timezone.localdate()
        driver.save(update_fields=["is_approved", "approval_date"])

        depot = DistributorFactory(is_approved=True)
        request = rf.post("/graphql/")
        request.user = driver.user
        request.loaders = DataLoaderRegistry()

        result = schema.execute(
            """
            mutation SetDepot($number: String!) {
              setDriverDepot(depotRegistrationNumber: $number) {
                ok
                driver {
                  id
                  isApproved
                  approvalDate
                  distributor { id registrationNumber }
                }
              }
            }
            """,
            variable_values={"number": depot.registration_number},
            context_value=request,
        )
        assert result.errors is None
        payload = result.data["setDriverDepot"]["driver"]
        assert payload["distributor"]["id"] == str(depot.pk)
        assert payload["isApproved"] is False
        assert payload["approvalDate"] is None

        driver.refresh_from_db()
        assert driver.distributor_id == depot.pk
        assert driver.is_approved is False
        assert driver.approval_date is None
        assert driver.vehicle_id is None

    def test_depot_owner_can_approve_driver(self, execute_query, user):
        from core.factories import DistributorFactory, VehicleFactory
        from distributors.models import Driver

        depot = DistributorFactory(user=user, is_approved=True)
        vehicle = VehicleFactory(distributor=depot)
        registered = self._register(execute_query, depot, vehicle)
        driver_id = registered.data["registerDriver"]["driver"]["id"]

        result = execute_query(
            """
            mutation Approve($id: ID!) {
              approveDriver(driverId: $id) {
                ok
                driver { isApproved approvalDate }
              }
            }
            """,
            {"id": driver_id},
        )
        assert result.errors is None
        assert result.data["approveDriver"]["driver"]["isApproved"] is True
        driver = Driver.objects.get(pk=driver_id)
        assert driver.approval_date is not None

    def test_my_driver_and_transfers_scoped_to_driver(
        self, execute_query, rf, user
    ):
        from core.factories import DistributorFactory, VehicleFactory
        from core.dataloaders import DataLoaderRegistry
        from cylinders.models import InventoryTransfer
        from lpgdel.schema import schema

        depot = DistributorFactory(user=user, is_approved=True)
        vehicle = VehicleFactory(distributor=depot)
        registered = self._register(execute_query, depot, vehicle)
        driver_id = registered.data["registerDriver"]["driver"]["id"]

        driver_user = User.objects.get(username="driver@example.com")
        request = rf.post("/graphql/")
        request.user = driver_user
        request.loaders = DataLoaderRegistry()

        my_driver = schema.execute(
            "{ myDriver { id fullName distributor { id } vehicle { id } } }",
            context_value=request,
        )
        assert my_driver.errors is None
        assert my_driver.data["myDriver"]["id"] == driver_id

        InventoryTransfer.objects.create(
            transfer_type="distributor_to_vendor",
            confirmed_by=driver_user,
            from_distributor=depot,
        )
        transfers = schema.execute(
            "{ myDriverTransfers { id transferType } }",
            context_value=request,
        )
        assert transfers.errors is None
        assert transfers.data["myDriverTransfers"][0]["transferType"] == "DISTRIBUTOR_TO_VENDOR"


@pytest.mark.django_db
class TestDriverMovementAccess:
    def test_driver_can_only_move_stock_for_own_depot(
        self, rf, user
    ):
        from core.dataloaders import DataLoaderRegistry
        from core.factories import BrandFactory, DistributorFactory, VendorFactory
        from cylinders.models import CylinderInventory
        from distributors.models import Driver
        from lpgdel.schema import schema

        depot = DistributorFactory(is_approved=True)
        other_depot = DistributorFactory(is_approved=True)
        vendor = VendorFactory()
        brand = BrandFactory()

        driver_user = User.objects.create_user(
            username="movement-driver", password="testpass123"
        )
        Driver.objects.create(
            user=driver_user,
            distributor=depot,
            full_name="Movement Driver",
            phone_number="+254712345678",
            licence_number="DL-MOVE-001",
        )
        request = rf.post("/graphql/")
        request.user = driver_user
        request.loaders = DataLoaderRegistry()

        mutation = """
          mutation Move($fromId: ID!, $toId: ID!, $brandId: ID!) {
            recordInventoryTransfer(
              transferType: "distributor_to_vendor"
              fromId: $fromId
              toId: $toId
              items: [{
                brandId: $brandId
                cylinderSize: "13kg"
                cylinderStatus: "full"
                quantity: 1
              }]
            ) { ok }
          }
        """

        denied = schema.execute(
            mutation,
            variable_values={
                "fromId": str(other_depot.pk),
                "toId": str(vendor.pk),
                "brandId": str(brand.pk),
            },
            context_value=request,
        )
        assert denied.errors is not None
        assert "own depot" in str(denied.errors[0])

        CylinderInventory.objects.create(
            distributor=depot,
            brand=brand,
            cylinder_size="13kg",
            cylinder_status="full",
            count=5,
        )
        allowed = schema.execute(
            mutation,
            variable_values={
                "fromId": str(depot.pk),
                "toId": str(vendor.pk),
                "brandId": str(brand.pk),
            },
            context_value=request,
        )
        assert allowed.errors is None
        assert allowed.data["recordInventoryTransfer"]["ok"] is True
