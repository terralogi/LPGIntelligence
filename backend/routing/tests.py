"""Tests for Routing models, services, and GraphQL operations."""

import datetime
from decimal import Decimal

import pytest
from django.utils import timezone

from core.factories import (
    BrandFactory, DistributorFactory, VendorFactory, OrderFactory,
    OrderItemFactory, VehicleFactory, DeliveryRouteFactory, RouteStopFactory,
)
from routing.models import Vehicle, DeliveryRoute, RouteStop
from routing.services import (
    haversine_km, cluster_orders_by_geography,
    nearest_neighbour_order, generate_routes_for_date,
)


# ── Nairobi-area coordinates for realistic tests ─────────────────
# Westlands, CBD, Karen, Langata, Embakasi (all within ~20 km)
_COORDS = {
    "westlands": (-1.2674, 36.8118),
    "cbd": (-1.2921, 36.8219),
    "karen": (-1.3184, 36.7116),
    "langata": (-1.3513, 36.7573),
    "embakasi": (-1.3191, 36.8997),
}


# =====================================================================
# Haversine utility tests
# =====================================================================


class TestHaversine:
    def test_same_point_is_zero(self):
        assert haversine_km(-1.2921, 36.8219, -1.2921, 36.8219) == 0.0

    def test_known_distance_nairobi(self):
        """Westlands → CBD ≈ 3 km (within 1 km tolerance)."""
        d = haversine_km(*_COORDS["westlands"], *_COORDS["cbd"])
        assert 1.5 < d < 5.0

    def test_symmetric(self):
        a = haversine_km(*_COORDS["westlands"], *_COORDS["karen"])
        b = haversine_km(*_COORDS["karen"], *_COORDS["westlands"])
        assert abs(a - b) < 1e-9


# =====================================================================
# Vehicle model tests
# =====================================================================


@pytest.mark.django_db
class TestVehicleModel:
    def test_create_vehicle(self):
        v = VehicleFactory(plate_number="KBZ 100A")
        assert v.pk is not None
        assert v.plate_number == "KBZ 100A"
        assert v.is_active is True

    def test_plate_unique(self):
        VehicleFactory(plate_number="KBZ 999Z")
        with pytest.raises(Exception):
            VehicleFactory(plate_number="KBZ 999Z")


# =====================================================================
# DeliveryRoute model tests
# =====================================================================


@pytest.mark.django_db
class TestDeliveryRouteModel:
    def test_create_route(self):
        route = DeliveryRouteFactory()
        assert route.pk is not None
        assert route.route_number.startswith("RTE-")
        assert route.status == "draft"

    def test_route_number_auto_generated(self):
        r1 = DeliveryRouteFactory()
        r2 = DeliveryRouteFactory()
        assert r1.route_number != r2.route_number

    def test_route_with_stops(self):
        route = DeliveryRouteFactory()
        RouteStopFactory(route=route, stop_order=1)
        RouteStopFactory(route=route, stop_order=2)
        assert route.stops.count() == 2
        assert route.stop_count == 2

    def test_stop_order_unique_per_route(self):
        route = DeliveryRouteFactory()
        RouteStopFactory(route=route, stop_order=1)
        from django.db import IntegrityError
        with pytest.raises(IntegrityError):
            RouteStopFactory(route=route, stop_order=1)


# =====================================================================
# RouteStop model tests
# =====================================================================


@pytest.mark.django_db
class TestRouteStopModel:
    def test_create_stop(self):
        stop = RouteStopFactory()
        assert stop.pk is not None
        assert stop.status == "pending"

    def test_stop_with_order(self):
        order = OrderFactory()
        stop = RouteStopFactory(order=order)
        assert stop.order == order

    def test_cylinders_json_fields(self):
        stop = RouteStopFactory(
            cylinders_to_deliver={"1": {"13kg": 5}},
            cylinders_to_collect={"1": {"13kg": 2}},
        )
        assert stop.cylinders_to_deliver["1"]["13kg"] == 5


# =====================================================================
# Clustering service tests
# =====================================================================


@pytest.mark.django_db
class TestClusterOrders:
    def _make_order(self, vendor):
        order = OrderFactory(vendor=vendor)
        brand = BrandFactory()
        OrderItemFactory(order=order, brand=brand, quantity=10)
        return order

    def test_single_cluster_when_capacity_sufficient(self):
        v1 = VendorFactory(latitude=Decimal("-1.2674"), longitude=Decimal("36.8118"))
        v2 = VendorFactory(latitude=Decimal("-1.2921"), longitude=Decimal("36.8219"))
        dist = DistributorFactory()
        o1 = self._make_order(v1)
        o2 = self._make_order(v2)
        o1.distributor = dist
        o1.save()
        o2.distributor = dist
        o2.save()

        clusters = cluster_orders_by_geography([o1, o2], vehicle_capacity=100)
        assert len(clusters) == 1
        assert len(clusters[0]) == 2

    def test_multiple_clusters_when_capacity_exceeded(self):
        v1 = VendorFactory(latitude=Decimal("-1.2674"), longitude=Decimal("36.8118"))
        v2 = VendorFactory(latitude=Decimal("-1.2921"), longitude=Decimal("36.8219"))
        dist = DistributorFactory()
        o1 = self._make_order(v1)
        o2 = self._make_order(v2)
        o1.distributor = dist
        o1.save()
        o2.distributor = dist
        o2.save()

        # Each order has 10 cylinders, capacity=15 → must split
        clusters = cluster_orders_by_geography([o1, o2], vehicle_capacity=15)
        assert len(clusters) == 2

    def test_vendors_without_gps_excluded(self):
        v = VendorFactory(latitude=None, longitude=None)
        o = self._make_order(v)
        clusters = cluster_orders_by_geography([o], vehicle_capacity=100)
        assert len(clusters) == 0

    def test_empty_orders(self):
        clusters = cluster_orders_by_geography([], vehicle_capacity=100)
        assert clusters == []

    def test_oversized_order_gets_own_cluster(self):
        """An order exceeding vehicle capacity should get its own cluster."""
        v = VendorFactory(latitude=Decimal("-1.2674"), longitude=Decimal("36.8118"))
        order = OrderFactory(vendor=v)
        brand = BrandFactory()
        OrderItemFactory(order=order, brand=brand, quantity=300)  # > 200 capacity

        clusters = cluster_orders_by_geography([order], vehicle_capacity=200)
        assert len(clusters) == 1
        assert clusters[0] == [order]


# =====================================================================
# Nearest-neighbour ordering tests
# =====================================================================


class TestNearestNeighbour:
    def test_basic_ordering(self):
        stops = [
            ("A", -1.2674, 36.8118),  # Westlands
            ("C", -1.3184, 36.7116),  # Karen (farther)
            ("B", -1.2921, 36.8219),  # CBD (closer to Westlands)
        ]
        ordered, total_km = nearest_neighbour_order(stops)
        # Starting from A (Westlands), nearest is B (CBD), then C (Karen)
        assert [s[0] for s in ordered] == ["A", "B", "C"]
        assert total_km > 0

    def test_with_depot(self):
        stops = [
            ("A", -1.2674, 36.8118),
            ("B", -1.2921, 36.8219),
        ]
        ordered, total_km = nearest_neighbour_order(
            stops, depot_lat=-1.2674, depot_lon=36.8118,
        )
        # Depot is at A's location → A should be picked first
        assert ordered[0][0] == "A"

    def test_empty_list(self):
        ordered, total_km = nearest_neighbour_order([])
        assert ordered == []
        assert total_km == 0.0

    def test_single_stop(self):
        stops = [("X", -1.2921, 36.8219)]
        ordered, total_km = nearest_neighbour_order(stops)
        assert len(ordered) == 1
        assert total_km == 0.0


# =====================================================================
# Route generation integration tests
# =====================================================================


@pytest.mark.django_db
class TestGenerateRoutes:
    def _setup(self):
        dist = DistributorFactory()
        vehicle = VehicleFactory(distributor=dist, cylinder_capacity=200)
        brand = BrandFactory()

        v1 = VendorFactory(latitude=Decimal("-1.2674"), longitude=Decimal("36.8118"))
        v2 = VendorFactory(latitude=Decimal("-1.2921"), longitude=Decimal("36.8219"))
        v3 = VendorFactory(latitude=Decimal("-1.3184"), longitude=Decimal("36.7116"))

        today = datetime.date.today()
        orders = []
        for v in (v1, v2, v3):
            o = OrderFactory(
                vendor=v, distributor=dist,
                preferred_delivery_date=today,
                status="confirmed",
            )
            OrderItemFactory(order=o, brand=brand, quantity=10)
            orders.append(o)

        return dist, vehicle, orders, today

    def test_generates_routes(self):
        dist, vehicle, orders, today = self._setup()
        routes = generate_routes_for_date(dist, today, vehicle)
        assert len(routes) >= 1
        # All orders should have route stops
        total_stops = sum(r.stops.count() for r in routes)
        assert total_stops == 3

    def test_route_has_correct_metadata(self):
        dist, vehicle, orders, today = self._setup()
        routes = generate_routes_for_date(dist, today, vehicle)
        route = routes[0]
        assert route.status == "optimised"
        assert route.total_distance_km is not None
        assert route.total_distance_km > 0
        assert route.cluster_latitude is not None
        assert route.cluster_longitude is not None
        assert route.distributor == dist
        assert route.vehicle == vehicle

    def test_stops_ordered_sequentially(self):
        dist, vehicle, orders, today = self._setup()
        routes = generate_routes_for_date(dist, today, vehicle)
        for route in routes:
            stop_orders = list(route.stops.values_list("stop_order", flat=True))
            assert stop_orders == sorted(stop_orders)
            assert stop_orders[0] == 1

    def test_stops_have_delivery_payload(self):
        dist, vehicle, orders, today = self._setup()
        routes = generate_routes_for_date(dist, today, vehicle)
        for route in routes:
            for stop in route.stops.all():
                assert stop.cylinders_to_deliver != {}
                assert stop.latitude is not None
                assert stop.longitude is not None

    def test_no_orders_returns_empty(self):
        dist = DistributorFactory()
        routes = generate_routes_for_date(dist, datetime.date.today())
        assert routes == []

    def test_fallback_to_distributor_active_vehicle(self):
        """When no vehicle arg, uses distributor's largest active vehicle."""
        dist = DistributorFactory()
        VehicleFactory(distributor=dist, cylinder_capacity=200, is_active=True)
        brand = BrandFactory()
        today = datetime.date.today()

        v1 = VendorFactory(latitude=Decimal("-1.2674"), longitude=Decimal("36.8118"))
        o = OrderFactory(
            vendor=v1, distributor=dist,
            preferred_delivery_date=today, status="confirmed",
        )
        OrderItemFactory(order=o, brand=brand, quantity=5)

        routes = generate_routes_for_date(dist, today)  # no vehicle arg
        assert len(routes) >= 1
        assert routes[0].vehicle is not None

    def test_no_vehicle_and_no_active_vehicles_raises(self):
        """Should raise ValueError when no vehicle arg and no active vehicles."""
        dist = DistributorFactory()
        brand = BrandFactory()
        today = datetime.date.today()

        v1 = VendorFactory(latitude=Decimal("-1.2674"), longitude=Decimal("36.8118"))
        o = OrderFactory(
            vendor=v1, distributor=dist,
            preferred_delivery_date=today, status="confirmed",
        )
        OrderItemFactory(order=o, brand=brand, quantity=5)

        with pytest.raises(ValueError, match="No vehicle provided"):
            generate_routes_for_date(dist, today)

    def test_already_routed_orders_excluded(self):
        """Orders that already have a route stop should not be re-routed."""
        dist, vehicle, orders, today = self._setup()
        routes1 = generate_routes_for_date(dist, today, vehicle)
        assert len(routes1) >= 1

        # Running again should find nothing new
        routes2 = generate_routes_for_date(dist, today, vehicle)
        assert routes2 == []


# =====================================================================
# GraphQL mutation tests
# =====================================================================


@pytest.mark.django_db
class TestCreateVehicleMutation:
    MUTATION = """
        mutation($distId: ID!, $plate: String!, $cap: Int!, $weight: Decimal!) {
            createVehicle(
                distributorId: $distId
                plateNumber: $plate
                cylinderCapacity: $cap
                weightCapacityKg: $weight
                make: "Toyota"
                model: "Dyna"
            ) {
                ok
                vehicle {
                    plateNumber
                    cylinderCapacity
                    weightCapacityKg
                    make
                    model
                    isActive
                }
            }
        }
    """

    def test_create_vehicle(self, execute_query, user):
        dist = DistributorFactory(user=user)
        result = execute_query(
            self.MUTATION,
            variables={
                "distId": str(dist.pk),
                "plate": "KCA 123B",
                "cap": 150,
                "weight": "2500.00",
            },
        )
        assert result.errors is None
        data = result.data["createVehicle"]
        assert data["ok"] is True
        assert data["vehicle"]["plateNumber"] == "KCA 123B"
        assert data["vehicle"]["cylinderCapacity"] == 150
        assert data["vehicle"]["isActive"] is True

    def test_auth_denied_for_other_distributor(self, execute_query, user):
        # User has no distributor_profile → should be denied
        dist = DistributorFactory()
        result = execute_query(
            self.MUTATION,
            variables={
                "distId": str(dist.pk),
                "plate": "KCA 999Z",
                "cap": 100,
                "weight": "2000.00",
            },
        )
        assert result.errors is not None
        assert "permission" in str(result.errors[0]).lower()

    def test_create_vehicle_with_null_make_model(self, execute_query, user):
        """Explicit null for make/model should not cause full_clean failure."""
        dist = DistributorFactory(user=user)
        result = execute_query(
            """
            mutation($distId: ID!, $plate: String!, $cap: Int!, $weight: Decimal!) {
                createVehicle(
                    distributorId: $distId
                    plateNumber: $plate
                    cylinderCapacity: $cap
                    weightCapacityKg: $weight
                ) {
                    ok
                    vehicle { make model }
                }
            }
            """,
            variables={
                "distId": str(dist.pk),
                "plate": "KCB 001A",
                "cap": 100,
                "weight": "2000.00",
            },
        )
        assert result.errors is None
        data = result.data["createVehicle"]
        assert data["ok"] is True
        assert data["vehicle"]["make"] == ""
        assert data["vehicle"]["model"] == ""


@pytest.mark.django_db
class TestOptimiseRoutesMutation:
    MUTATION = """
        mutation($distId: ID!, $date: Date!, $vehicleId: ID) {
            optimiseRoutes(
                distributorId: $distId
                routeDate: $date
                vehicleId: $vehicleId
            ) {
                ok
                result {
                    totalRoutes
                    totalStops
                    totalDistanceKm
                    routes {
                        routeNumber
                        status
                        totalDistanceKm
                        stops {
                            stopOrder
                            vendor { businessName }
                            cylindersToDeliver
                        }
                    }
                }
            }
        }
    """

    def test_optimise_routes(self, execute_query, user):
        dist = DistributorFactory(user=user)
        vehicle = VehicleFactory(distributor=dist, cylinder_capacity=200)
        brand = BrandFactory()
        today = datetime.date.today()

        for lat, lon in [(-1.2674, 36.8118), (-1.2921, 36.8219)]:
            v = VendorFactory(latitude=Decimal(str(lat)), longitude=Decimal(str(lon)))
            o = OrderFactory(
                vendor=v, distributor=dist,
                preferred_delivery_date=today, status="confirmed",
            )
            OrderItemFactory(order=o, brand=brand, quantity=5)

        result = execute_query(
            self.MUTATION,
            variables={
                "distId": str(dist.pk),
                "date": today.isoformat(),
                "vehicleId": str(vehicle.pk),
            },
        )
        assert result.errors is None
        data = result.data["optimiseRoutes"]
        assert data["ok"] is True
        assert data["result"]["totalRoutes"] >= 1
        assert data["result"]["totalStops"] == 2
        assert data["result"]["totalDistanceKm"] > 0

    def test_no_orders_returns_empty(self, execute_query, user):
        dist = DistributorFactory(user=user)
        today = datetime.date.today()
        result = execute_query(
            self.MUTATION,
            variables={
                "distId": str(dist.pk),
                "date": today.isoformat(),
            },
        )
        assert result.errors is None
        data = result.data["optimiseRoutes"]
        assert data["ok"] is True
        assert data["result"]["totalRoutes"] == 0


@pytest.mark.django_db
class TestUpdateRouteStatusMutation:
    MUTATION = """
        mutation($routeId: ID!, $status: String!) {
            updateRouteStatus(routeId: $routeId, status: $status) {
                ok
                route { status }
            }
        }
    """

    def test_dispatch_route(self, execute_query, user):
        dist = DistributorFactory(user=user)
        route = DeliveryRouteFactory(status="optimised", distributor=dist)
        result = execute_query(
            self.MUTATION,
            variables={"routeId": str(route.pk), "status": "dispatched"},
        )
        assert result.errors is None
        assert result.data["updateRouteStatus"]["ok"] is True
        assert result.data["updateRouteStatus"]["route"]["status"] == "DISPATCHED"
        route.refresh_from_db()
        assert route.dispatched_at is not None

    def test_complete_route(self, execute_query, user):
        dist = DistributorFactory(user=user)
        route = DeliveryRouteFactory(status="optimised", distributor=dist)
        # First dispatch so dispatched_at is set
        execute_query(
            self.MUTATION,
            variables={"routeId": str(route.pk), "status": "dispatched"},
        )
        route.refresh_from_db()
        assert route.dispatched_at is not None
        # Now complete
        result = execute_query(
            self.MUTATION,
            variables={"routeId": str(route.pk), "status": "completed"},
        )
        assert result.errors is None
        route.refresh_from_db()
        assert route.status == "completed"
        assert route.actual_duration is not None

    def test_invalid_status_rejected(self, execute_query, user):
        dist = DistributorFactory(user=user)
        route = DeliveryRouteFactory(distributor=dist)
        result = execute_query(
            self.MUTATION,
            variables={"routeId": str(route.pk), "status": "invalid_status"},
        )
        assert result.errors is not None
        assert "Invalid status" in str(result.errors[0])


@pytest.mark.django_db
class TestUpdateStopStatusMutation:
    MUTATION = """
        mutation($stopId: ID!, $status: String!, $delivered: JSONString,
                 $collected: JSONString, $notes: String) {
            updateStopStatus(
                stopId: $stopId
                status: $status
                cylindersDelivered: $delivered
                cylindersCollected: $collected
                notes: $notes
            ) {
                ok
                stop { status notes }
            }
        }
    """

    def test_arrive_at_stop(self, execute_query, user):
        dist = DistributorFactory(user=user)
        route = DeliveryRouteFactory(distributor=dist)
        stop = RouteStopFactory(route=route)
        result = execute_query(
            self.MUTATION,
            variables={"stopId": str(stop.pk), "status": "arrived"},
        )
        assert result.errors is None
        assert result.data["updateStopStatus"]["ok"] is True
        stop.refresh_from_db()
        assert stop.status == "arrived"
        assert stop.actual_arrival is not None

    def test_complete_stop_with_delivery(self, execute_query, user):
        dist = DistributorFactory(user=user)
        route = DeliveryRouteFactory(distributor=dist)
        stop = RouteStopFactory(status="arrived", route=route)
        delivered = '{"1": {"13kg": 5}}'
        collected = '{"1": {"13kg": 2}}'
        result = execute_query(
            self.MUTATION,
            variables={
                "stopId": str(stop.pk),
                "status": "completed",
                "delivered": delivered,
                "collected": collected,
                "notes": "All delivered OK",
            },
        )
        assert result.errors is None
        stop.refresh_from_db()
        assert stop.status == "completed"
        assert stop.completed_at is not None
        assert stop.cylinders_delivered == {"1": {"13kg": 5}}
        assert stop.notes == "All delivered OK"

    def test_skip_stop(self, execute_query, user):
        dist = DistributorFactory(user=user)
        route = DeliveryRouteFactory(distributor=dist)
        stop = RouteStopFactory(route=route)
        result = execute_query(
            self.MUTATION,
            variables={"stopId": str(stop.pk), "status": "skipped"},
        )
        assert result.errors is None
        stop.refresh_from_db()
        assert stop.status == "skipped"

    def test_invalid_status_rejected(self, execute_query, user):
        dist = DistributorFactory(user=user)
        route = DeliveryRouteFactory(distributor=dist)
        stop = RouteStopFactory(route=route)
        result = execute_query(
            self.MUTATION,
            variables={"stopId": str(stop.pk), "status": "bogus"},
        )
        assert result.errors is not None
        assert "Invalid status" in str(result.errors[0])


# =====================================================================
# GraphQL query tests
# =====================================================================


@pytest.mark.django_db
class TestRoutingQueries:
    def test_query_vehicle(self, execute_query):
        v = VehicleFactory(plate_number="KBZ 555X")
        result = execute_query(
            """
            query($id: ID!) {
                vehicle(id: $id) { plateNumber cylinderCapacity }
            }
            """,
            variables={"id": str(v.pk)},
        )
        assert result.errors is None
        assert result.data["vehicle"]["plateNumber"] == "KBZ 555X"

    def test_query_vehicles_by_distributor(self, execute_query):
        dist = DistributorFactory()
        VehicleFactory(distributor=dist)
        VehicleFactory(distributor=dist)
        VehicleFactory()  # different distributor

        result = execute_query(
            """
            query($distId: ID!) {
                vehicles(distributorId: $distId) { plateNumber }
            }
            """,
            variables={"distId": str(dist.pk)},
        )
        assert result.errors is None
        assert len(result.data["vehicles"]) == 2

    def test_query_delivery_route_by_number(self, execute_query):
        route = DeliveryRouteFactory()
        RouteStopFactory(route=route, stop_order=1)
        RouteStopFactory(route=route, stop_order=2)

        result = execute_query(
            """
            query($rn: String!) {
                deliveryRoute(routeNumber: $rn) {
                    routeNumber
                    status
                    stops { stopOrder }
                }
            }
            """,
            variables={"rn": route.route_number},
        )
        assert result.errors is None
        data = result.data["deliveryRoute"]
        assert data["routeNumber"] == route.route_number
        assert len(data["stops"]) == 2

    def test_query_routes_by_date(self, execute_query):
        today = datetime.date.today()
        DeliveryRouteFactory(route_date=today)
        DeliveryRouteFactory(route_date=today - datetime.timedelta(days=1))

        result = execute_query(
            """
            query($date: Date!) {
                deliveryRoutes(routeDate: $date) { routeNumber }
            }
            """,
            variables={"date": today.isoformat()},
        )
        assert result.errors is None
        assert len(result.data["deliveryRoutes"]) == 1

    def test_query_route_stops(self, execute_query):
        route = DeliveryRouteFactory()
        RouteStopFactory(route=route, stop_order=1)
        RouteStopFactory(route=route, stop_order=2)

        result = execute_query(
            """
            query($routeId: ID!) {
                routeStops(routeId: $routeId) {
                    stopOrder
                    status
                }
            }
            """,
            variables={"routeId": str(route.pk)},
        )
        assert result.errors is None
        assert len(result.data["routeStops"]) == 2

    def test_nearby_vendors(self, execute_query):
        VendorFactory(
            latitude=Decimal("-1.2674"), longitude=Decimal("36.8118"),
        )
        VendorFactory(
            latitude=Decimal("-1.2921"), longitude=Decimal("36.8219"),
        )
        # Far-away vendor (Mombasa)
        VendorFactory(
            latitude=Decimal("-4.0435"), longitude=Decimal("39.6682"),
        )

        result = execute_query(
            """
            query {
                nearbyVendors(latitude: -1.28, longitude: 36.82, radiusKm: 10.0) {
                    businessName
                }
            }
            """,
        )
        assert result.errors is None
        # Only Nairobi vendors within 10km
        assert len(result.data["nearbyVendors"]) == 2

    def test_nearby_vendors_radius_clamped(self, execute_query):
        """Radius exceeding 50 km should be clamped to 50 km."""
        VendorFactory(
            latitude=Decimal("-1.2674"), longitude=Decimal("36.8118"),
        )
        # Vendor ~480 km away (Mombasa) — beyond the 50 km max
        VendorFactory(
            latitude=Decimal("-4.0435"), longitude=Decimal("39.6682"),
        )

        result = execute_query(
            """
            query {
                nearbyVendors(latitude: -1.28, longitude: 36.82, radiusKm: 9999.0) {
                    businessName
                }
            }
            """,
        )
        assert result.errors is None
        # Mombasa vendor is ~480 km away, clamped radius is 50 km → excluded
        assert len(result.data["nearbyVendors"]) == 1
