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


class Query(graphene.ObjectType):
    vendor = graphene.Field(VendorType, id=graphene.ID(required=True))
    all_vendors = graphene.List(VendorType, is_active=graphene.Boolean())

    def resolve_vendor(root, info, id):
        return Vendor.objects.filter(pk=id).first()

    def resolve_all_vendors(root, info, is_active=None):
        qs = Vendor.objects.all()
        if is_active is not None:
            qs = qs.filter(is_active=is_active)
        return qs


# ---------- Mutations ----------


class RegisterVendor(graphene.Mutation):
    """Register a new vendor account."""

    class Arguments:
        username = graphene.String(required=True)
        password = graphene.String(required=True)
        email = graphene.String()
        business_name = graphene.String(required=True)
        registration_number = graphene.String(required=True)
        shop_type = graphene.String()
        owner_name = graphene.String(required=True)
        phone_number = graphene.String(required=True)
        mpesa_number = graphene.String()
        physical_address = graphene.String(required=True)
        city = graphene.String(required=True)
        county = graphene.String(required=True)
        latitude = graphene.Decimal()
        longitude = graphene.Decimal()

    vendor = graphene.Field(VendorType)
    ok = graphene.Boolean()

    @transaction.atomic
    def mutate(root, info, username, password, **kwargs):
        email = kwargs.pop("email", "")
        user = User.objects.create_user(username=username, password=password, email=email)
        vendor = Vendor(user=user, email=email, **kwargs)
        vendor.full_clean()
        vendor.save()
        return RegisterVendor(vendor=vendor, ok=True)


class Mutation(graphene.ObjectType):
    register_vendor = RegisterVendor.Field()
