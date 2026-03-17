import graphene
from graphene_django import DjangoObjectType

from .models import Vendor
from cylinders.models import CylinderInventory


class CylinderInventoryType(DjangoObjectType):
    class Meta:
        model = CylinderInventory
        fields = ["brand", "cylinder_size", "cylinder_status", "count"]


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
        return info.context.loaders.vendor.load(int(id))

    def resolve_all_vendors(root, info, is_active=None):
        qs = Vendor.objects.all()
        if is_active is not None:
            qs = qs.filter(is_active=is_active)
        return qs


class Mutation(graphene.ObjectType):
    pass
