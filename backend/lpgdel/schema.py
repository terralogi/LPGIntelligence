import graphene
import graphql_jwt
from django.contrib.auth import get_user_model
from graphene_django import DjangoObjectType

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

User = get_user_model()


class UserType(DjangoObjectType):
    class Meta:
        model = User
        fields = ("id", "username", "email", "first_name", "last_name", "is_staff", "is_active", "date_joined")


class Query(
    BrandsQuery,
    NotificationsQuery,
    PlantsQuery,
    DistributorsQuery,
    VendorsQuery,
    CylindersQuery,
    OrdersQuery,
    PaymentsQuery,
    RoutingQuery,
    graphene.ObjectType,
):
    me = graphene.Field(UserType)

    def resolve_me(root, info):
        user = info.context.user
        if user.is_authenticated:
            return user
        return None


class Mutation(
    BrandsMutation,
    NotificationsMutation,
    PlantsMutation,
    DistributorsMutation,
    VendorsMutation,
    CylindersMutation,
    OrdersMutation,
    PaymentsMutation,
    RoutingMutation,
    graphene.ObjectType,
):
    # JWT auth mutations
    token_auth = graphql_jwt.ObtainJSONWebToken.Field()
    verify_token = graphql_jwt.Verify.Field()
    refresh_token = graphql_jwt.Refresh.Field()


schema = graphene.Schema(query=Query, mutation=Mutation)