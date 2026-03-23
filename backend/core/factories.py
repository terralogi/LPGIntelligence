"""
Factory-boy factories for every domain model.

Usage in tests:
    brand = BrandFactory()
    cylinder = CylinderFactory(brand=brand, size="13kg")
"""

import factory
from factory.django import DjangoModelFactory
from django.contrib.auth.models import User


# ── Auth ──────────────────────────────────────────────────────────


class UserFactory(DjangoModelFactory):
    class Meta:
        model = User

    username = factory.Sequence(lambda n: f"user{n}")
    email = factory.LazyAttribute(lambda o: f"{o.username}@lpgdel.co.ke")
    password = factory.PostGenerationMethodCall("set_password", "testpass123")


# ── Brands ────────────────────────────────────────────────────────


class BrandFactory(DjangoModelFactory):
    class Meta:
        model = "brands.Brand"

    name = factory.Sequence(lambda n: f"Brand {n}")
    code = factory.Sequence(lambda n: f"BR{n:03d}"[:6].upper())
    company_name = factory.LazyAttribute(lambda o: f"{o.name} Ltd")
    license_number = factory.Sequence(lambda n: f"LIC-{n:06d}")
    contact_person = "Test Contact"
    email = factory.LazyAttribute(lambda o: f"{o.code.lower()}@example.com")
    phone_number = "+254700000000"
    headquarters_address = "123 Test Street, Nairobi"
    city = "Nairobi"
    created_by = factory.SubFactory(UserFactory)


class BrandPriceFactory(DjangoModelFactory):
    class Meta:
        model = "brands.BrandPrice"

    brand = factory.SubFactory(BrandFactory)
    cylinder_size = "13kg"
    cylinder_deposit_kes = 2500
    refill_price_kes = 1800


# ── Plants ────────────────────────────────────────────────────────


class FillingPlantFactory(DjangoModelFactory):
    class Meta:
        model = "plants.FillingPlant"

    name = factory.Sequence(lambda n: f"Plant {n}")
    code = factory.Sequence(lambda n: f"PLT{n:03d}"[:8].upper())
    license_number = factory.Sequence(lambda n: f"PLIC-{n:06d}")
    address = "Industrial Area, Nairobi"
    city = "Nairobi"
    county = "Nairobi"
    manager_name = "Plant Manager"
    email = factory.LazyAttribute(lambda o: f"{o.code.lower()}@plants.co.ke")
    phone_number = "+254711000000"


class PlantCapacityFactory(DjangoModelFactory):
    class Meta:
        model = "plants.PlantCapacity"

    plant = factory.SubFactory(FillingPlantFactory)
    cylinder_size = "13kg"
    daily_capacity = 500


# ── Distributors ──────────────────────────────────────────────────


class DistributorFactory(DjangoModelFactory):
    class Meta:
        model = "distributors.Distributor"

    user = factory.SubFactory(UserFactory)
    business_name = factory.Sequence(lambda n: f"Distributor {n}")
    registration_number = factory.Sequence(lambda n: f"DREG-{n:06d}")
    license_number = factory.Sequence(lambda n: f"DLIC-{n:06d}")
    email = factory.LazyAttribute(lambda o: f"dist{o.registration_number}@example.com")
    phone_number = "+254722000000"
    warehouse_address = "Warehouse Rd, Nairobi"
    city = "Nairobi"
    county = "Nairobi"
    fleet_size = 5
    warehouse_capacity = 1000


# ── Vendors ───────────────────────────────────────────────────────


class VendorFactory(DjangoModelFactory):
    class Meta:
        model = "vendors.Vendor"

    user = factory.SubFactory(UserFactory)
    business_name = factory.Sequence(lambda n: f"Vendor {n}")
    registration_number = factory.Sequence(lambda n: f"VREG-{n:06d}")
    owner_name = "Shop Owner"
    phone_number = "+254733000000"
    physical_address = "Market St, Nairobi"
    city = "Nairobi"
    county = "Nairobi"


# ── Cylinders ─────────────────────────────────────────────────────


class CylinderFactory(DjangoModelFactory):
    class Meta:
        model = "cylinders.Cylinder"

    serial_number = factory.Sequence(lambda n: f"CYL-{n:06d}")
    brand = factory.SubFactory(BrandFactory)
    size = "13kg"
    status = "empty"
    current_plant = factory.SubFactory(FillingPlantFactory)


# ── Orders ────────────────────────────────────────────────────────


class OrderFactory(DjangoModelFactory):
    class Meta:
        model = "orders.Order"

    vendor = factory.SubFactory(VendorFactory)
    preferred_delivery_date = factory.LazyFunction(
        lambda: __import__("datetime").date.today()
    )


class OrderItemFactory(DjangoModelFactory):
    class Meta:
        model = "orders.OrderItem"

    order = factory.SubFactory(OrderFactory)
    brand = factory.SubFactory(BrandFactory)
    cylinder_size = "13kg"
    quantity = 10
    unit_price_kes = 1800
    line_total_kes = factory.LazyAttribute(lambda o: o.quantity * o.unit_price_kes)


# ── Payments ──────────────────────────────────────────────────────


class PaymentFactory(DjangoModelFactory):
    class Meta:
        model = "payments.Payment"

    order = factory.SubFactory(OrderFactory)
    payer = factory.SubFactory(UserFactory)
    method = "mpesa"
    status = "completed"
    amount_kes = 18000


# ── Inventory Transfers ───────────────────────────────────────────


class InventoryTransferFactory(DjangoModelFactory):
    class Meta:
        model = "cylinders.InventoryTransfer"

    transfer_type = "distributor_to_vendor"
    confirmed_by = factory.SubFactory(UserFactory)


class InventoryTransferItemFactory(DjangoModelFactory):
    class Meta:
        model = "cylinders.InventoryTransferItem"

    transfer = factory.SubFactory(InventoryTransferFactory)
    brand = factory.SubFactory(BrandFactory)
    cylinder_size = "13kg"
    cylinder_status = "full"
    quantity = 10


class CylinderSafetyInspectionFactory(DjangoModelFactory):
    class Meta:
        model = "cylinders.CylinderSafetyInspection"

    cylinder = factory.SubFactory(CylinderFactory)
    inspected_at = factory.LazyFunction(
        lambda: __import__("django.utils.timezone", fromlist=["now"]).now()
    )
    inspector_name = "Inspector Test"
    inspected_by = factory.SubFactory(UserFactory)
    result = "pass"


# ── Routing ───────────────────────────────────────────────────────


class VehicleFactory(DjangoModelFactory):
    class Meta:
        model = "routing.Vehicle"

    distributor = factory.SubFactory(DistributorFactory)
    plate_number = factory.Sequence(lambda n: f"KBZ {n:03d}A")
    make = "Isuzu"
    model = "NQR"
    cylinder_capacity = 200
    weight_capacity_kg = 3000


class DeliveryRouteFactory(DjangoModelFactory):
    class Meta:
        model = "routing.DeliveryRoute"

    distributor = factory.SubFactory(DistributorFactory)
    vehicle = factory.SubFactory(VehicleFactory)
    route_date = factory.LazyFunction(lambda: __import__("datetime").date.today())
    status = "draft"


class RouteStopFactory(DjangoModelFactory):
    class Meta:
        model = "routing.RouteStop"

    route = factory.SubFactory(DeliveryRouteFactory)
    vendor = factory.SubFactory(VendorFactory)
    stop_order = factory.Sequence(lambda n: n + 1)
