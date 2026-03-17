import graphene
from graphene_django import DjangoObjectType

from .models import Cylinder, CylinderMovement, CylinderInventory


class CylinderType(DjangoObjectType):
    class Meta:
        model = Cylinder
        fields = "__all__"

    def resolve_brand(self, info):
        return info.context.loaders.brand.load(self.brand_id)


class CylinderMovementType(DjangoObjectType):
    class Meta:
        model = CylinderMovement
        fields = "__all__"


class CylinderInventoryType(DjangoObjectType):
    class Meta:
        model = CylinderInventory
        fields = "__all__"


class Query(graphene.ObjectType):
    cylinder = graphene.Field(CylinderType, id=graphene.ID())
    cylinder_by_serial = graphene.Field(
        CylinderType, serial_number=graphene.String(required=True)
    )
    all_cylinders = graphene.List(CylinderType, status=graphene.String())
    cylinder_movements = graphene.List(
        CylinderMovementType, cylinder_id=graphene.ID(required=True)
    )

    def resolve_cylinder(root, info, id=None):
        return Cylinder.objects.filter(pk=id).first() if id else None

    def resolve_cylinder_by_serial(root, info, serial_number):
        return Cylinder.objects.filter(serial_number=serial_number).first()

    def resolve_all_cylinders(root, info, status=None):
        qs = Cylinder.objects.all()
        if status:
            qs = qs.filter(status=status)
        return qs

    def resolve_cylinder_movements(root, info, cylinder_id):
        return CylinderMovement.objects.filter(cylinder_id=cylinder_id)


class Mutation(graphene.ObjectType):
    pass
