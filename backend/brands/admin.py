from django.contrib import admin

from .models import Brand, BrandPrice, BrandDistributor, BrandPlantAuthorization, PlantCapacityAllocation


class BrandPriceInline(admin.TabularInline):
    model = BrandPrice
    extra = 0


@admin.register(Brand)
class BrandAdmin(admin.ModelAdmin):
    list_display = ["name", "code", "city", "is_active", "bcrm_compliance_score"]
    list_filter = ["is_active", "city"]
    search_fields = ["name", "code", "company_name", "license_number"]
    readonly_fields = ["created_at", "updated_at"]
    inlines = [BrandPriceInline]


@admin.register(BrandDistributor)
class BrandDistributorAdmin(admin.ModelAdmin):
    list_display = ["brand", "distributor", "is_active", "exclusive_territory"]
    list_filter = ["is_active"]
    search_fields = ["brand__name", "distributor__business_name"]
    readonly_fields = ["created_at", "updated_at"]


class PlantCapacityAllocationInline(admin.TabularInline):
    model = PlantCapacityAllocation
    extra = 0


@admin.register(BrandPlantAuthorization)
class BrandPlantAuthorizationAdmin(admin.ModelAdmin):
    list_display = ["brand", "filling_plant", "is_active"]
    list_filter = ["is_active", "brand"]
    search_fields = ["brand__name", "filling_plant__name", "contract_number"]
    readonly_fields = ["created_at", "updated_at"]
    inlines = [PlantCapacityAllocationInline]
