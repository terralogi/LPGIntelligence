from django.contrib import admin
from django.contrib.auth.admin import UserAdmin as BaseUserAdmin
from django.contrib.auth.models import User

from core.models import UserMembership


class UserMembershipInline(admin.TabularInline):
    model = UserMembership
    extra = 1


class UserAdmin(BaseUserAdmin):
    inlines = [UserMembershipInline]


admin.site.unregister(User)
admin.site.register(User, UserAdmin)


@admin.register(UserMembership)
class UserMembershipAdmin(admin.ModelAdmin):
    list_display = ("user", "role", "organization", "is_demo", "created_at")
    list_filter = ("role", "is_demo")
    search_fields = ("user__username", "user__email", "organization")
