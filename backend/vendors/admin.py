from django.contrib import admin

from .models import Vendor


@admin.register(Vendor)
class VendorAdmin(admin.ModelAdmin):
    list_display = ["business_name", "city", "county", "is_verified", "is_active"]
    list_filter = ["is_verified", "is_active", "shop_type", "county"]
    search_fields = ["business_name", "owner_name", "phone_number", "registration_number"]
    readonly_fields = ["created_at", "updated_at"]
