"""Tests for Brand models and GraphQL operations."""

import pytest
from core.factories import BrandFactory, BrandPriceFactory, UserFactory


@pytest.mark.django_db
class TestBrandModel:
    def test_create_brand(self):
        brand = BrandFactory(name="Rubis", code="RUB")
        assert brand.pk is not None
        assert str(brand) == "Rubis (RUB)"

    def test_brand_code_unique(self):
        BrandFactory(code="TOT")
        with pytest.raises(Exception):
            BrandFactory(code="TOT")

    def test_brand_price_unique_per_size(self):
        brand = BrandFactory()
        BrandPriceFactory(brand=brand, cylinder_size="13kg")
        with pytest.raises(Exception):
            BrandPriceFactory(brand=brand, cylinder_size="13kg")


@pytest.mark.django_db
class TestBrandMutations:
    def test_create_brand(self, execute_query):
        result = execute_query("""
            mutation {
                createBrand(
                    name: "Test Brand"
                    code: "TST"
                    companyName: "Test Ltd"
                    licenseNumber: "LIC-001"
                    contactPerson: "John"
                    email: "test@test.com"
                    phoneNumber: "+254700000001"
                    headquartersAddress: "Nairobi"
                    city: "Nairobi"
                ) {
                    ok
                    brand { id name code }
                }
            }
        """)
        assert result.errors is None
        assert result.data["createBrand"]["ok"] is True
        assert result.data["createBrand"]["brand"]["code"] == "TST"

    def test_set_brand_price(self, execute_query):
        brand = BrandFactory()
        result = execute_query(
            """
            mutation($brandId: ID!) {
                setBrandPrice(
                    brandId: $brandId
                    cylinderSize: "13kg"
                    refillPriceKes: "1800.00"
                    cylinderDepositKes: "2500.00"
                ) {
                    ok
                    price { refillPriceKes cylinderSize }
                }
            }
            """,
            variables={"brandId": str(brand.pk)},
        )
        assert result.errors is None
        assert result.data["setBrandPrice"]["ok"] is True


@pytest.mark.django_db
class TestBrandQueries:
    def test_all_brands(self, execute_query):
        BrandFactory.create_batch(3)
        result = execute_query("{ allBrands { id name } }")
        assert result.errors is None
        assert len(result.data["allBrands"]) == 3

    def test_brand_by_id(self, execute_query):
        brand = BrandFactory(name="Rubis")
        result = execute_query(
            '{ brand(id: "%s") { name } }' % brand.pk
        )
        assert result.errors is None
        assert result.data["brand"]["name"] == "Rubis"
