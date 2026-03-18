"""Tests for FillingPlant models and GraphQL operations."""

import pytest
from core.factories import FillingPlantFactory, PlantCapacityFactory


@pytest.mark.django_db
class TestPlantModel:
    def test_create_plant(self):
        plant = FillingPlantFactory(name="Mombasa Plant")
        assert plant.pk is not None
        assert "Mombasa Plant" in str(plant)

    def test_total_daily_capacity(self):
        plant = FillingPlantFactory()
        PlantCapacityFactory(plant=plant, cylinder_size="6kg", daily_capacity=200)
        PlantCapacityFactory(plant=plant, cylinder_size="13kg", daily_capacity=500)
        assert plant.total_daily_capacity == 700


@pytest.mark.django_db
class TestPlantMutations:
    def test_create_filling_plant(self, execute_query):
        result = execute_query("""
            mutation {
                createFillingPlant(
                    name: "Test Plant"
                    code: "TST001"
                    licenseNumber: "PLIC-999"
                    address: "Test Address"
                    city: "Nairobi"
                    county: "Nairobi"
                    managerName: "Manager"
                    email: "plant@test.com"
                    phoneNumber: "+254700000002"
                ) {
                    ok
                    plant { name code }
                }
            }
        """)
        assert result.errors is None
        assert result.data["createFillingPlant"]["ok"] is True

    def test_set_plant_capacity(self, execute_query):
        plant = FillingPlantFactory()
        result = execute_query(
            """
            mutation($plantId: ID!) {
                setPlantCapacity(
                    plantId: $plantId
                    cylinderSize: "13kg"
                    dailyCapacity: 500
                ) {
                    ok
                    capacity { cylinderSize dailyCapacity }
                }
            }
            """,
            variables={"plantId": str(plant.pk)},
        )
        assert result.errors is None
        assert result.data["setPlantCapacity"]["ok"] is True


@pytest.mark.django_db
class TestPlantQueries:
    def test_all_filling_plants(self, execute_query):
        FillingPlantFactory.create_batch(2)
        result = execute_query("{ allFillingPlants { id name } }")
        assert result.errors is None
        assert len(result.data["allFillingPlants"]) == 2
