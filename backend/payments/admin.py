from django.contrib import admin

from .models import Payment


@admin.register(Payment)
class PaymentAdmin(admin.ModelAdmin):
    list_display = [
        "transaction_id", "order", "method", "status", "amount_kes", "paid_at",
    ]
    list_filter = ["method", "status"]
    search_fields = ["transaction_id", "mpesa_receipt", "order__order_number"]
    readonly_fields = ["transaction_id", "created_at", "updated_at"]

