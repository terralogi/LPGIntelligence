import graphene
from graphene_django import DjangoObjectType
from django.contrib.auth.models import User
from django.db import transaction
from django.utils import timezone

from .models import Distributor, Driver
from core.audit import record_audit
from core.models import UserMembership
from cylinders.models import InventoryTransfer
from cylinders.schema import CylinderInventoryType, InventoryTransferType
from routing.models import Vehicle


class DriverType(DjangoObjectType):
    class Meta:
        model = Driver
        fields = "__all__"


class DistributorType(DjangoObjectType):
    inventory = graphene.List(CylinderInventoryType)
    drivers = graphene.List(DriverType)

    class Meta:
        model = Distributor
        fields = "__all__"

    def resolve_inventory(self, info):
        return info.context.loaders.inventory.load(("distributor", self.pk))

    def resolve_drivers(self, info):
        return self.drivers.filter(is_active=True)


class Query(graphene.ObjectType):
    distributor = graphene.Field(DistributorType, id=graphene.ID(required=True))
    all_distributors = graphene.List(DistributorType, is_active=graphene.Boolean())
    my_distributor = graphene.Field(DistributorType)
    my_driver = graphene.Field(DriverType)
    my_driver_transfers = graphene.List(InventoryTransferType, limit=graphene.Int(default_value=50))

    def resolve_distributor(root, info, id):
        return Distributor.objects.filter(pk=id).first()

    def resolve_all_distributors(root, info, is_active=None):
        qs = Distributor.objects.all()
        if is_active is not None:
            qs = qs.filter(is_active=is_active)
        return qs

    def resolve_my_distributor(root, info):
        user = _require_auth(info)
        return getattr(user, "distributor_profile", None)

    def resolve_my_driver(root, info):
        user = _require_auth(info)
        return getattr(user, "driver_profile", None)

    def resolve_my_driver_transfers(root, info, limit=50):
        user = _require_auth(info)
        return (
            InventoryTransfer.objects.filter(confirmed_by=user)
            .prefetch_related("items")
            .order_by("-created_at")[:limit]
        )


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
        record_audit(user, "Registered depot", dist.business_name)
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
        record_audit(user, "Approved depot", dist.business_name)
        return ApproveDistributor(distributor=dist, ok=True)


class RegisterDriver(graphene.Mutation):
    """Register a driver who can link to an approved depot afterwards."""

    class Arguments:
        username = graphene.String(required=True)
        password = graphene.String(required=True)
        email = graphene.String(required=True)
        full_name = graphene.String(required=True)
        phone_number = graphene.String(required=True)
        licence_number = graphene.String(required=True)
        depot_registration_number = graphene.String()
        vehicle_plate = graphene.String()
        accept_terms = graphene.Boolean(required=True)

    driver = graphene.Field(DriverType)
    ok = graphene.Boolean()

    @transaction.atomic
    def mutate(
        root,
        info,
        username,
        password,
        email,
        full_name,
        phone_number,
        licence_number,
        accept_terms,
        depot_registration_number=None,
        vehicle_plate=None,
    ):
        from django.contrib.auth.password_validation import validate_password

        if not accept_terms:
            raise ValueError("You must accept the terms to register.")
        if User.objects.filter(username=username).exists():
            raise ValueError("An account with this email already exists.")
        if Driver.objects.filter(licence_number=licence_number).exists():
            raise ValueError("That driver licence number is already in use.")

        depot = None
        registration_number = (depot_registration_number or "").strip()
        if registration_number:
            depot = Distributor.objects.filter(
                registration_number__iexact=registration_number
            ).first()
            if depot is None:
                raise ValueError("No depot matches that registration number.")
            if not depot.is_approved:
                raise ValueError("That depot has not been approved yet.")

        vehicle = None
        if vehicle_plate:
            if depot is None:
                raise ValueError(
                    "Enter your depot registration number before adding a vehicle."
                )
            vehicle = Vehicle.objects.filter(
                distributor=depot,
                plate_number=vehicle_plate.strip().upper(),
            ).first()
            if vehicle is None:
                raise ValueError("No vehicle with that plate belongs to the depot.")

        validate_password(password)
        user = User.objects.create_user(
            username=username, password=password, email=email
        )
        driver = Driver(
            user=user,
            distributor=depot,
            full_name=full_name,
            phone_number=phone_number,
            licence_number=licence_number,
            vehicle=vehicle,
            terms_accepted_at=timezone.now(),
        )
        driver.full_clean()
        driver.save()
        record_audit(user, "Registered driver", driver.full_name)
        return RegisterDriver(driver=driver, ok=True)


class SetDriverDepot(graphene.Mutation):
    """Link the signed-in driver to an approved depot and request approval."""

    class Arguments:
        depot_registration_number = graphene.String(required=True)

    driver = graphene.Field(DriverType)
    ok = graphene.Boolean()

    def mutate(root, info, depot_registration_number):
        user = _require_auth(info)
        driver = getattr(user, "driver_profile", None)
        if driver is None:
            raise ValueError("No driver profile found for this account.")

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

        if driver.distributor_id != depot.pk:
            driver.distributor = depot
            driver.vehicle = None
            driver.is_approved = False
            driver.approval_date = None
            driver.save(
                update_fields=[
                    "distributor",
                    "vehicle",
                    "is_approved",
                    "approval_date",
                    "updated_at",
                ]
            )

        return SetDriverDepot(driver=driver, ok=True)


class ApproveDriver(graphene.Mutation):
    """Depot owner or platform staff approve a driver."""

    class Arguments:
        driver_id = graphene.ID(required=True)

    driver = graphene.Field(DriverType)
    ok = graphene.Boolean()

    def mutate(root, info, driver_id):
        user = _require_auth(info)
        driver = Driver.objects.select_related("distributor").get(pk=driver_id)
        if driver.distributor is None:
            raise ValueError("Assign this driver to a depot before approval.")
        if not (user.is_staff or driver.distributor.user_id == user.id):
            raise PermissionError(
                "Only the depot owner or platform staff can approve drivers."
            )
        driver.is_approved = True
        driver.approval_date = timezone.localdate()
        driver.save(update_fields=["is_approved", "approval_date", "updated_at"])
        record_audit(user, "Approved driver", driver.full_name)
        return ApproveDriver(driver=driver, ok=True)


class Mutation(graphene.ObjectType):
    register_distributor = RegisterDistributor.Field()
    approve_distributor = ApproveDistributor.Field()
    register_driver = RegisterDriver.Field()
    approve_driver = ApproveDriver.Field()
    set_driver_depot = SetDriverDepot.Field()
