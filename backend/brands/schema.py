import graphene
from graphene_django import DjangoObjectType

from .models import Brand, BrandPrice, BrandDistributor, BrandPlantAuthorization, PlantCapacityAllocation


# ---------- Types ----------


class BrandPriceType(DjangoObjectType):
    class Meta:
        model = BrandPrice
        fields = "__all__"


class BrandType(DjangoObjectType):
    prices = graphene.List(BrandPriceType)

    class Meta:
        model = Brand
        fields = "__all__"

    def resolve_prices(self, info):
        return info.context.loaders.brand_prices.load(self.pk)


class BrandDistributorType(DjangoObjectType):
    class Meta:
        model = BrandDistributor
        fields = "__all__"


class PlantCapacityAllocationType(DjangoObjectType):
    class Meta:
        model = PlantCapacityAllocation
        fields = "__all__"


class BrandPlantAuthorizationType(DjangoObjectType):
    class Meta:
        model = BrandPlantAuthorization
        fields = "__all__"


# ---------- Queries ----------


class Query(graphene.ObjectType):
    brand = graphene.Field(BrandType, id=graphene.ID(required=True))
    all_brands = graphene.List(BrandType, is_active=graphene.Boolean())

    def resolve_brand(root, info, id):
        return info.context.loaders.brand.load(int(id))

    def resolve_all_brands(root, info, is_active=None):
        qs = Brand.objects.all()
        if is_active is not None:
            qs = qs.filter(is_active=is_active)
        return qs


# ---------- Mutations ----------


class CreateBrand(graphene.Mutation):
    class Arguments:
        name = graphene.String(required=True)
        code = graphene.String(required=True)
        company_name = graphene.String(required=True)
        license_number = graphene.String(required=True)
        contact_person = graphene.String(required=True)
        email = graphene.String(required=True)
        phone_number = graphene.String(required=True)
        headquarters_address = graphene.String(required=True)
        city = graphene.String(required=True)

    brand = graphene.Field(BrandType)
    ok = graphene.Boolean()

    def mutate(root, info, **kwargs):
        brand = Brand(**kwargs, created_by=info.context.user)
        brand.full_clean()
        brand.save()
        return CreateBrand(brand=brand, ok=True)


class Mutation(graphene.ObjectType):
    create_brand = CreateBrand.Field()
