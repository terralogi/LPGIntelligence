from django.contrib import admin

from .models import FillingPlant, PlantCapacity


class PlantCapacityInline(admin.TabularInline):
    model = PlantCapacity
    extra = 0


@admin.register(FillingPlant)
class FillingPlantAdmin(admin.ModelAdmin):
    list_display = ["name", "code", "city", "county", "is_active"]
    list_filter = ["is_active", "county"]
    search_fields = ["name", "code", "license_number", "manager_name"]
    readonly_fields = ["created_at", "updated_at"]
    inlines = [PlantCapacityInline]
