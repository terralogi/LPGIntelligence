import graphene
from graphene_django import DjangoObjectType
from django.contrib.auth.models import User
from django.db import transaction

from .models import Vendor
from cylinders.schema import CylinderInventoryType


class VendorType(DjangoObjectType):
    inventory = graphene.List(CylinderInventoryType)

    class Meta:
        model = Vendor
        fields = "__all__"

    def resolve_inventory(self, info):
        return info.context.loaders.inventory.load(("vendor", self.pk))


def _require_auth(info):
    user = info.context.user
    if not user or not user.is_authenticated:
        raise PermissionError("Authentication required.")
    return user


class Query(graphene.ObjectType):
    vendor = graphene.Field(VendorType, id=graphene.ID(required=True))
    all_vendors = graphene.List(VendorType, is_active=graphene.Boolean())
    my_vendor = graphene.Field(VendorType)

    def resolve_vendor(root, info, id):
        return Vendor.objects.filter(pk=id).first()

    def resolve_all_vendors(root, info, is_active=None):
        qs = Vendor.objects.all()
        if is_active is not None:
            qs = qs.filter(is_active=is_active)
        return qs

    def resolve_my_vendor(root, info):
        user = _require_auth(info)
        return Vendor.objects.filter(user=user).first()


# ---------- Mutations ----------


class RegisterVendor(graphene.Mutation):
    """Register a new vendor account."""

    class Arguments:
        username = graphene.String(required=True)
        password = graphene.String(required=True)
        business_name = graphene.String(required=True)
        phone_number = graphene.String(required=True)
        email = graphene.String()
        registration_number = graphene.String()
        shop_type = graphene.String()
        owner_name = graphene.String()
        mpesa_number = graphene.String()
        physical_address = graphene.String()
        city = graphene.String()
        county = graphene.String()
        latitude = graphene.Decimal()
        longitude = graphene.Decimal()

    vendor = graphene.Field(VendorType)
    ok = graphene.Boolean()

    @transaction.atomic
    def mutate(root, info, username, password, **kwargs):
        email = kwargs.pop("email", "")
        user = User.objects.create_user(
            username=username, password=password, email=email
        )
        vendor = Vendor(user=user, email=email, **kwargs)
        vendor.full_clean()
        vendor.save()
        return RegisterVendor(vendor=vendor, ok=True)


class Mutation(graphene.ObjectType):
    register_vendor = RegisterVendor.Field()
