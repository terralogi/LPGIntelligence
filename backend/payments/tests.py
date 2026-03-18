"""Tests for Payment models and GraphQL operations."""

import pytest
from decimal import Decimal

from core.factories import (
    OrderFactory, OrderItemFactory, PaymentFactory, UserFactory,
)
from payments.models import Payment


@pytest.mark.django_db
class TestPaymentModel:
    def test_transaction_id_auto_generated(self):
        payment = PaymentFactory()
        assert payment.transaction_id.startswith("PAY-")

    def test_payment_syncs_order_status_to_paid(self):
        order = OrderFactory(delivery_fee_kes=0)
        OrderItemFactory(order=order, quantity=10, unit_price_kes=1000)
        order.refresh_from_db()
        assert order.total_amount_kes == Decimal("10000.00")

        PaymentFactory(order=order, amount_kes=Decimal("10000.00"), status="completed")
        order.refresh_from_db()
        assert order.payment_status == "paid"

    def test_payment_syncs_order_status_to_partial(self):
        order = OrderFactory(delivery_fee_kes=0)
        OrderItemFactory(order=order, quantity=10, unit_price_kes=1000)
        order.refresh_from_db()

        PaymentFactory(order=order, amount_kes=Decimal("5000.00"), status="completed")
        order.refresh_from_db()
        assert order.payment_status == "partial"


@pytest.mark.django_db
class TestPaymentMutations:
    def test_record_payment(self, execute_query):
        order = OrderFactory(delivery_fee_kes=0)
        OrderItemFactory(order=order, quantity=5, unit_price_kes=1000)

        result = execute_query(
            """
            mutation($orderId: ID!) {
                recordPayment(
                    orderId: $orderId
                    method: "mpesa"
                    amountKes: "5000.00"
                    mpesaReceipt: "QK12AB34CD"
                    mpesaPhone: "+254700000000"
                ) {
                    ok
                    payment { transactionId method status amountKes }
                }
            }
            """,
            variables={"orderId": str(order.pk)},
        )
        assert result.errors is None
        data = result.data["recordPayment"]
        assert data["ok"] is True
        assert data["payment"]["method"] == "MPESA"
        assert data["payment"]["status"] == "COMPLETED"


@pytest.mark.django_db
class TestPaymentQueries:
    def test_payments_by_order(self, execute_query):
        order = OrderFactory()
        PaymentFactory.create_batch(2, order=order)
        result = execute_query(
            '{ paymentsByOrder(orderId: "%s") { transactionId } }' % order.pk
        )
        assert result.errors is None
        assert len(result.data["paymentsByOrder"]) == 2
