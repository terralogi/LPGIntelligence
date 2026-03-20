from django.contrib import admin

from .models import (
    Cylinder, CylinderMovement, CylinderInventory,
    InventoryTransfer, InventoryTransferItem,
    CylinderSafetyInspection,
)


@admin.register(Cylinder)
class CylinderAdmin(admin.ModelAdmin):
    list_display = ["serial_number", "brand", "size", "status", "is_active", "last_inspection_date"]
    list_filter = ["status", "size", "brand", "is_active"]
    search_fields = ["serial_number", "qr_code"]
    readonly_fields = ["qr_code", "created_at", "updated_at"]


@admin.register(CylinderMovement)
class CylinderMovementAdmin(admin.ModelAdmin):
    list_display = ["cylinder", "movement_type", "scanned_at", "scanned_by"]
    list_filter = ["movement_type"]
    search_fields = ["cylinder__serial_number"]
    readonly_fields = ["scanned_at", "created_at", "updated_at"]


@admin.register(CylinderInventory)
class CylinderInventoryAdmin(admin.ModelAdmin):
    list_display = [
        "holder_display", "brand", "cylinder_size", "cylinder_status", "count",
    ]
    list_filter = ["cylinder_size", "cylinder_status"]
    search_fields = ["brand__name"]

    @admin.display(description="Holder")
    def holder_display(self, obj):
        return obj.plant or obj.distributor or obj.vendor


# ── Inventory Transfer admin ──────────────────────────────────────


class InventoryTransferItemInline(admin.TabularInline):
    model = InventoryTransferItem
    extra = 0
    readonly_fields = ["created_at"]


@admin.register(InventoryTransfer)
class InventoryTransferAdmin(admin.ModelAdmin):
    list_display = [
        "transfer_number", "transfer_type", "status",
        "confirmed_by", "order", "created_at",
    ]
    list_filter = ["transfer_type", "status"]
    search_fields = ["transfer_number"]
    readonly_fields = ["transfer_number", "created_at", "updated_at"]
    inlines = [InventoryTransferItemInline]


@admin.register(InventoryTransferItem)
class InventoryTransferItemAdmin(admin.ModelAdmin):
    list_display = [
        "transfer", "brand", "cylinder_size", "cylinder_status", "quantity",
    ]
    list_filter = ["cylinder_size", "cylinder_status"]
    search_fields = ["transfer__transfer_number", "brand__name"]


# ── Safety Inspection admin ───────────────────────────────────────


@admin.register(CylinderSafetyInspection)
class CylinderSafetyInspectionAdmin(admin.ModelAdmin):
    list_display = [
        "cylinder", "result", "inspector_name", "plant",
        "inspected_at", "inspected_by",
    ]
    list_filter = ["result", "plant"]
    search_fields = ["cylinder__serial_number", "inspector_name"]
    readonly_fields = ["created_at", "updated_at"]

