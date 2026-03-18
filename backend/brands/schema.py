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
        return Brand.objects.filter(pk=id).first()

    def resolve_all_brands(root, info, is_active=None):
        qs = Brand.objects.all()
        if is_active is not None:
            qs = qs.filter(is_active=is_active)
        return qs


# ---------- Mutations ----------


def _require_auth(info):
    user = info.context.user
    if not user or not user.is_authenticated:
        raise PermissionError("Authentication required.")
    return user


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
        user = _require_auth(info)
        brand = Brand(**kwargs, created_by=user)
        brand.full_clean()
        brand.save()
        return CreateBrand(brand=brand, ok=True)


class SetBrandPrice(graphene.Mutation):
    """Create or update a price row for a brand + cylinder size."""

    class Arguments:
        brand_id = graphene.ID(required=True)
        cylinder_size = graphene.String(required=True)
        refill_price_kes = graphene.Decimal(required=True)
        cylinder_deposit_kes = graphene.Decimal(required=True)

    price = graphene.Field(BrandPriceType)
    ok = graphene.Boolean()

    def mutate(root, info, brand_id, cylinder_size, refill_price_kes, cylinder_deposit_kes):
        _require_auth(info)
        brand = Brand.objects.get(pk=brand_id)
        price, _ = BrandPrice.objects.update_or_create(
            brand=brand,
            cylinder_size=cylinder_size,
            defaults={
                "refill_price_kes": refill_price_kes,
                "cylinder_deposit_kes": cylinder_deposit_kes,
            },
        )
        return SetBrandPrice(price=price, ok=True)


class AuthorizeDistributor(graphene.Mutation):
    """Link a distributor to a brand with contract terms."""

    class Arguments:
        brand_id = graphene.ID(required=True)
        distributor_id = graphene.ID(required=True)
        contract_number = graphene.String(required=True)
        credit_limit_kes = graphene.Decimal()
        monthly_target = graphene.Int()
        assigned_regions = graphene.List(graphene.String)

    authorization = graphene.Field(BrandDistributorType)
    ok = graphene.Boolean()

    def mutate(root, info, brand_id, distributor_id, contract_number, **kwargs):
        _require_auth(info)
        auth = BrandDistributor.objects.create(
            brand_id=brand_id,
            distributor_id=distributor_id,
            contract_number=contract_number,
            credit_limit_kes=kwargs.get("credit_limit_kes", 0),
            monthly_target=kwargs.get("monthly_target", 0),
            assigned_regions=kwargs.get("assigned_regions", []),
        )
        return AuthorizeDistributor(authorization=auth, ok=True)


class AuthorizePlant(graphene.Mutation):
    """Authorize a filling plant to refill cylinders for a brand."""

    class Arguments:
        brand_id = graphene.ID(required=True)
        filling_plant_id = graphene.ID(required=True)
        contract_number = graphene.String(required=True)
        processing_fee_kes = graphene.Decimal(required=True)

    authorization = graphene.Field(BrandPlantAuthorizationType)
    ok = graphene.Boolean()

    def mutate(root, info, **kwargs):
        _require_auth(info)
        auth = BrandPlantAuthorization.objects.create(**kwargs)
        return AuthorizePlant(authorization=auth, ok=True)


class Mutation(graphene.ObjectType):
    create_brand = CreateBrand.Field()
    set_brand_price = SetBrandPrice.Field()
    authorize_distributor = AuthorizeDistributor.Field()
    authorize_plant = AuthorizePlant.Field()
