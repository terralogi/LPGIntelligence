import uuid

from django.db import models
from django.core.validators import MinValueValidator

from core.models import TimestampedModel


class Payment(TimestampedModel):
    """
    A single payment transaction against an Order.

    Supports M-Pesa (primary) and cash recording.  Partial payments
    are handled by allowing multiple Payment rows per Order.
    """

    METHOD_CHOICES = [
        ("mpesa", "M-Pesa"),
        ("cash", "Cash"),
    ]

    STATUS_CHOICES = [
        ("pending", "Pending"),
        ("completed", "Completed"),
        ("failed", "Failed"),
        ("refunded", "Refunded"),
    ]

    transaction_id = models.CharField(
        max_length=30, unique=True, editable=False,
    )

    order = models.ForeignKey(
        "orders.Order", on_delete=models.PROTECT, related_name="payments"
    )
    payer = models.ForeignKey(
        "auth.User", on_delete=models.SET_NULL, null=True, related_name="+"
    )

    method = models.CharField(max_length=10, choices=METHOD_CHOICES)
    status = models.CharField(
        max_length=10, choices=STATUS_CHOICES, default="pending"
    )
    amount_kes = models.DecimalField(
        max_digits=10, decimal_places=2, validators=[MinValueValidator(0.01)]
    )

    # M-Pesa fields (null when method=cash)
    mpesa_receipt = models.CharField(max_length=30, blank=True)
    mpesa_phone = models.CharField(max_length=15, blank=True)

    paid_at = models.DateTimeField(null=True, blank=True)
    notes = models.TextField(blank=True)

    class Meta:
        db_table = "payments"
        ordering = ["-created_at"]
        indexes = [
            models.Index(fields=["transaction_id"]),
            models.Index(fields=["order", "status"]),
            models.Index(fields=["method"]),
            models.Index(fields=["mpesa_receipt"]),
        ]

    def __str__(self):
        return f"{self.transaction_id} – KES {self.amount_kes} ({self.get_status_display()})"

    def save(self, *args, **kwargs):
        if not self.transaction_id:
            self.transaction_id = f"PAY-{uuid.uuid4().hex[:10].upper()}"
        super().save(*args, **kwargs)
        # Keep Order.payment_status in sync
        self._sync_order_payment_status()

    def _sync_order_payment_status(self):
        """Derive and persist the parent order's payment status."""
        order = self.order
        paid = (
            order.payments
            .filter(status="completed")
            .aggregate(total=models.Sum("amount_kes"))["total"]
        ) or 0
        grand = order.grand_total_kes
        if paid <= 0:
            new_status = "unpaid"
        elif paid >= grand:
            new_status = "paid"
        else:
            new_status = "partial"
        if order.payment_status != new_status:
            order.payment_status = new_status
            order.save(update_fields=["payment_status", "updated_at"])
