from django.contrib import admin

from .models import Vehicle, DeliveryRoute, RouteStop


@admin.register(Vehicle)
class VehicleAdmin(admin.ModelAdmin):
    list_display = ("plate_number", "distributor", "cylinder_capacity", "weight_capacity_kg", "is_active")
    list_filter = ("is_active", "distributor")
    search_fields = ("plate_number", "make", "model")


class RouteStopInline(admin.TabularInline):
    model = RouteStop
    extra = 0
    readonly_fields = ("stop_order", "vendor", "order", "latitude", "longitude")
    ordering = ("stop_order",)


@admin.register(DeliveryRoute)
class DeliveryRouteAdmin(admin.ModelAdmin):
    list_display = (
        "route_number", "distributor", "vehicle", "route_date",
        "status", "total_distance_km", "stop_count",
    )
    list_filter = ("status", "route_date", "distributor")
    search_fields = ("route_number",)
    inlines = [RouteStopInline]
    readonly_fields = ("route_number",)

    def stop_count(self, obj):
        return obj.stops.count()
    stop_count.short_description = "Stops"


@admin.register(RouteStop)
class RouteStopAdmin(admin.ModelAdmin):
    list_display = (
        "route", "stop_order", "vendor", "status",
        "distance_from_prev_km", "estimated_arrival",
    )
    list_filter = ("status", "route__route_date")
    search_fields = ("vendor__business_name", "route__route_number")
