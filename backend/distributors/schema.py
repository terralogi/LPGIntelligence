import graphene
from graphene_django import DjangoObjectType
from django.contrib.auth.models import User
from django.db import transaction
from django.utils import timezone

from .models import Distributor
from core.models import UserMembership
from cylinders.schema import CylinderInventoryType


class DistributorType(DjangoObjectType):
    inventory = graphene.List(CylinderInventoryType)

    class Meta:
        model = Distributor
        fields = "__all__"

    def resolve_inventory(self, info):
        return info.context.loaders.inventory.load(("distributor", self.pk))


class Query(graphene.ObjectType):
    distributor = graphene.Field(DistributorType, id=graphene.ID(required=True))
    all_distributors = graphene.List(DistributorType, is_active=graphene.Boolean())

    def resolve_distributor(root, info, id):
        return Distributor.objects.filter(pk=id).first()

    def resolve_all_distributors(root, info, is_active=None):
        qs = Distributor.objects.all()
        if is_active is not None:
            qs = qs.filter(is_active=is_active)
        return qs


# ---------- Mutations ----------


def _require_auth(info):
    user = info.context.user
    if not user or not user.is_authenticated:
        raise PermissionError("Authentication required.")
    return user


class RegisterDistributor(graphene.Mutation):
    """Register a new distributor account."""

    class Arguments:
        username = graphene.String(required=True)
        password = graphene.String(required=True)
        email = graphene.String(required=True)
        business_name = graphene.String(required=True)
        registration_number = graphene.String(required=True)
        license_number = graphene.String(required=True)
        phone_number = graphene.String(required=True)
        warehouse_address = graphene.String(required=True)
        city = graphene.String(required=True)
        county = graphene.String(required=True)
        fleet_size = graphene.Int(required=True)
        warehouse_capacity = graphene.Int(required=True)
        accept_terms = graphene.Boolean(required=True)

    distributor = graphene.Field(DistributorType)
    ok = graphene.Boolean()

    @transaction.atomic
    def mutate(root, info, username, password, email, accept_terms, **kwargs):
        from django.contrib.auth.password_validation import validate_password

        if not accept_terms:
            raise ValueError("You must accept the terms to register.")
        if User.objects.filter(username=username).exists():
            raise ValueError("An account with this email already exists.")
        if Distributor.objects.filter(
            registration_number=kwargs.get("registration_number")
        ).exists():
            raise ValueError("That registration number is already in use.")
        if Distributor.objects.filter(
            license_number=kwargs.get("license_number")
        ).exists():
            raise ValueError("That licence number is already in use.")
        validate_password(password)

        user = User.objects.create_user(username=username, password=password, email=email)
        dist = Distributor(
            user=user,
            email=email,
            terms_accepted_at=timezone.now(),
            **kwargs,
        )
        dist.full_clean()
        dist.save()
        UserMembership.objects.update_or_create(
            user=user,
            role="distributor-manager",
            defaults={"organization": dist.business_name, "is_demo": False},
        )
        return RegisterDistributor(distributor=dist, ok=True)


class ApproveDistributor(graphene.Mutation):
    """Platform staff approve a distributor account."""

    class Arguments:
        distributor_id = graphene.ID(required=True)

    distributor = graphene.Field(DistributorType)
    ok = graphene.Boolean()

    def mutate(root, info, distributor_id):
        user = _require_auth(info)
        if not user.is_staff:
            raise PermissionError("Only platform staff can approve distributors.")
        dist = Distributor.objects.get(pk=distributor_id)
        dist.is_approved = True
        dist.approval_date = timezone.localdate()
        dist.save(update_fields=["is_approved", "approval_date", "updated_at"])
        return ApproveDistributor(distributor=dist, ok=True)


class Mutation(graphene.ObjectType):
    register_distributor = RegisterDistributor.Field()
    approve_distributor = ApproveDistributor.Field()
