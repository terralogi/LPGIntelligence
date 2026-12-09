import graphene
from graphene_django import DjangoObjectType
from django.utils import timezone

from .models import Payment


class PaymentType(DjangoObjectType):
    class Meta:
        model = Payment
        fields = "__all__"


class Query(graphene.ObjectType):
    payment = graphene.Field(PaymentType, id=graphene.ID(required=True))
    payments_by_order = graphene.List(PaymentType, order_id=graphene.ID(required=True))
    my_vendor_payments = graphene.List(PaymentType)

    def resolve_payment(root, info, id):
        return Payment.objects.filter(pk=id).first()

    def resolve_payments_by_order(root, info, order_id):
        return Payment.objects.filter(order_id=order_id)

    def resolve_my_vendor_payments(root, info):
        user = _require_auth(info)
        vendor = getattr(user, "vendor_profile", None)
        if vendor is None:
            return Payment.objects.none()
        return Payment.objects.filter(order__vendor=vendor).select_related("order")


# ---------- Mutations ----------


def _require_auth(info):
    user = info.context.user
    if not user or not user.is_authenticated:
        raise PermissionError("Authentication required.")
    return user


class RecordPayment(graphene.Mutation):
    """
    Record a payment against an order.

    Automatically syncs the order's payment_status (unpaid / partial / paid).
    """

    class Arguments:
        order_id = graphene.ID(required=True)
        method = graphene.String(required=True)
        amount_kes = graphene.Decimal(required=True)
        mpesa_receipt = graphene.String()
        mpesa_phone = graphene.String()
        notes = graphene.String()

    payment = graphene.Field(PaymentType)
    ok = graphene.Boolean()

    def mutate(root, info, order_id, method, amount_kes, **kwargs):
        user = _require_auth(info)

        valid_methods = dict(Payment.METHOD_CHOICES)
        if method not in valid_methods:
            raise ValueError(f"Invalid method: {method}. Use: {list(valid_methods)}")

        payment = Payment(
            order_id=order_id,
            payer=user,
            method=method,
            amount_kes=amount_kes,
            status="completed",
            paid_at=timezone.now(),
            mpesa_receipt=kwargs.get("mpesa_receipt", ""),
            mpesa_phone=kwargs.get("mpesa_phone", ""),
            notes=kwargs.get("notes", ""),
        )
        payment.full_clean()
        payment.save()  # triggers _sync_order_payment_status
        return RecordPayment(payment=payment, ok=True)


class Mutation(graphene.ObjectType):
    record_payment = RecordPayment.Field()
