"""Tests for Cylinder models and GraphQL operations."""

import datetime

import pytest
from django.utils import timezone

from core.factories import (
    BrandFactory, CylinderFactory, FillingPlantFactory,
    DistributorFactory, VendorFactory,
    InventoryTransferFactory, InventoryTransferItemFactory,
    CylinderSafetyInspectionFactory,
)
from cylinders.models import (
    Cylinder, CylinderMovement, CylinderInventory,
    InventoryTransfer, InventoryTransferItem,
    CylinderSafetyInspection,
)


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


# =====================================================================
# Inventory Transfer tests (MVP primary flow)
# =====================================================================


@pytest.mark.django_db
class TestInventoryTransferModel:
    def test_create_transfer(self):
        transfer = InventoryTransferFactory()
        assert transfer.pk is not None
        assert transfer.transfer_number.startswith("TRF-")

    def test_transfer_number_auto_generated(self):
        t1 = InventoryTransferFactory()
        t2 = InventoryTransferFactory()
        assert t1.transfer_number != t2.transfer_number

    def test_transfer_with_items(self):
        transfer = InventoryTransferFactory()
        brand = BrandFactory()
        item = InventoryTransferItemFactory(
            transfer=transfer, brand=brand, quantity=20,
            cylinder_size="13kg", cylinder_status="full",
        )
        assert transfer.items.count() == 1
        assert item.quantity == 20

    def test_multi_brand_transfer(self):
        """A single transfer can carry items for multiple brands."""
        transfer = InventoryTransferFactory()
        brand_a = BrandFactory()
        brand_b = BrandFactory()
        InventoryTransferItemFactory(transfer=transfer, brand=brand_a, quantity=10)
        InventoryTransferItemFactory(transfer=transfer, brand=brand_b, quantity=5)
        assert transfer.items.count() == 2

    def test_at_most_one_source_constraint(self):
        """Cannot set two source holders simultaneously."""
        plant = FillingPlantFactory()
        dist = DistributorFactory()
        from django.db import IntegrityError
        with pytest.raises(IntegrityError):
            InventoryTransfer.objects.create(
                transfer_type="plant_to_distributor",
                from_plant=plant,
                from_distributor=dist,
            )

    def test_at_most_one_destination_constraint(self):
        """Cannot set two destination holders simultaneously."""
        dist = DistributorFactory()
        vendor = VendorFactory()
        from django.db import IntegrityError
        with pytest.raises(IntegrityError):
            InventoryTransfer.objects.create(
                transfer_type="distributor_to_vendor",
                to_distributor=dist,
                to_vendor=vendor,
            )


@pytest.mark.django_db
class TestRecordInventoryTransferMutation:

    MUTATION = """
        mutation($transferType: String!, $fromId: ID, $toId: ID, $orderId: ID,
                 $items: [TransferItemInput]!, $notes: String) {
            recordInventoryTransfer(
                transferType: $transferType
                fromId: $fromId
                toId: $toId
                orderId: $orderId
                items: $items
                notes: $notes
            ) {
                ok
                transfer {
                    transferNumber
                    transferType
                    status
                    items {
                        cylinderSize
                        cylinderStatus
                        quantity
                    }
                }
            }
        }
    """

    def test_plant_to_distributor_transfer(self, execute_query):
        brand = BrandFactory()
        plant = FillingPlantFactory()
        dist = DistributorFactory()

        # Seed plant inventory
        CylinderInventory.objects.create(
            plant=plant, brand=brand,
            cylinder_size="13kg", cylinder_status="full", count=100,
        )

        result = execute_query(
            self.MUTATION,
            variables={
                "transferType": "plant_to_distributor",
                "fromId": str(plant.pk),
                "toId": str(dist.pk),
                "items": [
                    {
                        "brandId": str(brand.pk),
                        "cylinderSize": "13kg",
                        "cylinderStatus": "full",
                        "quantity": 20,
                    }
                ],
                "notes": "Morning pickup",
            },
        )
        assert result.errors is None
        data = result.data["recordInventoryTransfer"]
        assert data["ok"] is True
        assert data["transfer"]["transferType"] == "PLANT_TO_DISTRIBUTOR"
        assert data["transfer"]["status"] == "CONFIRMED"
        assert len(data["transfer"]["items"]) == 1
        assert data["transfer"]["items"][0]["quantity"] == 20

        # Verify inventory adjustments
        plant_inv = CylinderInventory.objects.get(
            plant=plant, brand=brand, cylinder_size="13kg", cylinder_status="full",
        )
        assert plant_inv.count == 80

        dist_inv = CylinderInventory.objects.get(
            distributor=dist, brand=brand, cylinder_size="13kg", cylinder_status="full",
        )
        assert dist_inv.count == 20

    def test_distributor_to_vendor_transfer(self, execute_query):
        brand = BrandFactory()
        dist = DistributorFactory()
        vendor = VendorFactory()

        # Seed distributor inventory
        CylinderInventory.objects.create(
            distributor=dist, brand=brand,
            cylinder_size="13kg", cylinder_status="full", count=50,
        )

        result = execute_query(
            self.MUTATION,
            variables={
                "transferType": "distributor_to_vendor",
                "fromId": str(dist.pk),
                "toId": str(vendor.pk),
                "items": [
                    {
                        "brandId": str(brand.pk),
                        "cylinderSize": "13kg",
                        "cylinderStatus": "full",
                        "quantity": 10,
                    }
                ],
            },
        )
        assert result.errors is None
        data = result.data["recordInventoryTransfer"]
        assert data["ok"] is True

        # Verify inventory
        dist_inv = CylinderInventory.objects.get(
            distributor=dist, brand=brand, cylinder_size="13kg", cylinder_status="full",
        )
        assert dist_inv.count == 40

        vendor_inv = CylinderInventory.objects.get(
            vendor=vendor, brand=brand, cylinder_size="13kg", cylinder_status="full",
        )
        assert vendor_inv.count == 10

    def test_multi_brand_transfer(self, execute_query):
        """A single transfer can carry multiple brands."""
        brand_a = BrandFactory()
        brand_b = BrandFactory()
        plant = FillingPlantFactory()
        dist = DistributorFactory()

        CylinderInventory.objects.create(
            plant=plant, brand=brand_a,
            cylinder_size="13kg", cylinder_status="full", count=50,
        )
        CylinderInventory.objects.create(
            plant=plant, brand=brand_b,
            cylinder_size="6kg", cylinder_status="full", count=30,
        )

        result = execute_query(
            self.MUTATION,
            variables={
                "transferType": "plant_to_distributor",
                "fromId": str(plant.pk),
                "toId": str(dist.pk),
                "items": [
                    {
                        "brandId": str(brand_a.pk),
                        "cylinderSize": "13kg",
                        "cylinderStatus": "full",
                        "quantity": 20,
                    },
                    {
                        "brandId": str(brand_b.pk),
                        "cylinderSize": "6kg",
                        "cylinderStatus": "full",
                        "quantity": 15,
                    },
                ],
            },
        )
        assert result.errors is None
        data = result.data["recordInventoryTransfer"]
        assert data["ok"] is True
        assert len(data["transfer"]["items"]) == 2

        # Verify inventory adjustments for both brands
        plant_inv_a = CylinderInventory.objects.get(
            plant=plant, brand=brand_a, cylinder_size="13kg", cylinder_status="full",
        )
        assert plant_inv_a.count == 30

        plant_inv_b = CylinderInventory.objects.get(
            plant=plant, brand=brand_b, cylinder_size="6kg", cylinder_status="full",
        )
        assert plant_inv_b.count == 15

    def test_vendor_sale_no_destination(self, execute_query):
        """vendor_sale has no destination entity — just decrements vendor."""
        brand = BrandFactory()
        vendor = VendorFactory()

        CylinderInventory.objects.create(
            vendor=vendor, brand=brand,
            cylinder_size="6kg", cylinder_status="full", count=5,
        )

        result = execute_query(
            self.MUTATION,
            variables={
                "transferType": "vendor_sale",
                "fromId": str(vendor.pk),
                "items": [
                    {
                        "brandId": str(brand.pk),
                        "cylinderSize": "6kg",
                        "cylinderStatus": "full",
                        "quantity": 1,
                    }
                ],
            },
        )
        assert result.errors is None
        assert result.data["recordInventoryTransfer"]["ok"] is True

        vendor_inv = CylinderInventory.objects.get(
            vendor=vendor, brand=brand, cylinder_size="6kg", cylinder_status="full",
        )
        assert vendor_inv.count == 4

    def test_consumer_return_no_source(self, execute_query):
        """consumer_return has no source entity — just increments vendor."""
        brand = BrandFactory()
        vendor = VendorFactory()

        result = execute_query(
            self.MUTATION,
            variables={
                "transferType": "consumer_return",
                "toId": str(vendor.pk),
                "items": [
                    {
                        "brandId": str(brand.pk),
                        "cylinderSize": "6kg",
                        "cylinderStatus": "empty",
                        "quantity": 1,
                    }
                ],
            },
        )
        assert result.errors is None
        assert result.data["recordInventoryTransfer"]["ok"] is True

        vendor_inv = CylinderInventory.objects.get(
            vendor=vendor, brand=brand, cylinder_size="6kg", cylinder_status="empty",
        )
        assert vendor_inv.count == 1

    def test_transfer_linked_to_order(self, execute_query):
        from core.factories import OrderFactory
        brand = BrandFactory()
        dist = DistributorFactory()
        vendor = VendorFactory()
        order = OrderFactory(vendor=vendor, distributor=dist)

        CylinderInventory.objects.create(
            distributor=dist, brand=brand,
            cylinder_size="13kg", cylinder_status="full", count=30,
        )

        result = execute_query(
            self.MUTATION,
            variables={
                "transferType": "distributor_to_vendor",
                "fromId": str(dist.pk),
                "toId": str(vendor.pk),
                "orderId": str(order.pk),
                "items": [
                    {
                        "brandId": str(brand.pk),
                        "cylinderSize": "13kg",
                        "cylinderStatus": "full",
                        "quantity": 10,
                    }
                ],
            },
        )
        assert result.errors is None
        data = result.data["recordInventoryTransfer"]
        assert data["ok"] is True

        # Verify the transfer is linked to the order
        transfer = InventoryTransfer.objects.get(
            transfer_number=data["transfer"]["transferNumber"]
        )
        assert transfer.order_id == order.pk

    def test_invalid_transfer_type_rejected(self, execute_query):
        result = execute_query(
            self.MUTATION,
            variables={
                "transferType": "invalid_type",
                "items": [
                    {
                        "brandId": "1",
                        "cylinderSize": "13kg",
                        "cylinderStatus": "full",
                        "quantity": 1,
                    }
                ],
            },
        )
        assert result.errors is not None

    def test_empty_items_rejected(self, execute_query):
        result = execute_query(
            self.MUTATION,
            variables={
                "transferType": "plant_to_distributor",
                "fromId": "1",
                "toId": "1",
                "items": [],
            },
        )
        assert result.errors is not None

    def test_missing_from_id_rejected(self, execute_query):
        """plant_to_distributor requires from_id — omitting it should error."""
        dist = DistributorFactory()
        brand = BrandFactory()
        result = execute_query(
            self.MUTATION,
            variables={
                "transferType": "plant_to_distributor",
                "toId": str(dist.pk),
                "items": [
                    {
                        "brandId": str(brand.pk),
                        "cylinderSize": "13kg",
                        "cylinderStatus": "full",
                        "quantity": 1,
                    }
                ],
            },
        )
        assert result.errors is not None
        assert "requires from_id" in str(result.errors[0])

    def test_missing_to_id_rejected(self, execute_query):
        """plant_to_distributor requires to_id — omitting it should error."""
        plant = FillingPlantFactory()
        brand = BrandFactory()
        CylinderInventory.objects.create(
            plant=plant, brand=brand,
            cylinder_size="13kg", cylinder_status="full", count=10,
        )
        result = execute_query(
            self.MUTATION,
            variables={
                "transferType": "plant_to_distributor",
                "fromId": str(plant.pk),
                "items": [
                    {
                        "brandId": str(brand.pk),
                        "cylinderSize": "13kg",
                        "cylinderStatus": "full",
                        "quantity": 1,
                    }
                ],
            },
        )
        assert result.errors is not None
        assert "requires to_id" in str(result.errors[0])

    def test_extra_from_id_on_consumer_return_rejected(self, execute_query):
        """consumer_return has no source holder — providing from_id is an error."""
        vendor = VendorFactory()
        plant = FillingPlantFactory()
        brand = BrandFactory()
        result = execute_query(
            self.MUTATION,
            variables={
                "transferType": "consumer_return",
                "fromId": str(plant.pk),
                "toId": str(vendor.pk),
                "items": [
                    {
                        "brandId": str(brand.pk),
                        "cylinderSize": "6kg",
                        "cylinderStatus": "empty",
                        "quantity": 1,
                    }
                ],
            },
        )
        assert result.errors is not None
        assert "does not accept from_id" in str(result.errors[0])

    def test_insufficient_stock_rejected(self, execute_query):
        """Transfer more than available stock should fail and roll back."""
        brand = BrandFactory()
        dist = DistributorFactory()
        vendor = VendorFactory()

        # Seed distributor with only 3 cylinders
        CylinderInventory.objects.create(
            distributor=dist, brand=brand,
            cylinder_size="13kg", cylinder_status="full", count=3,
        )

        result = execute_query(
            self.MUTATION,
            variables={
                "transferType": "distributor_to_vendor",
                "fromId": str(dist.pk),
                "toId": str(vendor.pk),
                "items": [
                    {
                        "brandId": str(brand.pk),
                        "cylinderSize": "13kg",
                        "cylinderStatus": "full",
                        "quantity": 10,  # more than the 3 available
                    }
                ],
            },
        )
        # Should fail with an error
        assert result.errors is not None
        assert "Insufficient stock" in str(result.errors[0])

        # Inventory should be unchanged (transaction rolled back)
        dist_inv = CylinderInventory.objects.get(
            distributor=dist, brand=brand, cylinder_size="13kg", cylinder_status="full",
        )
        assert dist_inv.count == 3

        # No vendor inventory should have been created
        assert not CylinderInventory.objects.filter(
            vendor=vendor, brand=brand, cylinder_size="13kg",
        ).exists()

        # No transfer should have been persisted
        assert InventoryTransfer.objects.count() == 0

    def test_insufficient_stock_zero_inventory(self, execute_query):
        """Transfer from holder with no inventory at all should fail."""
        brand = BrandFactory()
        plant = FillingPlantFactory()
        dist = DistributorFactory()

        # No inventory seeded at all
        result = execute_query(
            self.MUTATION,
            variables={
                "transferType": "plant_to_distributor",
                "fromId": str(plant.pk),
                "toId": str(dist.pk),
                "items": [
                    {
                        "brandId": str(brand.pk),
                        "cylinderSize": "6kg",
                        "cylinderStatus": "full",
                        "quantity": 1,
                    }
                ],
            },
        )
        assert result.errors is not None
        assert "Insufficient stock" in str(result.errors[0])


@pytest.mark.django_db
class TestInventoryTransferQueries:

    def test_query_transfer_by_number(self, execute_query):
        transfer = InventoryTransferFactory()
        brand = BrandFactory()
        InventoryTransferItemFactory(
            transfer=transfer, brand=brand, quantity=5,
        )

        result = execute_query(
            """
            query($tn: String!) {
                inventoryTransfer(transferNumber: $tn) {
                    transferNumber
                    transferType
                    items { quantity cylinderSize }
                }
            }
            """,
            variables={"tn": transfer.transfer_number},
        )
        assert result.errors is None
        data = result.data["inventoryTransfer"]
        assert data["transferNumber"] == transfer.transfer_number
        assert len(data["items"]) == 1
        assert data["items"][0]["quantity"] == 5

    def test_query_transfers_by_holder(self, execute_query):
        dist = DistributorFactory()
        t1 = InventoryTransferFactory(
            transfer_type="plant_to_distributor",
            to_distributor=dist,
        )
        t2 = InventoryTransferFactory(
            transfer_type="distributor_to_vendor",
            from_distributor=dist,
        )
        # Unrelated transfer
        InventoryTransferFactory()

        result = execute_query(
            """
            query($holderId: ID!, $holderType: String!) {
                inventoryTransfers(holderId: $holderId, holderType: $holderType) {
                    transferNumber
                }
            }
            """,
            variables={"holderId": str(dist.pk), "holderType": "distributor"},
        )
        assert result.errors is None
        numbers = {t["transferNumber"] for t in result.data["inventoryTransfers"]}
        assert t1.transfer_number in numbers
        assert t2.transfer_number in numbers
        assert len(numbers) == 2

    def test_query_transfers_by_date_range(self, execute_query):
        """Verify date_from / date_to filtering works."""
        import datetime
        t1 = InventoryTransferFactory()

        today = datetime.date.today().isoformat()
        result = execute_query(
            """
            query($dateFrom: Date!, $dateTo: Date!) {
                inventoryTransfers(dateFrom: $dateFrom, dateTo: $dateTo) {
                    transferNumber
                }
            }
            """,
            variables={"dateFrom": today, "dateTo": today},
        )
        assert result.errors is None
        numbers = {t["transferNumber"] for t in result.data["inventoryTransfers"]}
        assert t1.transfer_number in numbers

    def test_query_transfers_date_range_excludes(self, execute_query):
        """Transfers outside the date range should not appear."""
        InventoryTransferFactory()

        result = execute_query(
            """
            query {
                inventoryTransfers(dateFrom: "2020-01-01", dateTo: "2020-01-02") {
                    transferNumber
                }
            }
            """,
        )
        assert result.errors is None
        assert len(result.data["inventoryTransfers"]) == 0

    def test_invalid_holder_type_rejected(self, execute_query):
        """Invalid holder_type should raise a user-facing error."""
        result = execute_query(
            """
            query {
                inventoryTransfers(holderType: "admin__user", holderId: "1") {
                    transferNumber
                }
            }
            """,
        )
        assert result.errors is not None
        assert "Invalid holder_type" in str(result.errors[0])


@pytest.mark.django_db
class TestBackwardCompatibility:
    """Ensure per-cylinder operations still work alongside inventory transfers."""

    def test_old_cylinder_queries_still_work(self, execute_query):
        cyl = CylinderFactory(serial_number="COMPAT-001")
        result = execute_query(
            '{ cylinderBySerial(serialNumber: "COMPAT-001") { serialNumber } }'
        )
        assert result.errors is None
        assert result.data["cylinderBySerial"]["serialNumber"] == "COMPAT-001"

    def test_old_register_cylinder_still_works(self, execute_query):
        brand = BrandFactory()
        plant = FillingPlantFactory()
        result = execute_query(
            """
            mutation($brandId: ID!, $plantId: ID!) {
                registerCylinder(
                    serialNumber: "COMPAT-REG-001"
                    brandId: $brandId
                    size: "13kg"
                    currentPlantId: $plantId
                ) {
                    ok
                    cylinder { serialNumber }
                }
            }
            """,
            variables={"brandId": str(brand.pk), "plantId": str(plant.pk)},
        )
        assert result.errors is None
        assert result.data["registerCylinder"]["ok"] is True

    def test_old_record_movement_still_works(self, execute_query):
        brand = BrandFactory()
        plant = FillingPlantFactory()
        dist = DistributorFactory()
        cyl = CylinderFactory(
            brand=brand, current_plant=plant,
            current_distributor=None, current_vendor=None,
            status="full",
        )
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
        assert result.data["recordCylinderMovement"]["ok"] is True


# =====================================================================
# BCRM Safety Inspection tests
# =====================================================================


@pytest.mark.django_db
class TestCylinderSafetyInspectionModel:
    def test_create_inspection(self):
        inspection = CylinderSafetyInspectionFactory()
        assert inspection.pk is not None
        assert inspection.result == "pass"
        assert inspection.valve_ok is True

    def test_fail_inspection(self):
        inspection = CylinderSafetyInspectionFactory(result="fail", valve_ok=False)
        assert inspection.result == "fail"
        assert inspection.valve_ok is False

    def test_conditional_inspection(self):
        inspection = CylinderSafetyInspectionFactory(
            result="conditional", body_ok=False,
        )
        assert inspection.result == "conditional"
        assert inspection.body_ok is False

    def test_inspection_linked_to_cylinder(self):
        cyl = CylinderFactory(serial_number="INSP-001")
        inspection = CylinderSafetyInspectionFactory(cylinder=cyl)
        assert inspection.cylinder == cyl
        assert cyl.inspections.count() == 1

    def test_inspection_linked_to_plant(self):
        plant = FillingPlantFactory()
        inspection = CylinderSafetyInspectionFactory(plant=plant)
        assert inspection.plant == plant

    def test_inspection_interval_days(self):
        assert CylinderSafetyInspection.INSPECTION_INTERVAL_DAYS == 365 * 5


@pytest.mark.django_db
class TestRecordSafetyInspectionMutation:
    MUTATION = """
        mutation(
            $cylinderId: ID!
            $result: String!
            $inspectorName: String!
            $plantId: ID
            $notes: String
            $valveOk: Boolean
            $bodyOk: Boolean
            $weightOk: Boolean
            $markingsOk: Boolean
            $expiryDateOk: Boolean
        ) {
            recordSafetyInspection(
                cylinderId: $cylinderId
                result: $result
                inspectorName: $inspectorName
                plantId: $plantId
                notes: $notes
                valveOk: $valveOk
                bodyOk: $bodyOk
                weightOk: $weightOk
                markingsOk: $markingsOk
                expiryDateOk: $expiryDateOk
            ) {
                ok
                inspection {
                    result
                    inspectorName
                    valveOk
                    bodyOk
                    weightOk
                    markingsOk
                    expiryDateOk
                    notes
                }
                cylinder {
                    status
                    lastInspectionDate
                    isActive
                }
            }
        }
    """

    def test_pass_inspection(self, execute_query):
        cyl = CylinderFactory(
            status="empty", current_distributor=None, current_vendor=None,
        )
        result = execute_query(
            self.MUTATION,
            variables={
                "cylinderId": str(cyl.pk),
                "result": "pass",
                "inspectorName": "John Inspector",
                "notes": "All good",
            },
        )
        assert result.errors is None
        data = result.data["recordSafetyInspection"]
        assert data["ok"] is True
        assert data["inspection"]["result"] == "PASS"
        assert data["inspection"]["inspectorName"] == "John Inspector"
        assert data["cylinder"]["status"] == "EMPTY"
        assert data["cylinder"]["isActive"] is True
        assert data["cylinder"]["lastInspectionDate"] is not None

    def test_fail_inspection_condemns_cylinder(self, execute_query):
        plant = FillingPlantFactory()
        brand = BrandFactory()
        cyl = CylinderFactory(
            brand=brand, status="empty", current_plant=plant,
            current_distributor=None, current_vendor=None,
        )
        # Seed inventory so we can verify decrement
        CylinderInventory.objects.create(
            plant=plant, brand=brand,
            cylinder_size="13kg", cylinder_status="empty", count=5,
        )
        result = execute_query(
            self.MUTATION,
            variables={
                "cylinderId": str(cyl.pk),
                "result": "fail",
                "inspectorName": "Jane Inspector",
                "plantId": str(plant.pk),
                "valveOk": False,
                "bodyOk": False,
            },
        )
        assert result.errors is None
        data = result.data["recordSafetyInspection"]
        assert data["ok"] is True
        assert data["inspection"]["result"] == "FAIL"
        assert data["inspection"]["valveOk"] is False
        assert data["inspection"]["bodyOk"] is False
        assert data["cylinder"]["status"] == "CONDEMNED"
        assert data["cylinder"]["isActive"] is False

        # Verify in DB: condemned, deactivated, holder cleared
        cyl.refresh_from_db()
        assert cyl.status == "condemned"
        assert cyl.is_active is False
        assert cyl.current_plant is None
        assert cyl.current_distributor is None
        assert cyl.current_vendor is None

        # Verify inventory decremented
        inv = CylinderInventory.objects.get(
            plant=plant, brand=brand,
            cylinder_size="13kg", cylinder_status="empty",
        )
        assert inv.count == 4

    def test_conditional_inspection_does_not_condemn(self, execute_query):
        cyl = CylinderFactory(
            status="empty", current_distributor=None, current_vendor=None,
        )
        result = execute_query(
            self.MUTATION,
            variables={
                "cylinderId": str(cyl.pk),
                "result": "conditional",
                "inspectorName": "Test Inspector",
                "markingsOk": False,
            },
        )
        assert result.errors is None
        data = result.data["recordSafetyInspection"]
        assert data["ok"] is True
        assert data["cylinder"]["status"] == "EMPTY"
        assert data["cylinder"]["isActive"] is True

    def test_inspection_with_plant(self, execute_query):
        plant = FillingPlantFactory()
        cyl = CylinderFactory(
            status="empty", current_plant=plant,
            current_distributor=None, current_vendor=None,
        )
        result = execute_query(
            self.MUTATION,
            variables={
                "cylinderId": str(cyl.pk),
                "result": "pass",
                "inspectorName": "Plant Inspector",
                "plantId": str(plant.pk),
            },
        )
        assert result.errors is None
        data = result.data["recordSafetyInspection"]
        assert data["ok"] is True

        # Verify inspection linked to plant
        inspection = CylinderSafetyInspection.objects.get(cylinder=cyl)
        assert inspection.plant_id == plant.pk

    def test_invalid_result_rejected(self, execute_query):
        cyl = CylinderFactory(
            status="empty", current_distributor=None, current_vendor=None,
        )
        result = execute_query(
            self.MUTATION,
            variables={
                "cylinderId": str(cyl.pk),
                "result": "invalid_result",
                "inspectorName": "Test Inspector",
            },
        )
        assert result.errors is not None
        assert "Invalid result" in str(result.errors[0])

    def test_updates_last_inspection_date(self, execute_query):
        cyl = CylinderFactory(
            status="empty", current_distributor=None, current_vendor=None,
            last_inspection_date=None,
        )
        result = execute_query(
            self.MUTATION,
            variables={
                "cylinderId": str(cyl.pk),
                "result": "pass",
                "inspectorName": "Test Inspector",
            },
        )
        assert result.errors is None
        cyl.refresh_from_db()
        assert cyl.last_inspection_date == timezone.now().date()


# =====================================================================
# BCRM Cylinder Scanning tests (Phase 2 QR-based, backward compatible)
# =====================================================================


@pytest.mark.django_db
class TestScanCylinderMutation:
    MUTATION = """
        mutation(
            $serialNumber: String!
            $action: String!
            $locationId: ID
            $notes: String
        ) {
            scanCylinder(
                serialNumber: $serialNumber
                action: $action
                locationId: $locationId
                notes: $notes
            ) {
                ok
                message
                cylinder {
                    serialNumber
                    status
                    lastKnownLocation
                }
                movement {
                    movementType
                }
            }
        }
    """

    def test_dispatch_from_plant(self, execute_query):
        plant = FillingPlantFactory()
        dist = DistributorFactory()
        brand = BrandFactory()
        cyl = CylinderFactory(
            serial_number="SCAN-001", brand=brand,
            current_plant=plant, current_distributor=None, current_vendor=None,
            status="full",
        )
        CylinderInventory.objects.create(
            plant=plant, brand=brand,
            cylinder_size="13kg", cylinder_status="full", count=5,
        )

        result = execute_query(
            self.MUTATION,
            variables={
                "serialNumber": "SCAN-001",
                "action": "dispatch_from_plant",
                "locationId": str(dist.pk),
            },
        )
        assert result.errors is None
        data = result.data["scanCylinder"]
        assert data["ok"] is True
        assert "SCAN-001" in data["message"]
        assert data["movement"]["movementType"] == "PLANT_TO_DISTRIBUTOR"

    def test_deliver_to_vendor(self, execute_query):
        dist = DistributorFactory()
        vendor = VendorFactory()
        brand = BrandFactory()
        cyl = CylinderFactory(
            serial_number="SCAN-002", brand=brand,
            current_plant=None, current_distributor=dist, current_vendor=None,
            status="full",
        )
        CylinderInventory.objects.create(
            distributor=dist, brand=brand,
            cylinder_size="13kg", cylinder_status="full", count=3,
        )

        result = execute_query(
            self.MUTATION,
            variables={
                "serialNumber": "SCAN-002",
                "action": "deliver_to_vendor",
                "locationId": str(vendor.pk),
            },
        )
        assert result.errors is None
        data = result.data["scanCylinder"]
        assert data["ok"] is True
        assert data["movement"]["movementType"] == "DISTRIBUTOR_TO_VENDOR"

    def test_condemn_cylinder(self, execute_query):
        vendor = VendorFactory()
        brand = BrandFactory()
        cyl = CylinderFactory(
            serial_number="SCAN-CONDEMN", brand=brand,
            current_plant=None, current_distributor=None, current_vendor=vendor,
            status="empty",
        )
        # Seed inventory to verify decrement
        CylinderInventory.objects.create(
            vendor=vendor, brand=brand,
            cylinder_size="13kg", cylinder_status="empty", count=3,
        )
        result = execute_query(
            self.MUTATION,
            variables={
                "serialNumber": "SCAN-CONDEMN",
                "action": "condemn",
            },
        )
        assert result.errors is None
        data = result.data["scanCylinder"]
        assert data["ok"] is True
        assert data["cylinder"]["status"] == "CONDEMNED"
        assert data["movement"] is None   # No movement for condemn

        # Verify is_active set to False and holder cleared
        cyl.refresh_from_db()
        assert cyl.is_active is False
        assert cyl.current_vendor is None

        # Verify inventory decremented
        inv = CylinderInventory.objects.get(
            vendor=vendor, brand=brand,
            cylinder_size="13kg", cylinder_status="empty",
        )
        assert inv.count == 2

    def test_mark_lost(self, execute_query):
        dist = DistributorFactory()
        brand = BrandFactory()
        cyl = CylinderFactory(
            serial_number="SCAN-LOST", brand=brand,
            current_plant=None, current_distributor=dist, current_vendor=None,
            status="full",
        )
        CylinderInventory.objects.create(
            distributor=dist, brand=brand,
            cylinder_size="13kg", cylinder_status="full", count=5,
        )
        result = execute_query(
            self.MUTATION,
            variables={
                "serialNumber": "SCAN-LOST",
                "action": "mark_lost",
            },
        )
        assert result.errors is None
        data = result.data["scanCylinder"]
        assert data["ok"] is True
        assert data["cylinder"]["status"] == "LOST"

        cyl.refresh_from_db()
        assert cyl.status == "lost"
        assert cyl.is_active is False
        assert cyl.current_plant is None
        assert cyl.current_distributor is None
        assert cyl.current_vendor is None

        # Verify inventory decremented
        inv = CylinderInventory.objects.get(
            distributor=dist, brand=brand,
            cylinder_size="13kg", cylinder_status="full",
        )
        assert inv.count == 4

    def test_invalid_action_rejected(self, execute_query):
        cyl = CylinderFactory(
            serial_number="SCAN-BAD",
            current_plant=None, current_distributor=None, current_vendor=None,
        )
        result = execute_query(
            self.MUTATION,
            variables={
                "serialNumber": "SCAN-BAD",
                "action": "completely_invalid",
            },
        )
        assert result.errors is not None
        assert "Invalid scan action" in str(result.errors[0])

    def test_inactive_cylinder_rejected(self, execute_query):
        cyl = CylinderFactory(
            serial_number="SCAN-INACTIVE",
            current_plant=None, current_distributor=None, current_vendor=None,
            is_active=False,
        )
        result = execute_query(
            self.MUTATION,
            variables={
                "serialNumber": "SCAN-INACTIVE",
                "action": "condemn",
            },
        )
        assert result.errors is not None
        assert "not found or inactive" in str(result.errors[0])

    def test_nonexistent_cylinder_rejected(self, execute_query):
        result = execute_query(
            self.MUTATION,
            variables={
                "serialNumber": "DOES-NOT-EXIST",
                "action": "condemn",
            },
        )
        assert result.errors is not None
        assert "not found or inactive" in str(result.errors[0])

    def test_action_requires_location_id(self, execute_query):
        """deliver_to_vendor needs a destination location_id."""
        dist = DistributorFactory()
        brand = BrandFactory()
        cyl = CylinderFactory(
            serial_number="SCAN-NOLOC", brand=brand,
            current_plant=None, current_distributor=dist, current_vendor=None,
            status="full",
        )
        result = execute_query(
            self.MUTATION,
            variables={
                "serialNumber": "SCAN-NOLOC",
                "action": "deliver_to_vendor",
                # location_id intentionally omitted
            },
        )
        assert result.errors is not None
        assert "requires location_id" in str(result.errors[0])

    def test_cylinder_not_at_expected_holder(self, execute_query):
        """dispatch_from_plant requires cylinder to be at a plant."""
        dist = DistributorFactory()
        brand = BrandFactory()
        cyl = CylinderFactory(
            serial_number="SCAN-WRONG-HOLDER", brand=brand,
            current_plant=None, current_distributor=dist, current_vendor=None,
            status="full",
        )
        result = execute_query(
            self.MUTATION,
            variables={
                "serialNumber": "SCAN-WRONG-HOLDER",
                "action": "dispatch_from_plant",
                "locationId": str(dist.pk),
            },
        )
        assert result.errors is not None
        assert "not currently at a" in str(result.errors[0])


# =====================================================================
# BCRM Batch Processing tests
# =====================================================================


@pytest.mark.django_db
class TestProcessBatchMutation:
    MUTATION = """
        mutation($scans: [CylinderScanInput]!) {
            processBatch(scans: $scans) {
                batchId
                processedCount
                failedCount
                results {
                    serialNumber
                    ok
                    error
                }
            }
        }
    """

    def test_batch_mixed_success_and_failure(self, execute_query):
        """Some scans succeed, some fail — failures don't affect successes."""
        cyl = CylinderFactory(
            serial_number="BATCH-OK",
            current_plant=None, current_distributor=None, current_vendor=None,
            status="empty",
        )

        result = execute_query(
            self.MUTATION,
            variables={
                "scans": [
                    {"serialNumber": "BATCH-OK", "action": "condemn"},
                    {"serialNumber": "BATCH-MISSING", "action": "condemn"},
                ],
            },
        )
        assert result.errors is None
        data = result.data["processBatch"]
        assert data["batchId"].startswith("BATCH-")
        assert data["processedCount"] == 1
        assert data["failedCount"] == 1
        assert len(data["results"]) == 2

        # Check individual results
        results_by_sn = {r["serialNumber"]: r for r in data["results"]}
        assert results_by_sn["BATCH-OK"]["ok"] is True
        assert results_by_sn["BATCH-OK"]["error"] is None
        assert results_by_sn["BATCH-MISSING"]["ok"] is False
        assert "not found" in results_by_sn["BATCH-MISSING"]["error"]

        # Verify the successful one was actually processed
        cyl.refresh_from_db()
        assert cyl.status == "condemned"

    def test_batch_all_successful(self, execute_query):
        CylinderFactory(
            serial_number="BATCH-A",
            current_plant=None, current_distributor=None, current_vendor=None,
            status="empty",
        )
        CylinderFactory(
            serial_number="BATCH-B",
            current_plant=None, current_distributor=None, current_vendor=None,
            status="full",
        )

        result = execute_query(
            self.MUTATION,
            variables={
                "scans": [
                    {"serialNumber": "BATCH-A", "action": "mark_lost"},
                    {"serialNumber": "BATCH-B", "action": "condemn"},
                ],
            },
        )
        assert result.errors is None
        data = result.data["processBatch"]
        assert data["processedCount"] == 2
        assert data["failedCount"] == 0

    def test_empty_batch(self, execute_query):
        result = execute_query(
            self.MUTATION,
            variables={"scans": []},
        )
        assert result.errors is None
        data = result.data["processBatch"]
        assert data["processedCount"] == 0
        assert data["failedCount"] == 0
        assert data["results"] == []


# =====================================================================
# BCRM Compliance Report tests
# =====================================================================


@pytest.mark.django_db
class TestBCRMComplianceReport:
    QUERY = """
        query($brandId: ID!, $startDate: Date!, $endDate: Date!) {
            bcrmComplianceReport(
                brandId: $brandId
                startDate: $startDate
                endDate: $endDate
            ) {
                totalCylinders
                cylindersInCirculation
                missingCylinders
                condemnedCylinders
                inspectionOverdueCount
                safetyInspectionsPerformed
                safetyFailures
                unauthorizedMovements
                complianceScore
            }
        }
    """

    def test_basic_compliance_report(self, execute_query):
        brand = BrandFactory()
        plant = FillingPlantFactory()
        # Create active cylinders of various statuses
        CylinderFactory(
            brand=brand, current_plant=plant,
            current_distributor=None, current_vendor=None,
            status="full",
        )
        CylinderFactory(
            brand=brand, current_plant=plant,
            current_distributor=None, current_vendor=None,
            status="empty",
        )
        # One lost
        CylinderFactory(
            brand=brand,
            current_plant=None, current_distributor=None, current_vendor=None,
            status="lost",
        )

        today = datetime.date.today().isoformat()
        result = execute_query(
            self.QUERY,
            variables={
                "brandId": str(brand.pk),
                "startDate": today,
                "endDate": today,
            },
        )
        assert result.errors is None
        metrics = result.data["bcrmComplianceReport"]
        assert metrics["totalCylinders"] == 3
        assert metrics["cylindersInCirculation"] == 2
        assert metrics["missingCylinders"] == 1
        assert metrics["condemnedCylinders"] == 0
        # No inspections performed → all should be overdue
        assert metrics["inspectionOverdueCount"] == 3
        assert metrics["safetyInspectionsPerformed"] == 0
        assert metrics["safetyFailures"] == 0
        assert metrics["unauthorizedMovements"] == 0
        assert isinstance(metrics["complianceScore"], float)

    def test_compliance_with_inspections(self, execute_query):
        brand = BrandFactory()
        plant = FillingPlantFactory()
        cyl = CylinderFactory(
            brand=brand, current_plant=plant,
            current_distributor=None, current_vendor=None,
            status="full",
        )
        # Pass inspection
        CylinderSafetyInspectionFactory(
            cylinder=cyl, result="pass", plant=plant,
        )
        # Fail inspection
        cyl2 = CylinderFactory(
            brand=brand, current_plant=plant,
            current_distributor=None, current_vendor=None,
            status="condemned", is_active=True,
        )
        CylinderSafetyInspectionFactory(
            cylinder=cyl2, result="fail",
        )

        today = datetime.date.today().isoformat()
        result = execute_query(
            self.QUERY,
            variables={
                "brandId": str(brand.pk),
                "startDate": today,
                "endDate": today,
            },
        )
        assert result.errors is None
        metrics = result.data["bcrmComplianceReport"]
        assert metrics["totalCylinders"] == 2
        assert metrics["safetyInspectionsPerformed"] == 2
        assert metrics["safetyFailures"] == 1

    def test_zero_cylinders_edge_case(self, execute_query):
        brand = BrandFactory()
        today = datetime.date.today().isoformat()
        result = execute_query(
            self.QUERY,
            variables={
                "brandId": str(brand.pk),
                "startDate": today,
                "endDate": today,
            },
        )
        assert result.errors is None
        metrics = result.data["bcrmComplianceReport"]
        assert metrics["totalCylinders"] == 0
        assert metrics["complianceScore"] == 100.0

    def test_compliance_score_range(self, execute_query):
        """Compliance score must be between 0 and 100."""
        brand = BrandFactory()
        plant = FillingPlantFactory()
        # Create 10 active cylinders
        for i in range(10):
            CylinderFactory(
                brand=brand, current_plant=plant,
                current_distributor=None, current_vendor=None,
                status="full",
            )

        today = datetime.date.today().isoformat()
        result = execute_query(
            self.QUERY,
            variables={
                "brandId": str(brand.pk),
                "startDate": today,
                "endDate": today,
            },
        )
        assert result.errors is None
        score = result.data["bcrmComplianceReport"]["complianceScore"]
        assert 0 <= score <= 100


# =====================================================================
# BCRM Overdue Inspections query tests
# =====================================================================


@pytest.mark.django_db
class TestOverdueInspections:
    QUERY = """
        query($brandId: ID, $daysOverdue: Int, $limit: Int) {
            overdueInspections(
                brandId: $brandId
                daysOverdue: $daysOverdue
                limit: $limit
            ) {
                serialNumber
                isInspectionOverdue
            }
        }
    """

    def test_never_inspected_is_overdue(self, execute_query):
        cyl = CylinderFactory(
            serial_number="OVERDUE-NEVER",
            current_distributor=None, current_vendor=None,
            status="full",
        )
        result = execute_query(self.QUERY, variables={})
        assert result.errors is None
        serials = [c["serialNumber"] for c in result.data["overdueInspections"]]
        assert "OVERDUE-NEVER" in serials

    def test_recently_inspected_not_overdue(self, execute_query):
        cyl = CylinderFactory(
            serial_number="RECENT-INSP",
            current_distributor=None, current_vendor=None,
            status="full",
        )
        CylinderSafetyInspectionFactory(cylinder=cyl, result="pass")

        # With default threshold (5 years), recently inspected is NOT overdue
        result = execute_query(self.QUERY, variables={})
        assert result.errors is None
        serials = [c["serialNumber"] for c in result.data["overdueInspections"]]
        assert "RECENT-INSP" not in serials

    def test_overdue_with_custom_days(self, execute_query):
        """Use a 0-day threshold so every cylinder without today's pass is overdue."""
        cyl = CylinderFactory(
            serial_number="CUSTOM-DAYS",
            current_distributor=None, current_vendor=None,
            status="full",
        )
        # Inspection was 2 days ago
        CylinderSafetyInspectionFactory(
            cylinder=cyl, result="pass",
            inspected_at=timezone.now() - datetime.timedelta(days=2),
        )
        result = execute_query(self.QUERY, variables={"daysOverdue": 1})
        assert result.errors is None
        serials = [c["serialNumber"] for c in result.data["overdueInspections"]]
        assert "CUSTOM-DAYS" in serials

    def test_filter_by_brand(self, execute_query):
        brand_a = BrandFactory()
        brand_b = BrandFactory()
        CylinderFactory(
            serial_number="BRAND-A", brand=brand_a,
            current_distributor=None, current_vendor=None,
            status="full",
        )
        CylinderFactory(
            serial_number="BRAND-B", brand=brand_b,
            current_distributor=None, current_vendor=None,
            status="full",
        )

        result = execute_query(
            self.QUERY, variables={"brandId": str(brand_a.pk)},
        )
        assert result.errors is None
        serials = [c["serialNumber"] for c in result.data["overdueInspections"]]
        assert "BRAND-A" in serials
        assert "BRAND-B" not in serials

    def test_condemned_excluded_from_overdue(self, execute_query):
        CylinderFactory(
            serial_number="CONDEMNED-SKIP",
            current_plant=None, current_distributor=None, current_vendor=None,
            status="condemned",
        )
        result = execute_query(self.QUERY, variables={})
        assert result.errors is None
        serials = [c["serialNumber"] for c in result.data["overdueInspections"]]
        assert "CONDEMNED-SKIP" not in serials


# =====================================================================
# BCRM Missing Cylinders query tests
# =====================================================================


@pytest.mark.django_db
class TestMissingCylinders:
    QUERY = """
        query($brandId: ID, $daysMissing: Int, $limit: Int) {
            missingCylinders(
                brandId: $brandId
                daysMissing: $daysMissing
                limit: $limit
            ) {
                serialNumber
                status
            }
        }
    """

    def test_lost_status_shows_as_missing(self, execute_query):
        """Lost cylinders appear in missing report even when is_active=False."""
        cyl = CylinderFactory(
            serial_number="LOST-001",
            current_plant=None, current_distributor=None, current_vendor=None,
            status="lost", is_active=False,
        )
        result = execute_query(self.QUERY, variables={"daysMissing": 0})
        assert result.errors is None
        serials = [c["serialNumber"] for c in result.data["missingCylinders"]]
        assert "LOST-001" in serials

    def test_stale_cylinder_shows_as_missing(self, execute_query):
        """Cylinder with no movement for > days_missing is flagged."""
        plant = FillingPlantFactory()
        cyl = CylinderFactory(
            serial_number="STALE-001",
            current_plant=plant, current_distributor=None, current_vendor=None,
            status="full",
        )
        # Override created_at to be old
        Cylinder.objects.filter(pk=cyl.pk).update(
            created_at=timezone.now() - datetime.timedelta(days=60),
        )
        result = execute_query(self.QUERY, variables={"daysMissing": 30})
        assert result.errors is None
        serials = [c["serialNumber"] for c in result.data["missingCylinders"]]
        assert "STALE-001" in serials

    def test_recent_cylinder_not_missing(self, execute_query):
        """Cylinder just created is not flagged."""
        CylinderFactory(
            serial_number="FRESH-001",
            current_distributor=None, current_vendor=None,
            status="full",
        )
        result = execute_query(self.QUERY, variables={"daysMissing": 30})
        assert result.errors is None
        serials = [c["serialNumber"] for c in result.data["missingCylinders"]]
        assert "FRESH-001" not in serials

    def test_filter_by_brand(self, execute_query):
        brand_a = BrandFactory()
        brand_b = BrandFactory()
        CylinderFactory(
            serial_number="MISS-A", brand=brand_a,
            current_plant=None, current_distributor=None, current_vendor=None,
            status="lost", is_active=False,
        )
        CylinderFactory(
            serial_number="MISS-B", brand=brand_b,
            current_plant=None, current_distributor=None, current_vendor=None,
            status="lost", is_active=False,
        )

        result = execute_query(
            self.QUERY,
            variables={"brandId": str(brand_a.pk), "daysMissing": 0},
        )
        assert result.errors is None
        serials = [c["serialNumber"] for c in result.data["missingCylinders"]]
        assert "MISS-A" in serials
        assert "MISS-B" not in serials


# =====================================================================
# BCRM + Cylinder by QR query test
# =====================================================================


@pytest.mark.django_db
class TestCylinderByQR:
    def test_lookup_by_qr_code(self, execute_query):
        cyl = CylinderFactory(
            serial_number="QR-TEST",
            current_distributor=None, current_vendor=None,
        )
        result = execute_query(
            """
            query($qr: String!) {
                cylinderByQr(qrCode: $qr) {
                    serialNumber
                }
            }
            """,
            variables={"qr": str(cyl.qr_code)},
        )
        assert result.errors is None
        assert result.data["cylinderByQr"]["serialNumber"] == "QR-TEST"

    def test_qr_not_found(self, execute_query):
        result = execute_query(
            """
            query {
                cylinderByQr(qrCode: "00000000-0000-0000-0000-000000000000") {
                    serialNumber
                }
            }
            """,
        )
        assert result.errors is None
        assert result.data["cylinderByQr"] is None


# =====================================================================
# BCRM Computed fields on CylinderType
# =====================================================================


@pytest.mark.django_db
class TestCylinderComputedFields:
    def test_days_since_last_movement(self, execute_query):
        cyl = CylinderFactory(
            serial_number="DAYS-001",
            current_distributor=None, current_vendor=None,
        )
        result = execute_query(
            """
            query($sn: String!) {
                cylinderBySerial(serialNumber: $sn) {
                    daysSinceLastMovement
                }
            }
            """,
            variables={"sn": "DAYS-001"},
        )
        assert result.errors is None
        days = result.data["cylinderBySerial"]["daysSinceLastMovement"]
        assert isinstance(days, int)
        assert days >= 0

    def test_is_inspection_overdue_no_inspections(self, execute_query):
        cyl = CylinderFactory(
            serial_number="OVERDUE-FIELD",
            current_distributor=None, current_vendor=None,
        )
        result = execute_query(
            """
            query($sn: String!) {
                cylinderBySerial(serialNumber: $sn) {
                    isInspectionOverdue
                }
            }
            """,
            variables={"sn": "OVERDUE-FIELD"},
        )
        assert result.errors is None
        assert result.data["cylinderBySerial"]["isInspectionOverdue"] is True

    def test_last_known_location(self, execute_query):
        plant = FillingPlantFactory()
        cyl = CylinderFactory(
            serial_number="LOC-001",
            current_plant=plant, current_distributor=None, current_vendor=None,
        )
        result = execute_query(
            """
            query($sn: String!) {
                cylinderBySerial(serialNumber: $sn) {
                    lastKnownLocation
                }
            }
            """,
            variables={"sn": "LOC-001"},
        )
        assert result.errors is None
        loc = result.data["cylinderBySerial"]["lastKnownLocation"]
        assert loc == f"plant:{plant.pk}"


# =====================================================================
# BCRM Backward Compatibility — ensure inventory transfers still work
# =====================================================================


@pytest.mark.django_db
class TestBCRMBackwardCompatibility:
    """Verify BCRM additions don't break the MVP inventory transfer flow."""

    def test_inventory_transfer_still_works(self, execute_query):
        brand = BrandFactory()
        dist = DistributorFactory()
        vendor = VendorFactory()
        CylinderInventory.objects.create(
            distributor=dist, brand=brand,
            cylinder_size="13kg", cylinder_status="full", count=20,
        )

        result = execute_query(
            """
            mutation($fromId: ID!, $toId: ID!, $items: [TransferItemInput]!) {
                recordInventoryTransfer(
                    transferType: "distributor_to_vendor"
                    fromId: $fromId
                    toId: $toId
                    items: $items
                ) {
                    ok
                    transfer { transferNumber status }
                }
            }
            """,
            variables={
                "fromId": str(dist.pk),
                "toId": str(vendor.pk),
                "items": [
                    {
                        "brandId": str(brand.pk),
                        "cylinderSize": "13kg",
                        "cylinderStatus": "full",
                        "quantity": 5,
                    }
                ],
            },
        )
        assert result.errors is None
        data = result.data["recordInventoryTransfer"]
        assert data["ok"] is True
        assert data["transfer"]["status"] == "CONFIRMED"

    def test_cylinder_lost_status_in_model(self):
        """Verify 'lost' status was added to Cylinder choices."""
        status_values = [c[0] for c in Cylinder.STATUS_CHOICES]
        assert "lost" in status_values

    def test_all_cylinders_filter_by_brand(self, execute_query):
        brand_a = BrandFactory()
        brand_b = BrandFactory()
        CylinderFactory(
            serial_number="BRAND-FILTER-A", brand=brand_a,
            current_distributor=None, current_vendor=None,
        )
        CylinderFactory(
            serial_number="BRAND-FILTER-B", brand=brand_b,
            current_distributor=None, current_vendor=None,
        )
        result = execute_query(
            """
            query($brandId: ID!) {
                allCylinders(brandId: $brandId) {
                    serialNumber
                }
            }
            """,
            variables={"brandId": str(brand_a.pk)},
        )
        assert result.errors is None
        serials = [c["serialNumber"] for c in result.data["allCylinders"]]
        assert "BRAND-FILTER-A" in serials
        assert "BRAND-FILTER-B" not in serials


@pytest.mark.django_db
class TestVendorScopedCylinderQueries:
    def test_my_vendor_cylinders_only_returns_held_cylinders(self, execute_query, user):
        vendor = VendorFactory(user=user)
        mine = CylinderFactory(current_vendor=vendor, current_plant=None)
        CylinderFactory()

        result = execute_query("{ myVendorCylinders { id serialNumber } }")
        assert result.errors is None
        assert result.data["myVendorCylinders"] == [
            {"id": str(mine.pk), "serialNumber": mine.serial_number}
        ]

    def test_my_vendor_cylinders_empty_without_profile(self, execute_query):
        result = execute_query("{ myVendorCylinders { id } }")
        assert result.errors is None
        assert result.data["myVendorCylinders"] == []
