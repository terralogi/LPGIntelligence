import graphene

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
    pass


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
    pass


schema = graphene.Schema(query=Query, mutation=Mutation)