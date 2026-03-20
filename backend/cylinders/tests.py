"""Tests for Cylinder models and GraphQL operations."""

import pytest
from core.factories import (
    BrandFactory, CylinderFactory, FillingPlantFactory,
    DistributorFactory, VendorFactory,
    InventoryTransferFactory, InventoryTransferItemFactory,
)
from cylinders.models import (
    Cylinder, CylinderMovement, CylinderInventory,
    InventoryTransfer, InventoryTransferItem,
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
