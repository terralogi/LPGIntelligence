from django.contrib import admin

from .models import Cylinder, CylinderMovement, CylinderInventory


@admin.register(Cylinder)
class CylinderAdmin(admin.ModelAdmin):
    list_display = ["serial_number", "brand", "size", "status", "is_active"]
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

