import graphene
import graphql_jwt
from django.conf import settings

from brands.schema import Query as BrandsQuery, Mutation as BrandsMutation
from notifications.schema import (
    Query as NotificationsQuery,
    Mutation as NotificationsMutation,
)
from plants.schema import Query as PlantsQuery, Mutation as PlantsMutation
from distributors.schema import Query as DistributorsQuery, Mutation as DistributorsMutation
from vendors.schema import Query as VendorsQuery, Mutation as VendorsMutation
from cylinders.schema import Query as CylindersQuery, Mutation as CylindersMutation
from orders.schema import Query as OrdersQuery, Mutation as OrdersMutation
from payments.schema import Query as PaymentsQuery, Mutation as PaymentsMutation
from routing.schema import Query as RoutingQuery, Mutation as RoutingMutation
from core.schema import Query as CoreQuery, Mutation as CoreMutation

_query_bases = [
    CoreQuery,
    BrandsQuery,
    NotificationsQuery,
    PlantsQuery,
    DistributorsQuery,
    VendorsQuery,
    CylindersQuery,
    OrdersQuery,
    PaymentsQuery,
    RoutingQuery,
]
_mutation_bases = [
    CoreMutation,
    BrandsMutation,
    NotificationsMutation,
    PlantsMutation,
    DistributorsMutation,
    VendorsMutation,
    CylindersMutation,
    OrdersMutation,
    PaymentsMutation,
    RoutingMutation,
]

# Demo-only fields are not even exposed in the schema unless explicitly enabled.
if settings.DEMO_MODE:
    from core.demo_schema import Query as DemoQuery, Mutation as DemoMutation

    _query_bases.insert(1, DemoQuery)
    _mutation_bases.insert(1, DemoMutation)


class Query(*_query_bases, graphene.ObjectType):
    pass


class Mutation(*_mutation_bases, graphene.ObjectType):
    # JWT auth mutations (kept for compatibility with existing clients)
    token_auth = graphql_jwt.ObtainJSONWebToken.Field()
    verify_token = graphql_jwt.Verify.Field()
    refresh_token = graphql_jwt.Refresh.Field()


schema = graphene.Schema(query=Query, mutation=Mutation)
