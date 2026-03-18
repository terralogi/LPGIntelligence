from django.contrib import admin

from .models import Distributor


@admin.register(Distributor)
class DistributorAdmin(admin.ModelAdmin):
    list_display = ["business_name", "city", "fleet_size", "is_approved", "is_active"]
    list_filter = ["is_approved", "is_active", "county"]
    search_fields = ["business_name", "registration_number", "license_number", "phone_number"]
    readonly_fields = ["created_at", "updated_at"]
