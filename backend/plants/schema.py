import graphene
from graphene_django import DjangoObjectType

from .models import FillingPlant, PlantCapacity


class PlantCapacityType(DjangoObjectType):
    class Meta:
        model = PlantCapacity
        fields = "__all__"


class FillingPlantType(DjangoObjectType):
    capacities = graphene.List(PlantCapacityType)

    class Meta:
        model = FillingPlant
        fields = "__all__"

    def resolve_capacities(self, info):
        return info.context.loaders.plant_capacities.load(self.pk)


class Query(graphene.ObjectType):
    filling_plant = graphene.Field(FillingPlantType, id=graphene.ID(required=True))
    all_filling_plants = graphene.List(FillingPlantType, is_active=graphene.Boolean())

    def resolve_filling_plant(root, info, id):
        return info.context.loaders.filling_plant.load(int(id))

    def resolve_all_filling_plants(root, info, is_active=None):
        qs = FillingPlant.objects.all()
        if is_active is not None:
            qs = qs.filter(is_active=is_active)
        return qs


class Mutation(graphene.ObjectType):
    pass
