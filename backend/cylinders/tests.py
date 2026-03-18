"""Tests for Cylinder models and GraphQL operations."""

import pytest
from core.factories import (
    BrandFactory, CylinderFactory, FillingPlantFactory,
    DistributorFactory, VendorFactory,
)
from cylinders.models import Cylinder, CylinderMovement, CylinderInventory


@pytest.mark.django_db
class TestCylinderModel:
    def test_create_cylinder(self):
        cyl = CylinderFactory(serial_number="CYL-TEST-001")
        assert cyl.pk is not None
        assert cyl.status == "empty"

    def test_serial_number_unique(self):
        CylinderFactory(serial_number="DUPE-001")
        with pytest.raises(Exception):
            CylinderFactory(serial_number="DUPE-001")

    def test_at_most_one_holder_constraint(self):
        """Cannot set two holders simultaneously."""
        plant = FillingPlantFactory()
        dist = DistributorFactory()
        brand = BrandFactory()
        from django.db import IntegrityError
        with pytest.raises(IntegrityError):
            Cylinder.objects.create(
                serial_number="BAD-001",
                brand=brand,
                size="13kg",
                current_plant=plant,
                current_distributor=dist,
            )


@pytest.mark.django_db
class TestCylinderMutations:
    def test_register_cylinder(self, execute_query):
        brand = BrandFactory()
        plant = FillingPlantFactory()
        result = execute_query(
            """
            mutation($brandId: ID!, $plantId: ID!) {
                registerCylinder(
                    serialNumber: "REG-001"
                    brandId: $brandId
                    size: "13kg"
                    currentPlantId: $plantId
                ) {
                    ok
                    cylinder { serialNumber status }
                }
            }
            """,
            variables={"brandId": str(brand.pk), "plantId": str(plant.pk)},
        )
        assert result.errors is None
        assert result.data["registerCylinder"]["ok"] is True
        assert result.data["registerCylinder"]["cylinder"]["serialNumber"] == "REG-001"

        # Inventory should be seeded
        inv = CylinderInventory.objects.get(
            plant=plant, brand=brand, cylinder_size="13kg", cylinder_status="empty"
        )
        assert inv.count == 1

    def test_record_cylinder_movement(self, execute_query):
        brand = BrandFactory()
        plant = FillingPlantFactory()
        dist = DistributorFactory()
        cyl = CylinderFactory(
            brand=brand, current_plant=plant,
            current_distributor=None, current_vendor=None,
            status="full",
        )
        # Seed inventory
        CylinderInventory.objects.create(
            plant=plant, brand=brand,
            cylinder_size="13kg", cylinder_status="full", count=1,
        )

        result = execute_query(
            """
            mutation($cylId: ID!, $fromId: ID!, $toId: ID!) {
                recordCylinderMovement(
                    cylinderId: $cylId
                    movementType: "plant_to_distributor"
                    fromId: $fromId
                    toId: $toId
                ) {
                    ok
                    cylinder { status }
                    movement { movementType }
                }
            }
            """,
            variables={
                "cylId": str(cyl.pk),
                "fromId": str(plant.pk),
                "toId": str(dist.pk),
            },
        )
        assert result.errors is None
        data = result.data["recordCylinderMovement"]
        assert data["ok"] is True
        assert data["cylinder"]["status"] == "IN_TRANSIT"
        assert data["movement"]["movementType"] == "PLANT_TO_DISTRIBUTOR"

        # Verify inventory adjustments
        plant_inv = CylinderInventory.objects.get(
            plant=plant, brand=brand, cylinder_size="13kg", cylinder_status="full"
        )
        assert plant_inv.count == 0

        dist_inv = CylinderInventory.objects.get(
            distributor=dist, brand=brand, cylinder_size="13kg"
        )
        assert dist_inv.count == 1


@pytest.mark.django_db
class TestCylinderQueries:
    def test_cylinder_by_serial(self, execute_query):
        cyl = CylinderFactory(serial_number="LOOKUP-001")
        result = execute_query(
            '{ cylinderBySerial(serialNumber: "LOOKUP-001") { serialNumber } }'
        )
        assert result.errors is None
        assert result.data["cylinderBySerial"]["serialNumber"] == "LOOKUP-001"

    def test_all_cylinders_filter_by_status(self, execute_query):
        CylinderFactory(status="full")
        CylinderFactory(status="empty")
        result = execute_query('{ allCylinders(status: "full") { status } }')
        assert result.errors is None
        assert len(result.data["allCylinders"]) == 1
