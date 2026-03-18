"""Tests for Order models and GraphQL operations."""

import pytest
from decimal import Decimal

from core.factories import (
    BrandFactory, BrandPriceFactory, VendorFactory,
    OrderFactory, OrderItemFactory,
)
from orders.models import Order


@pytest.mark.django_db
class TestOrderModel:
    def test_order_number_auto_generated(self):
        order = OrderFactory()
        assert order.order_number.startswith("ORD-")

    def test_grand_total_includes_delivery_fee(self):
        order = OrderFactory(delivery_fee_kes=500)
        OrderItemFactory(order=order, quantity=10, unit_price_kes=1800)
        order.refresh_from_db()
        assert order.total_amount_kes == Decimal("18000.00")
        assert order.grand_total_kes == Decimal("18500.00")

    def test_recalculate_total_on_item_save(self):
        order = OrderFactory()
        item = OrderItemFactory(order=order, quantity=5, unit_price_kes=1000)
        order.refresh_from_db()
        assert order.total_amount_kes == Decimal("5000.00")

        # Update item quantity
        item.quantity = 10
        item.save()
        order.refresh_from_db()
        assert order.total_amount_kes == Decimal("10000.00")


@pytest.mark.django_db
class TestOrderMutations:
    def test_create_order_with_items(self, execute_query):
        vendor = VendorFactory()
        brand = BrandFactory()
        BrandPriceFactory(brand=brand, cylinder_size="13kg", refill_price_kes=1800)

        result = execute_query(
            """
            mutation($vendorId: ID!, $brandId: ID!) {
                createOrder(
                    vendorId: $vendorId
                    preferredDeliveryDate: "2026-06-01"
                    items: [
                        { brandId: $brandId, cylinderSize: "13kg", quantity: 10 }
                    ]
                ) {
                    ok
                    order {
                        orderNumber
                        totalAmountKes
                        items { quantity cylinderSize lineTotalKes }
                    }
                }
            }
            """,
            variables={
                "vendorId": str(vendor.pk),
                "brandId": str(brand.pk),
            },
        )
        assert result.errors is None
        data = result.data["createOrder"]
        assert data["ok"] is True
        assert data["order"]["orderNumber"].startswith("ORD-")

    def test_create_order_explicit_price(self, execute_query):
        vendor = VendorFactory()
        brand = BrandFactory()

        result = execute_query(
            """
            mutation($vendorId: ID!, $brandId: ID!) {
                createOrder(
                    vendorId: $vendorId
                    preferredDeliveryDate: "2026-06-01"
                    items: [
                        { brandId: $brandId, cylinderSize: "6kg", quantity: 5, unitPriceKes: "1200.00" }
                    ]
                ) {
                    ok
                    order { totalAmountKes }
                }
            }
            """,
            variables={
                "vendorId": str(vendor.pk),
                "brandId": str(brand.pk),
            },
        )
        assert result.errors is None
        assert result.data["createOrder"]["ok"] is True

    def test_update_order_status(self, execute_query):
        order = OrderFactory()
        result = execute_query(
            """
            mutation($orderId: ID!) {
                updateOrderStatus(orderId: $orderId, status: "confirmed") {
                    ok
                    order { status }
                }
            }
            """,
            variables={"orderId": str(order.pk)},
        )
        assert result.errors is None
        assert result.data["updateOrderStatus"]["order"]["status"] == "CONFIRMED"


@pytest.mark.django_db
class TestOrderQueries:
    def test_orders_by_vendor(self, execute_query):
        vendor = VendorFactory()
        OrderFactory.create_batch(2, vendor=vendor)
        result = execute_query(
            '{ ordersByVendor(vendorId: "%s") { orderNumber } }' % vendor.pk
        )
        assert result.errors is None
        assert len(result.data["ordersByVendor"]) == 2
