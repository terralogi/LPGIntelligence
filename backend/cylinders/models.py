import uuid

from django.db import models
from django.db.models import Q, F, CheckConstraint
from django.core.validators import RegexValidator, MinValueValidator

from core.models import TimestampedModel
from core.constants import CYLINDER_SIZE_CHOICES


class Cylinder(TimestampedModel):
    """
    A physical LPG cylinder tracked throughout its lifecycle.

    Every cylinder belongs to one Brand, has a unique QR/serial,
    and moves through: Plant -> Distributor -> Vendor -> Consumer -> return.
    """

    STATUS_CHOICES = [
        ("full", "Full (sealed)"),
        ("empty", "Empty"),
        ("in_transit", "In Transit"),
        ("refilling", "At Plant – Refilling"),
        ("condemned", "Condemned / Out of Service"),
        ("lost", "Lost / Missing"),
    ]

    serial_number = models.CharField(
        max_length=50,
        unique=True,
        validators=[RegexValidator(r"^[A-Z0-9\-]+$", "Alphanumeric and dashes only")],
    )
    qr_code = models.UUIDField(default=uuid.uuid4, unique=True, editable=False)

    brand = models.ForeignKey(
        "brands.Brand",
        on_delete=models.PROTECT,
        related_name="cylinders",
    )
    size = models.CharField(max_length=5, choices=CYLINDER_SIZE_CHOICES)
    status = models.CharField(max_length=20, choices=STATUS_CHOICES, default="empty")

    # Current holder — exactly one of these is set at any time
    current_plant = models.ForeignKey(
        "plants.FillingPlant",
        on_delete=models.SET_NULL,
        null=True,
        blank=True,
        related_name="cylinders_on_site",
    )
    current_distributor = models.ForeignKey(
        "distributors.Distributor",
        on_delete=models.SET_NULL,
        null=True,
        blank=True,
        related_name="cylinders_held",
    )
    current_vendor = models.ForeignKey(
        "vendors.Vendor",
        on_delete=models.SET_NULL,
        null=True,
        blank=True,
        related_name="cylinders_in_stock",
    )

    manufacture_date = models.DateField(null=True, blank=True)
    last_refill_date = models.DateField(null=True, blank=True)
    last_inspection_date = models.DateField(null=True, blank=True)

    is_active = models.BooleanField(default=True)

    class Meta:
        db_table = "cylinders"
        ordering = ["-created_at"]
        indexes = [
            models.Index(fields=["serial_number"]),
            models.Index(fields=["status"]),
            models.Index(fields=["brand", "size"]),
            models.Index(fields=["is_active"]),
        ]
        constraints = [
            # Exactly one holder must be set (or none when condemned)
            CheckConstraint(
                condition=(
                    Q(current_plant__isnull=False, current_distributor__isnull=True, current_vendor__isnull=True)
                    | Q(current_plant__isnull=True, current_distributor__isnull=False, current_vendor__isnull=True)
                    | Q(current_plant__isnull=True, current_distributor__isnull=True, current_vendor__isnull=False)
                    | Q(current_plant__isnull=True, current_distributor__isnull=True, current_vendor__isnull=True)
                ),
                name="cylinder_at_most_one_holder",
            ),
        ]

    def __str__(self):
        return f"{self.serial_number} ({self.brand} {self.size})"


class CylinderMovement(TimestampedModel):
    """
    An immutable log entry whenever a cylinder changes hands.

    This is the audit trail for BCRM compliance — every scan
    at every handoff point creates one row.
    """

    MOVEMENT_TYPES = [
        ("plant_to_distributor", "Plant → Distributor"),
        ("distributor_to_vendor", "Distributor → Vendor"),
        ("vendor_to_consumer", "Vendor → Consumer"),
        ("consumer_return", "Consumer → Vendor (return)"),
        ("vendor_to_distributor", "Vendor → Distributor (empties)"),
        ("distributor_to_plant", "Distributor → Plant (empties)"),
    ]

    cylinder = models.ForeignKey(
        Cylinder, on_delete=models.CASCADE, related_name="movements"
    )
    movement_type = models.CharField(max_length=30, choices=MOVEMENT_TYPES)

    from_plant = models.ForeignKey(
        "plants.FillingPlant", on_delete=models.SET_NULL,
        null=True, blank=True, related_name="+",
    )
    from_distributor = models.ForeignKey(
        "distributors.Distributor", on_delete=models.SET_NULL,
        null=True, blank=True, related_name="+",
    )
    from_vendor = models.ForeignKey(
        "vendors.Vendor", on_delete=models.SET_NULL,
        null=True, blank=True, related_name="+",
    )

    to_plant = models.ForeignKey(
        "plants.FillingPlant", on_delete=models.SET_NULL,
        null=True, blank=True, related_name="+",
    )
    to_distributor = models.ForeignKey(
        "distributors.Distributor", on_delete=models.SET_NULL,
        null=True, blank=True, related_name="+",
    )
    to_vendor = models.ForeignKey(
        "vendors.Vendor", on_delete=models.SET_NULL,
        null=True, blank=True, related_name="+",
    )

    scanned_by = models.ForeignKey(
        "auth.User", on_delete=models.SET_NULL, null=True, blank=True
    )
    scanned_at = models.DateTimeField(auto_now_add=True)
    notes = models.TextField(blank=True)

    class Meta:
        db_table = "cylinder_movements"
        ordering = ["-scanned_at"]
        indexes = [
            models.Index(fields=["cylinder", "-scanned_at"]),
            models.Index(fields=["movement_type"]),
        ]

    def __str__(self):
        return f"{self.cylinder.serial_number} – {self.get_movement_type_display()}"


class CylinderSafetyInspection(TimestampedModel):
    """
    A mandatory safety inspection record for a cylinder.

    BCRM regulations require a documented inspection before each refill.
    Cylinders that fail inspection are condemned; cylinders overdue for
    inspection (> INSPECTION_INTERVAL_DAYS since last pass) are flagged.
    """

    RESULT_CHOICES = [
        ("pass", "Pass"),
        ("fail", "Fail"),
        ("conditional", "Conditional Pass"),
    ]

    INSPECTION_INTERVAL_DAYS = 365 * 5  # 5-year re-qualification cycle

    cylinder = models.ForeignKey(
        Cylinder, on_delete=models.CASCADE, related_name="inspections",
    )
    inspected_at = models.DateTimeField()
    inspector_name = models.CharField(max_length=100)
    inspected_by = models.ForeignKey(
        "auth.User", on_delete=models.SET_NULL, null=True, blank=True,
    )
    plant = models.ForeignKey(
        "plants.FillingPlant", on_delete=models.SET_NULL,
        null=True, blank=True, related_name="inspections",
        help_text="Plant where the inspection took place.",
    )
    result = models.CharField(max_length=12, choices=RESULT_CHOICES)
    notes = models.TextField(blank=True)

    # Specific check results
    valve_ok = models.BooleanField(default=True)
    body_ok = models.BooleanField(default=True)
    weight_ok = models.BooleanField(default=True)
    markings_ok = models.BooleanField(default=True)
    expiry_date_ok = models.BooleanField(default=True)

    class Meta:
        db_table = "cylinder_safety_inspections"
        ordering = ["-inspected_at"]
        indexes = [
            models.Index(fields=["cylinder", "-inspected_at"]),
            models.Index(fields=["result"]),
            models.Index(fields=["plant", "-inspected_at"]),
        ]

    def __str__(self):
        return (
            f"{self.cylinder.serial_number} – {self.get_result_display()} "
            f"({self.inspected_at:%Y-%m-%d})"
        )


class CylinderInventory(TimestampedModel):
    """
    Denormalized stock count per holder × brand × size × status.

    Updated by the service layer after every CylinderMovement or status
    change.  Gives O(1) inventory reads for dashboards instead of
    counting millions of Cylinder rows.

    Exactly one of (plant, distributor, vendor) is set per row.
    """

    HOLDER_STATUS_CHOICES = [
        ("full", "Full"),
        ("empty", "Empty"),
    ]

    # Holder — exactly one is set
    plant = models.ForeignKey(
        "plants.FillingPlant", on_delete=models.CASCADE,
        null=True, blank=True, related_name="inventory",
    )
    distributor = models.ForeignKey(
        "distributors.Distributor", on_delete=models.CASCADE,
        null=True, blank=True, related_name="inventory",
    )
    vendor = models.ForeignKey(
        "vendors.Vendor", on_delete=models.CASCADE,
        null=True, blank=True, related_name="inventory",
    )

    brand = models.ForeignKey(
        "brands.Brand", on_delete=models.CASCADE, related_name="+"
    )
    cylinder_size = models.CharField(max_length=5, choices=CYLINDER_SIZE_CHOICES)
    cylinder_status = models.CharField(
        max_length=10, choices=HOLDER_STATUS_CHOICES
    )
    count = models.PositiveIntegerField(default=0)

    class Meta:
        db_table = "cylinder_inventory"
        constraints = [
            # Exactly one holder per row
            CheckConstraint(
                condition=(
                    Q(plant__isnull=False, distributor__isnull=True, vendor__isnull=True)
                    | Q(plant__isnull=True, distributor__isnull=False, vendor__isnull=True)
                    | Q(plant__isnull=True, distributor__isnull=True, vendor__isnull=False)
                ),
                name="inventory_exactly_one_holder",
            ),
            # One row per (plant, brand, size, status)
            models.UniqueConstraint(
                fields=["plant", "brand", "cylinder_size", "cylinder_status"],
                condition=Q(plant__isnull=False),
                name="unique_inventory_plant",
            ),
            # One row per (distributor, brand, size, status)
            models.UniqueConstraint(
                fields=["distributor", "brand", "cylinder_size", "cylinder_status"],
                condition=Q(distributor__isnull=False),
                name="unique_inventory_distributor",
            ),
            # One row per (vendor, brand, size, status)
            models.UniqueConstraint(
                fields=["vendor", "brand", "cylinder_size", "cylinder_status"],
                condition=Q(vendor__isnull=False),
                name="unique_inventory_vendor",
            ),
        ]
        indexes = [
            models.Index(fields=["plant", "brand"]),
            models.Index(fields=["distributor", "brand"]),
            models.Index(fields=["vendor", "brand"]),
        ]

    def __str__(self):
        holder = self.plant or self.distributor or self.vendor
        return (
            f"{holder} — {self.brand} {self.cylinder_size} "
            f"{self.cylinder_status}: {self.count}"
        )


# =========================================================================
# Inventory-Transfer-Based Tracking (MVP primary flow)
#
# These models record *batched* inventory movements (e.g. "20 × Rubis 13 kg
# full from Distributor X to Vendor Y") without requiring per-cylinder QR
# scans.  The per-cylinder models above (Cylinder, CylinderMovement) are
# preserved for future QR-based enrichment (Phase 2).
# =========================================================================


class InventoryTransfer(TimestampedModel):
    """
    A record of cylinders (one or more brand × size × status combinations)
    moving from one holder to another.

    This is the **primary audit trail** for inventory movement at MVP.
    Each transfer atomically adjusts CylinderInventory counts for both
    source and destination holders.
    """

    TRANSFER_TYPES = [
        ("plant_to_distributor", "Plant → Distributor"),
        ("distributor_to_vendor", "Distributor → Vendor (delivery)"),
        ("vendor_sale", "Vendor → Consumer (sale)"),
        ("consumer_return", "Consumer → Vendor (return)"),
        ("vendor_to_distributor", "Vendor → Distributor (empties)"),
        ("distributor_to_plant", "Distributor → Plant (empties)"),
    ]

    STATUS_CHOICES = [
        ("pending", "Pending"),
        ("confirmed", "Confirmed"),
        ("cancelled", "Cancelled"),
    ]

    transfer_number = models.CharField(max_length=20, unique=True, editable=False)
    transfer_type = models.CharField(max_length=30, choices=TRANSFER_TYPES)
    status = models.CharField(max_length=12, choices=STATUS_CHOICES, default="confirmed")

    # Source — exactly one set, or None for consumer_return
    from_plant = models.ForeignKey(
        "plants.FillingPlant", on_delete=models.SET_NULL,
        null=True, blank=True, related_name="outbound_transfers",
    )
    from_distributor = models.ForeignKey(
        "distributors.Distributor", on_delete=models.SET_NULL,
        null=True, blank=True, related_name="outbound_transfers",
    )
    from_vendor = models.ForeignKey(
        "vendors.Vendor", on_delete=models.SET_NULL,
        null=True, blank=True, related_name="outbound_transfers",
    )

    # Destination — exactly one set, or None for vendor_sale
    to_plant = models.ForeignKey(
        "plants.FillingPlant", on_delete=models.SET_NULL,
        null=True, blank=True, related_name="inbound_transfers",
    )
    to_distributor = models.ForeignKey(
        "distributors.Distributor", on_delete=models.SET_NULL,
        null=True, blank=True, related_name="inbound_transfers",
    )
    to_vendor = models.ForeignKey(
        "vendors.Vendor", on_delete=models.SET_NULL,
        null=True, blank=True, related_name="inbound_transfers",
    )

    # Optional links
    order = models.ForeignKey(
        "orders.Order", on_delete=models.SET_NULL,
        null=True, blank=True, related_name="transfers",
    )
    confirmed_by = models.ForeignKey(
        "auth.User", on_delete=models.SET_NULL,
        null=True, blank=True, related_name="confirmed_transfers",
    )

    notes = models.TextField(blank=True)

    class Meta:
        db_table = "inventory_transfers"
        ordering = ["-created_at"]
        indexes = [
            models.Index(fields=["transfer_number"]),
            models.Index(fields=["transfer_type"]),
            models.Index(fields=["status"]),
            models.Index(fields=["order"]),
            models.Index(fields=["-created_at"]),
        ]
        constraints = [
            # At most one source holder
            CheckConstraint(
                condition=(
                    Q(from_plant__isnull=True, from_distributor__isnull=True)
                    | Q(from_plant__isnull=False, from_distributor__isnull=True, from_vendor__isnull=True)
                    | Q(from_plant__isnull=True, from_distributor__isnull=False, from_vendor__isnull=True)
                    | Q(from_plant__isnull=True, from_distributor__isnull=True, from_vendor__isnull=False)
                ),
                name="transfer_at_most_one_source",
            ),
            # At most one destination holder
            CheckConstraint(
                condition=(
                    Q(to_plant__isnull=True, to_distributor__isnull=True)
                    | Q(to_plant__isnull=False, to_distributor__isnull=True, to_vendor__isnull=True)
                    | Q(to_plant__isnull=True, to_distributor__isnull=False, to_vendor__isnull=True)
                    | Q(to_plant__isnull=True, to_distributor__isnull=True, to_vendor__isnull=False)
                ),
                name="transfer_at_most_one_destination",
            ),
        ]

    def __str__(self):
        return f"{self.transfer_number} ({self.get_transfer_type_display()})"

    def save(self, *args, **kwargs):
        if not self.transfer_number:
            self.transfer_number = f"TRF-{uuid.uuid4().hex[:8].upper()}"
        super().save(*args, **kwargs)


class InventoryTransferItem(TimestampedModel):
    """
    Line item on a transfer: "20 × Rubis 13 kg full".

    A single transfer can carry multiple brands/sizes (multi-brand truck
    delivery) across its items.
    """

    CYLINDER_STATUS_CHOICES = [
        ("full", "Full"),
        ("empty", "Empty"),
    ]

    transfer = models.ForeignKey(
        InventoryTransfer, on_delete=models.CASCADE, related_name="items",
    )
    brand = models.ForeignKey(
        "brands.Brand", on_delete=models.PROTECT, related_name="+",
    )
    cylinder_size = models.CharField(max_length=5, choices=CYLINDER_SIZE_CHOICES)
    cylinder_status = models.CharField(max_length=10, choices=CYLINDER_STATUS_CHOICES)
    quantity = models.PositiveIntegerField(validators=[MinValueValidator(1)])

    class Meta:
        db_table = "inventory_transfer_items"
        indexes = [
            models.Index(fields=["transfer", "brand"]),
        ]

    def __str__(self):
        return (
            f"{self.quantity} × {self.brand} {self.cylinder_size} "
            f"{self.cylinder_status}"
        )
