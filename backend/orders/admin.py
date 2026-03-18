from django.contrib import admin

from .models import Order, OrderItem


class OrderItemInline(admin.TabularInline):
    model = OrderItem
    extra = 0
    readonly_fields = ["line_total_kes"]


@admin.register(Order)
class OrderAdmin(admin.ModelAdmin):
    list_display = [
        "order_number", "vendor", "distributor", "status",
        "payment_status", "total_amount_kes", "preferred_delivery_date",
    ]
    list_filter = ["status", "payment_status"]
    search_fields = ["order_number", "vendor__business_name"]
    readonly_fields = ["order_number", "created_at", "updated_at"]
    inlines = [OrderItemInline]

