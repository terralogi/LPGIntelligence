import graphene
from graphene_django import DjangoObjectType

from .models import Payment


class PaymentType(DjangoObjectType):
    class Meta:
        model = Payment
        fields = "__all__"

    def resolve_order(self, info):
        # order FK is PROTECT so always present; no dataloader needed for single FK
        # but if queried in a list context the brand/vendor loaders handle that
        return self.order


class Query(graphene.ObjectType):
    payment = graphene.Field(PaymentType, id=graphene.ID(required=True))
    payments_by_order = graphene.List(PaymentType, order_id=graphene.ID(required=True))

    def resolve_payment(root, info, id):
        return Payment.objects.filter(pk=id).first()

    def resolve_payments_by_order(root, info, order_id):
        return Payment.objects.filter(order_id=order_id)


class Mutation(graphene.ObjectType):
    pass
