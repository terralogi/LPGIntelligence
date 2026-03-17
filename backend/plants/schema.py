import graphene
from graphene_django import DjangoObjectType

from .models import FillingPlant, PlantCapacity


class PlantCapacityType(DjangoObjectType):
    class Meta:
        model = PlantCapacity
        fields = "__all__"


class FillingPlantType(DjangoObjectType):
    capacities = graphene.List(PlantCapacityType)
    total_daily_capacity = graphene.Int()

    class Meta:
        model = FillingPlant
        fields = "__all__"

    def resolve_capacities(self, info):
        return info.context.loaders.plant_capacities.load(self.pk)

    def resolve_total_daily_capacity(self, info):
        return self.total_daily_capacity


class Query(graphene.ObjectType):
    filling_plant = graphene.Field(FillingPlantType, id=graphene.ID(required=True))
    all_filling_plants = graphene.List(FillingPlantType, is_active=graphene.Boolean())

    def resolve_filling_plant(root, info, id):
        return FillingPlant.objects.filter(pk=id).first()

    def resolve_all_filling_plants(root, info, is_active=None):
        qs = FillingPlant.objects.all()
        if is_active is not None:
            qs = qs.filter(is_active=is_active)
        return qs


# ---------- Mutations ----------


def _require_auth(info):
    user = info.context.user
    if not user or not user.is_authenticated:
        raise PermissionError("Authentication required.")
    return user


class CreateFillingPlant(graphene.Mutation):
    class Arguments:
        name = graphene.String(required=True)
        code = graphene.String(required=True)
        license_number = graphene.String(required=True)
        address = graphene.String(required=True)
        city = graphene.String(required=True)
        county = graphene.String(required=True)
        manager_name = graphene.String(required=True)
        email = graphene.String(required=True)
        phone_number = graphene.String(required=True)
        latitude = graphene.Decimal()
        longitude = graphene.Decimal()

    plant = graphene.Field(FillingPlantType)
    ok = graphene.Boolean()

    def mutate(root, info, **kwargs):
        _require_auth(info)
        plant = FillingPlant(**kwargs)
        plant.full_clean()
        plant.save()
        return CreateFillingPlant(plant=plant, ok=True)


class SetPlantCapacity(graphene.Mutation):
    """Create or update daily capacity for a plant + cylinder size."""

    class Arguments:
        plant_id = graphene.ID(required=True)
        cylinder_size = graphene.String(required=True)
        daily_capacity = graphene.Int(required=True)

    capacity = graphene.Field(PlantCapacityType)
    ok = graphene.Boolean()

    def mutate(root, info, plant_id, cylinder_size, daily_capacity):
        _require_auth(info)
        cap, _ = PlantCapacity.objects.update_or_create(
            plant_id=plant_id,
            cylinder_size=cylinder_size,
            defaults={"daily_capacity": daily_capacity},
        )
        return SetPlantCapacity(capacity=cap, ok=True)


class Mutation(graphene.ObjectType):
    create_filling_plant = CreateFillingPlant.Field()
    set_plant_capacity = SetPlantCapacity.Field()
