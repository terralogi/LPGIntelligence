import uuid

from django.db import models
from django.core.validators import MinValueValidator

from core.models import TimestampedModel
from core.constants import CYLINDER_SIZE_CHOICES


class Order(TimestampedModel):
    """
    A vendor's request for cylinder refills.

    The platform aggregates orders by region/brand so distributors
    can plan efficient multi-stop routes.
    """

    STATUS_CHOICES = [
        ("pending", "Pending"),
        ("confirmed", "Confirmed"),
        ("assigned", "Assigned to Distributor"),
        ("in_transit", "In Transit"),
        ("delivered", "Delivered"),
        ("cancelled", "Cancelled"),
    ]

    PAYMENT_STATUS_CHOICES = [
        ("unpaid", "Unpaid"),
        ("partial", "Partially Paid"),
        ("paid", "Paid"),
    ]

    order_number = models.CharField(
        max_length=20, unique=True, editable=False
    )

    vendor = models.ForeignKey(
        "vendors.Vendor", on_delete=models.PROTECT, related_name="orders"
    )
    distributor = models.ForeignKey(
        "distributors.Distributor",
        on_delete=models.SET_NULL,
        null=True,
        blank=True,
        related_name="orders",
    )

    status = models.CharField(
        max_length=20, choices=STATUS_CHOICES, default="pending"
    )
    payment_status = models.CharField(
        max_length=10, choices=PAYMENT_STATUS_CHOICES, default="unpaid"
    )

    # Delivery
    preferred_delivery_date = models.DateField()
    actual_delivery_date = models.DateField(null=True, blank=True)
    delivery_notes = models.TextField(blank=True)

    # Totals (denormalised from items for fast reads)
    total_amount_kes = models.DecimalField(
        max_digits=10, decimal_places=2, default=0
    )
    delivery_fee_kes = models.DecimalField(
        max_digits=8, decimal_places=2, default=0
    )

    class Meta:
        db_table = "orders"
        ordering = ["-created_at"]
        indexes = [
            models.Index(fields=["order_number"]),
            models.Index(fields=["vendor", "status"]),
            models.Index(fields=["distributor", "status"]),
            models.Index(fields=["status"]),
            models.Index(fields=["preferred_delivery_date"]),
        ]

    def __str__(self):
        return f"Order {self.order_number} – {self.vendor}"

    def save(self, *args, **kwargs):
        if not self.order_number:
            self.order_number = f"ORD-{uuid.uuid4().hex[:8].upper()}"
        super().save(*args, **kwargs)

    @property
    def grand_total_kes(self):
        return self.total_amount_kes + self.delivery_fee_kes

    def recalculate_total(self):
        """Sum all line_total_kes from child items and persist."""
        from django.db.models import Sum
        total = self.items.aggregate(s=Sum("line_total_kes"))["s"] or 0
        if total != self.total_amount_kes:
            self.total_amount_kes = total
            self.save(update_fields=["total_amount_kes", "updated_at"])


class OrderItem(TimestampedModel):
    """
    A line item: "10 x 13kg Rubis cylinders".
    """

    order = models.ForeignKey(
        Order, on_delete=models.CASCADE, related_name="items"
    )
    brand = models.ForeignKey(
        "brands.Brand", on_delete=models.PROTECT, related_name="+"
    )
    cylinder_size = models.CharField(
        max_length=5,
        choices=CYLINDER_SIZE_CHOICES,
    )
    quantity = models.PositiveIntegerField(validators=[MinValueValidator(1)])
    unit_price_kes = models.DecimalField(max_digits=8, decimal_places=2)
    line_total_kes = models.DecimalField(max_digits=10, decimal_places=2)

    class Meta:
        db_table = "order_items"
        constraints = [
            models.UniqueConstraint(
                fields=["order", "brand", "cylinder_size"],
                name="unique_order_brand_size",
            )
        ]

    def __str__(self):
        return f"{self.quantity}x {self.brand} {self.cylinder_size}"

    def save(self, *args, **kwargs):
        self.line_total_kes = self.quantity * self.unit_price_kes
        super().save(*args, **kwargs)
        # Keep parent Order.total_amount_kes in sync
        self.order.recalculate_total()
