import graphene
from graphene_django import DjangoObjectType

from .models import Order, OrderItem


class OrderItemType(DjangoObjectType):
    class Meta:
        model = OrderItem
        fields = "__all__"

    def resolve_brand(self, info):
        return info.context.loaders.brand.load(self.brand_id)


class OrderType(DjangoObjectType):
    items = graphene.List(OrderItemType)
    grand_total_kes = graphene.Decimal()

    class Meta:
        model = Order
        fields = "__all__"

    def resolve_items(self, info):
        return info.context.loaders.order_items.load(self.pk)

    def resolve_grand_total_kes(self, info):
        return self.grand_total_kes

    def resolve_vendor(self, info):
        return info.context.loaders.vendor.load(self.vendor_id)

    def resolve_distributor(self, info):
        if self.distributor_id:
            return info.context.loaders.distributor.load(self.distributor_id)
        return None


class Query(graphene.ObjectType):
    order = graphene.Field(OrderType, id=graphene.ID(required=True))
    orders_by_vendor = graphene.List(OrderType, vendor_id=graphene.ID(required=True))
    orders_by_distributor = graphene.List(OrderType, distributor_id=graphene.ID(required=True))

    def resolve_order(root, info, id):
        return Order.objects.filter(pk=id).first()

    def resolve_orders_by_vendor(root, info, vendor_id):
        return Order.objects.filter(vendor_id=vendor_id)

    def resolve_orders_by_distributor(root, info, distributor_id):
        return Order.objects.filter(distributor_id=distributor_id)


class Mutation(graphene.ObjectType):
    pass
