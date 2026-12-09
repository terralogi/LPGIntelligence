import graphene
from graphene_django import DjangoObjectType
from django.db import transaction

from .models import Order, OrderItem
from brands.models import BrandPrice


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
    my_vendor_orders = graphene.List(OrderType)

    def resolve_order(root, info, id):
        return Order.objects.filter(pk=id).first()

    def resolve_orders_by_vendor(root, info, vendor_id):
        return Order.objects.filter(vendor_id=vendor_id)

    def resolve_orders_by_distributor(root, info, distributor_id):
        return Order.objects.filter(distributor_id=distributor_id)

    def resolve_my_vendor_orders(root, info):
        user = _require_auth(info)
        vendor = getattr(user, "vendor_profile", None)
        if vendor is None:
            return Order.objects.none()
        return Order.objects.filter(vendor=vendor)


# ---------- Mutations ----------


def _require_auth(info):
    user = info.context.user
    if not user or not user.is_authenticated:
        raise PermissionError("Authentication required.")
    return user


class OrderItemInput(graphene.InputObjectType):
    brand_id = graphene.ID(required=True)
    cylinder_size = graphene.String(required=True)
    quantity = graphene.Int(required=True)
    unit_price_kes = graphene.Decimal()


class CreateOrder(graphene.Mutation):
    """
    Place a new vendor order with one or more line items.

    If unit_price_kes is omitted on an item the current BrandPrice is
    used automatically.
    """

    class Arguments:
        vendor_id = graphene.ID(required=True)
        preferred_delivery_date = graphene.Date(required=True)
        delivery_notes = graphene.String()
        delivery_fee_kes = graphene.Decimal()
        items = graphene.List(OrderItemInput, required=True)

    order = graphene.Field(OrderType)
    ok = graphene.Boolean()

    @transaction.atomic
    def mutate(root, info, vendor_id, preferred_delivery_date, items, **kwargs):
        user = _require_auth(info)
        vendor = getattr(user, "vendor_profile", None)
        if not user.is_staff and (
            vendor is None or str(vendor.pk) != str(vendor_id)
        ):
            raise PermissionError(
                "You can only create orders for your own vendor shop."
            )
        if not items:
            raise ValueError("At least one item is required.")

        order = Order.objects.create(
            vendor_id=vendor_id,
            preferred_delivery_date=preferred_delivery_date,
            delivery_notes=kwargs.get("delivery_notes", ""),
            delivery_fee_kes=kwargs.get("delivery_fee_kes", 0),
        )

        for item in items:
            unit_price = item.get("unit_price_kes")
            if unit_price is None:
                # Auto-lookup from BrandPrice
                try:
                    bp = BrandPrice.objects.get(brand_id=item.brand_id, cylinder_size=item.cylinder_size)
                    unit_price = bp.refill_price_kes
                except BrandPrice.DoesNotExist:
                    raise ValueError(
                        f"No price set for brand {item.brand_id} / size {item.cylinder_size}. "
                        "Provide unit_price_kes explicitly."
                    )

            OrderItem.objects.create(
                order=order,
                brand_id=item.brand_id,
                cylinder_size=item.cylinder_size,
                quantity=item.quantity,
                unit_price_kes=unit_price,
                line_total_kes=item.quantity * unit_price,
            )

        order.recalculate_total()
        order.refresh_from_db()
        return CreateOrder(order=order, ok=True)


class UpdateOrderStatus(graphene.Mutation):
    """
    Advance an order through its lifecycle:
    pending → confirmed → assigned → in_transit → delivered.
    """

    class Arguments:
        order_id = graphene.ID(required=True)
        status = graphene.String(required=True)
        distributor_id = graphene.ID()
        actual_delivery_date = graphene.Date()

    order = graphene.Field(OrderType)
    ok = graphene.Boolean()

    def mutate(root, info, order_id, status, distributor_id=None, actual_delivery_date=None):
        _require_auth(info)
        order = Order.objects.get(pk=order_id)

        valid = dict(Order.STATUS_CHOICES)
        if status not in valid:
            raise ValueError(f"Invalid status: {status}")

        order.status = status
        if distributor_id:
            order.distributor_id = distributor_id
        if actual_delivery_date:
            order.actual_delivery_date = actual_delivery_date
        order.save()
        return UpdateOrderStatus(order=order, ok=True)


class Mutation(graphene.ObjectType):
    create_order = CreateOrder.Field()
    update_order_status = UpdateOrderStatus.Field()
