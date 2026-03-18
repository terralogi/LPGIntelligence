import graphene
from graphene_django import DjangoObjectType
from django.contrib.auth.models import User
from django.db import transaction

from .models import Distributor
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

    distributor = graphene.Field(DistributorType)
    ok = graphene.Boolean()

    @transaction.atomic
    def mutate(root, info, username, password, email, **kwargs):
        user = User.objects.create_user(username=username, password=password, email=email)
        dist = Distributor(user=user, email=email, **kwargs)
        dist.full_clean()
        dist.save()
        return RegisterDistributor(distributor=dist, ok=True)


class Mutation(graphene.ObjectType):
    register_distributor = RegisterDistributor.Field()
