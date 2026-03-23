import graphene
from graphene_django import DjangoObjectType
from django.db import transaction
from django.utils import timezone

from .models import Vehicle, DeliveryRoute, RouteStop
from .services import generate_routes_for_date, haversine_km


# ── Types ─────────────────────────────────────────────────────────


class VehicleType(DjangoObjectType):
    class Meta:
        model = Vehicle
        fields = "__all__"


class RouteStopType(DjangoObjectType):
    class Meta:
        model = RouteStop
        fields = "__all__"


class DeliveryRouteType(DjangoObjectType):
    stops = graphene.List(RouteStopType)
    stop_count = graphene.Int()

    class Meta:
        model = DeliveryRoute
        fields = "__all__"

    def resolve_stops(self, info):
        return self.stops.all()

    def resolve_stop_count(self, info):
        # Use annotation if available, otherwise count
        if hasattr(self, "_stop_count"):
            return self._stop_count
        return self.stops.count()


class RouteOptimisationResult(graphene.ObjectType):
    """Result envelope returned by the optimise-routes mutation."""
    routes = graphene.List(DeliveryRouteType)
    total_routes = graphene.Int()
    total_stops = graphene.Int()
    total_distance_km = graphene.Float()


# ── Queries ───────────────────────────────────────────────────────


def _require_auth(info):
    user = info.context.user
    if not user or not user.is_authenticated:
        raise PermissionError("Authentication required.")
    return user


def _require_distributor_access(user, distributor_id):
    """Verify the user owns the distributor or is staff."""
    if user.is_staff:
        return
    if not hasattr(user, "distributor_profile") or str(user.distributor_profile.pk) != str(distributor_id):
        raise PermissionError(
            "You do not have permission to act on this distributor."
        )


class Query(graphene.ObjectType):
    # Vehicles
    vehicle = graphene.Field(VehicleType, id=graphene.ID(required=True))
    vehicles = graphene.List(
        VehicleType,
        distributor_id=graphene.ID(),
        is_active=graphene.Boolean(),
    )

    # Routes
    delivery_route = graphene.Field(
        DeliveryRouteType,
        id=graphene.ID(),
        route_number=graphene.String(),
    )
    delivery_routes = graphene.List(
        DeliveryRouteType,
        distributor_id=graphene.ID(),
        route_date=graphene.Date(),
        status=graphene.String(),
        limit=graphene.Int(default_value=50),
    )

    # Stops
    route_stops = graphene.List(
        RouteStopType,
        route_id=graphene.ID(required=True),
    )

    # Nearby vendors (useful for ad-hoc routing)
    nearby_vendors = graphene.List(
        "vendors.schema.VendorType",
        latitude=graphene.Float(required=True),
        longitude=graphene.Float(required=True),
        radius_km=graphene.Float(default_value=10.0),
        limit=graphene.Int(default_value=20),
    )

    # ── Resolvers ──

    def resolve_vehicle(root, info, id):
        return Vehicle.objects.filter(pk=id).first()

    def resolve_vehicles(root, info, distributor_id=None, is_active=None):
        qs = Vehicle.objects.all()
        if distributor_id:
            qs = qs.filter(distributor_id=distributor_id)
        if is_active is not None:
            qs = qs.filter(is_active=is_active)
        return qs

    def resolve_delivery_route(root, info, id=None, route_number=None):
        qs = DeliveryRoute.objects.prefetch_related("stops")
        if id:
            return qs.filter(pk=id).first()
        if route_number:
            return qs.filter(route_number=route_number).first()
        return None

    def resolve_delivery_routes(root, info, distributor_id=None,
                                route_date=None, status=None, limit=50):
        qs = DeliveryRoute.objects.prefetch_related("stops")
        if distributor_id:
            qs = qs.filter(distributor_id=distributor_id)
        if route_date:
            qs = qs.filter(route_date=route_date)
        if status:
            qs = qs.filter(status=status)
        return qs[:limit]

    def resolve_route_stops(root, info, route_id):
        return RouteStop.objects.filter(route_id=route_id).select_related("vendor", "order")

    def resolve_nearby_vendors(root, info, latitude, longitude, radius_km=10.0, limit=20):
        from vendors.models import Vendor
        from decimal import Decimal

        MAX_RADIUS_KM = 50.0
        radius_km = min(max(radius_km, 0.1), MAX_RADIUS_KM)

        # Coarse bounding-box filter in SQL before Python haversine.
        # 1 degree of latitude ≈ 111 km; longitude varies by cos(lat).
        import math
        lat_delta = Decimal(str(round(radius_km / 111.0, 7)))
        lon_delta = Decimal(str(round(
            radius_km / (111.0 * max(math.cos(math.radians(latitude)), 0.01)), 7
        )))
        centre_lat = Decimal(str(latitude))
        centre_lon = Decimal(str(longitude))

        vendors = Vendor.objects.filter(
            is_active=True,
            latitude__isnull=False,
            longitude__isnull=False,
            latitude__gte=centre_lat - lat_delta,
            latitude__lte=centre_lat + lat_delta,
            longitude__gte=centre_lon - lon_delta,
            longitude__lte=centre_lon + lon_delta,
        )
        results = []
        for v in vendors:
            dist = haversine_km(latitude, longitude, float(v.latitude), float(v.longitude))
            if dist <= radius_km:
                results.append((dist, v))
        results.sort(key=lambda x: x[0])
        return [v for _, v in results[:limit]]


# ── Mutations ─────────────────────────────────────────────────────


class CreateVehicle(graphene.Mutation):
    """Register a vehicle for a distributor."""

    class Arguments:
        distributor_id = graphene.ID(required=True)
        plate_number = graphene.String(required=True)
        cylinder_capacity = graphene.Int(required=True)
        weight_capacity_kg = graphene.Decimal(required=True)
        make = graphene.String()
        model = graphene.String()

    vehicle = graphene.Field(VehicleType)
    ok = graphene.Boolean()

    def mutate(root, info, distributor_id, plate_number,
               cylinder_capacity, weight_capacity_kg, **kwargs):
        user = _require_auth(info)
        _require_distributor_access(user, distributor_id)
        vehicle = Vehicle(
            distributor_id=distributor_id,
            plate_number=plate_number.upper(),
            cylinder_capacity=cylinder_capacity,
            weight_capacity_kg=weight_capacity_kg,
            make=kwargs.get("make") or "",
            model=kwargs.get("model") or "",
        )
        vehicle.full_clean()
        vehicle.save()
        return CreateVehicle(vehicle=vehicle, ok=True)


class OptimiseRoutes(graphene.Mutation):
    """
    Generate optimised delivery routes for a distributor on a given date.

    Clusters confirmed orders by geography, assigns each cluster to a
    route, and orders stops using a nearest-neighbour heuristic.
    """

    class Arguments:
        distributor_id = graphene.ID(required=True)
        route_date = graphene.Date(required=True)
        vehicle_id = graphene.ID()

    result = graphene.Field(RouteOptimisationResult)
    ok = graphene.Boolean()

    @transaction.atomic
    def mutate(root, info, distributor_id, route_date, vehicle_id=None):
        user = _require_auth(info)
        _require_distributor_access(user, distributor_id)

        from distributors.models import Distributor
        distributor = Distributor.objects.get(pk=distributor_id)

        vehicle = None
        if vehicle_id:
            vehicle = Vehicle.objects.get(pk=vehicle_id, distributor=distributor)

        routes = generate_routes_for_date(distributor, route_date, vehicle)

        total_stops = sum(r.stops.count() for r in routes)
        total_km = sum(float(r.total_distance_km or 0) for r in routes)

        return OptimiseRoutes(
            result=RouteOptimisationResult(
                routes=routes,
                total_routes=len(routes),
                total_stops=total_stops,
                total_distance_km=total_km,
            ),
            ok=True,
        )


class UpdateRouteStatus(graphene.Mutation):
    """Update a route's status (e.g. dispatched, completed, cancelled)."""

    class Arguments:
        route_id = graphene.ID(required=True)
        status = graphene.String(required=True)

    route = graphene.Field(DeliveryRouteType)
    ok = graphene.Boolean()

    def mutate(root, info, route_id, status):
        user = _require_auth(info)
        valid = dict(DeliveryRoute.STATUS_CHOICES)
        if status not in valid:
            raise ValueError(
                f"Invalid status: {status}. Must be one of {list(valid)}."
            )
        route = DeliveryRoute.objects.get(pk=route_id)
        _require_distributor_access(user, route.distributor_id)
        route.status = status
        if status == "dispatched":
            route.dispatched_at = timezone.now()
        if status == "completed" and route.dispatched_at:
            route.actual_duration = timezone.now() - route.dispatched_at
        route.save()
        return UpdateRouteStatus(route=route, ok=True)


class UpdateStopStatus(graphene.Mutation):
    """
    Mark a route stop as arrived / completed / skipped.

    On completion, the driver can submit actual cylinders delivered.
    """

    class Arguments:
        stop_id = graphene.ID(required=True)
        status = graphene.String(required=True)
        cylinders_delivered = graphene.JSONString()
        cylinders_collected = graphene.JSONString()
        notes = graphene.String()

    stop = graphene.Field(RouteStopType)
    ok = graphene.Boolean()

    def mutate(root, info, stop_id, status, **kwargs):
        user = _require_auth(info)
        valid = dict(RouteStop.STATUS_CHOICES)
        if status not in valid:
            raise ValueError(
                f"Invalid status: {status}. Must be one of {list(valid)}."
            )
        stop = RouteStop.objects.select_related("route").get(pk=stop_id)
        _require_distributor_access(user, stop.route.distributor_id)
        stop.status = status

        now = timezone.now()
        if status == "arrived":
            stop.actual_arrival = now
        elif status == "completed":
            stop.completed_at = now
            if kwargs.get("cylinders_delivered"):
                stop.cylinders_delivered = kwargs["cylinders_delivered"]
            if kwargs.get("cylinders_collected"):
                stop.cylinders_collected = kwargs["cylinders_collected"]
        if kwargs.get("notes"):
            stop.notes = kwargs["notes"]

        stop.save()
        return UpdateStopStatus(stop=stop, ok=True)


class Mutation(graphene.ObjectType):
    create_vehicle = CreateVehicle.Field()
    optimise_routes = OptimiseRoutes.Field()
    update_route_status = UpdateRouteStatus.Field()
    update_stop_status = UpdateStopStatus.Field()
