import graphene
from graphene_django import DjangoObjectType

from .models import Distributor
from cylinders.models import CylinderInventory


class CylinderInventoryType(DjangoObjectType):
    class Meta:
        model = CylinderInventory
        fields = ["brand", "cylinder_size", "cylinder_status", "count"]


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
        return info.context.loaders.distributor.load(int(id))

    def resolve_all_distributors(root, info, is_active=None):
        qs = Distributor.objects.all()
        if is_active is not None:
            qs = qs.filter(is_active=is_active)
        return qs


class Mutation(graphene.ObjectType):
    pass
