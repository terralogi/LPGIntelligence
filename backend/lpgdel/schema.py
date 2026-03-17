import graphene
import graphql_jwt

from brands.schema import Query as BrandsQuery, Mutation as BrandsMutation
from plants.schema import Query as PlantsQuery, Mutation as PlantsMutation
from distributors.schema import Query as DistributorsQuery, Mutation as DistributorsMutation
from vendors.schema import Query as VendorsQuery, Mutation as VendorsMutation
from cylinders.schema import Query as CylindersQuery, Mutation as CylindersMutation
from orders.schema import Query as OrdersQuery, Mutation as OrdersMutation
from payments.schema import Query as PaymentsQuery, Mutation as PaymentsMutation


class Query(
    BrandsQuery,
    PlantsQuery,
    DistributorsQuery,
    VendorsQuery,
    CylindersQuery,
    OrdersQuery,
    PaymentsQuery,
    graphene.ObjectType,
):
    me = graphene.Field("brands.schema.BrandType")

    def resolve_me(root, info):
        user = info.context.user
        if user.is_authenticated:
            return user
        return None


class Mutation(
    BrandsMutation,
    PlantsMutation,
    DistributorsMutation,
    VendorsMutation,
    CylindersMutation,
    OrdersMutation,
    PaymentsMutation,
    graphene.ObjectType,
):
    # JWT auth mutations
    token_auth = graphql_jwt.ObtainJSONWebToken.Field()
    verify_token = graphql_jwt.Verify.Field()
    refresh_token = graphql_jwt.Refresh.Field()


schema = graphene.Schema(query=Query, mutation=Mutation)