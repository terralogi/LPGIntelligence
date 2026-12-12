import graphene
from graphene_django import DjangoObjectType
from django.contrib.auth.models import User
from django.db import transaction
from django.utils import timezone

from .models import Vendor
from brands.schema import BrandType
from cylinders.schema import CylinderInventoryType
from core.audit import record_audit
from distributors.models import Distributor


class VendorType(DjangoObjectType):
    inventory = graphene.List(CylinderInventoryType)
    brands = graphene.List(lambda: BrandType)

    class Meta:
        model = Vendor
        fields = "__all__"

    def resolve_inventory(self, info):
        return info.context.loaders.inventory.load(("vendor", self.pk))

    def resolve_brands(self, info):
        return self.brands.all()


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
        brand_ids = graphene.List(graphene.ID)
        accept_terms = graphene.Boolean(required=True)

    vendor = graphene.Field(VendorType)
    ok = graphene.Boolean()

    @transaction.atomic
    def mutate(root, info, username, password, accept_terms, **kwargs):
        from django.contrib.auth.password_validation import validate_password

        if not accept_terms:
            raise ValueError("You must accept the terms to register.")
        if User.objects.filter(username=username).exists():
            raise ValueError("An account with this email already exists.")
        validate_password(password)

        email = kwargs.pop("email", "") or ""
        brand_ids = kwargs.pop("brand_ids", None) or []
        for key in ("owner_name", "mpesa_number", "physical_address", "city", "county"):
            if kwargs.get(key) is None:
                kwargs[key] = ""
        kwargs["shop_type"] = kwargs.get("shop_type") or "standalone"
        registration_number = kwargs.get("registration_number")
        if (
            registration_number
            and Vendor.objects.filter(registration_number=registration_number).exists()
        ):
            raise ValueError("That registration number is already in use.")

        user = User.objects.create_user(
            username=username, password=password, email=email
        )
        vendor = Vendor(
            user=user,
            email=email,
            terms_accepted_at=timezone.now(),
            **kwargs,
        )
        vendor.full_clean()
        vendor.save()
        if brand_ids:
            vendor.brands.set(brand_ids)
        record_audit(user, "Registered vendor", vendor.business_name)
        return RegisterVendor(vendor=vendor, ok=True)


class VerifyVendor(graphene.Mutation):
    """Platform staff mark a newly registered vendor as verified."""

    class Arguments:
        vendor_id = graphene.ID(required=True)

    vendor = graphene.Field(VendorType)
    ok = graphene.Boolean()

    def mutate(root, info, vendor_id):
        user = _require_auth(info)
        if not user.is_staff:
            raise PermissionError("Only platform staff can verify vendors.")
        vendor = Vendor.objects.get(pk=vendor_id)
        vendor.is_verified = True
        vendor.save(update_fields=["is_verified", "updated_at"])
        record_audit(user, "Verified vendor", vendor.business_name)
        return VerifyVendor(vendor=vendor, ok=True)


class SetVendorDepot(graphene.Mutation):
    """Link the signed-in vendor to an approved depot."""

    class Arguments:
        depot_registration_number = graphene.String(required=True)

    vendor = graphene.Field(VendorType)
    ok = graphene.Boolean()

    def mutate(root, info, depot_registration_number):
        user = _require_auth(info)
        vendor = Vendor.objects.filter(user=user).first()
        if vendor is None:
            raise ValueError("No vendor profile found for this account.")

        registration_number = depot_registration_number.strip()
        if not registration_number:
            raise ValueError("Enter your depot registration number.")

        depot = Distributor.objects.filter(
            registration_number__iexact=registration_number
        ).first()
        if depot is None:
            raise ValueError("No depot matches that registration number.")
        if not depot.is_approved:
            raise ValueError("That depot has not been approved yet.")

        if vendor.distributor_id != depot.pk:
            vendor.distributor = depot
            vendor.save(update_fields=["distributor", "updated_at"])

        return SetVendorDepot(vendor=vendor, ok=True)


class Mutation(graphene.ObjectType):
    register_vendor = RegisterVendor.Field()
    verify_vendor = VerifyVendor.Field()
    set_vendor_depot = SetVendorDepot.Field()
