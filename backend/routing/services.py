"""
Route optimisation service — MVP implementation.

Phase 1 uses a simple nearest-neighbour heuristic with haversine
distance.  Phase 2 will integrate Google Maps Distance Matrix API
for real driving distances and traffic awareness.
"""

import math
import datetime
from decimal import Decimal
from collections import defaultdict

from django.db import transaction
from django.utils import timezone


# ── Haversine distance (great-circle, good enough for Phase 1) ───

_EARTH_RADIUS_KM = 6371.0


def haversine_km(lat1, lon1, lat2, lon2):
    """
    Return the great-circle distance (km) between two GPS points.

    All arguments must be numeric (float / Decimal).
    """
    lat1, lon1, lat2, lon2 = (
        math.radians(float(v)) for v in (lat1, lon1, lat2, lon2)
    )
    dlat = lat2 - lat1
    dlon = lon2 - lon1
    a = math.sin(dlat / 2) ** 2 + math.cos(lat1) * math.cos(lat2) * math.sin(dlon / 2) ** 2
    return _EARTH_RADIUS_KM * 2 * math.asin(math.sqrt(a))


# ── Geographic clustering (simple k-means-like by capacity) ──────


def cluster_orders_by_geography(orders, vehicle_capacity):
    """
    Group orders into clusters that each fit within *vehicle_capacity*
    cylinders, preferring geographically close vendors.

    Returns a list of clusters, where each cluster is a list of
    Order instances.

    Algorithm:
        1.  Discard orders whose vendor has no GPS coordinates.
        2.  Sort orders by latitude (rough north→south sweep).
        3.  Greedily assign each order to the nearest open cluster
            that still has capacity; if none, start a new cluster.

    Note:
        If a single order exceeds *vehicle_capacity*, it is placed in
        its own over-capacity cluster and a warning is logged.  The
        caller is responsible for handling these outlier clusters
        (e.g. splitting the order or assigning a larger vehicle).
    """
    # Filter orders with valid vendor GPS
    geolocated = [
        o for o in orders
        if o.vendor.latitude is not None and o.vendor.longitude is not None
    ]
    if not geolocated:
        return []

    # Sort by latitude for a rough spatial sweep
    geolocated.sort(key=lambda o: float(o.vendor.latitude))

    clusters: list[list] = []          # list of (order_list, total_cyl, centroid_lat, centroid_lon)
    cluster_meta: list[dict] = []

    import logging
    logger = logging.getLogger(__name__)

    for order in geolocated:
        total_qty = sum(item.quantity for item in order.items.all())
        v_lat = float(order.vendor.latitude)
        v_lon = float(order.vendor.longitude)

        if total_qty > vehicle_capacity:
            logger.warning(
                "Order %s requires %d cylinders but vehicle capacity is %d. "
                "Placing in its own over-capacity cluster.",
                order.pk, total_qty, vehicle_capacity,
            )
            clusters.append([order])
            cluster_meta.append({
                "lat": v_lat,
                "lon": v_lon,
                "count": total_qty,
            })
            continue

        best_cluster_idx = None
        best_dist = float("inf")

        for idx, meta in enumerate(cluster_meta):
            if meta["count"] + total_qty > vehicle_capacity:
                continue
            dist = haversine_km(meta["lat"], meta["lon"], v_lat, v_lon)
            if dist < best_dist:
                best_dist = dist
                best_cluster_idx = idx

        if best_cluster_idx is not None:
            clusters[best_cluster_idx].append(order)
            m = cluster_meta[best_cluster_idx]
            # Running centroid update
            n = len(clusters[best_cluster_idx])
            m["lat"] = m["lat"] + (v_lat - m["lat"]) / n
            m["lon"] = m["lon"] + (v_lon - m["lon"]) / n
            m["count"] += total_qty
        else:
            clusters.append([order])
            cluster_meta.append({
                "lat": v_lat,
                "lon": v_lon,
                "count": total_qty,
            })

    return clusters


# ── Nearest-neighbour route ordering ─────────────────────────────


def nearest_neighbour_order(stops_with_coords, depot_lat=None, depot_lon=None):
    """
    Order a list of (object, lat, lon) tuples using the nearest-
    neighbour heuristic starting from *depot* (or the first item).

    Returns (ordered_list, total_distance_km).
    """
    if not stops_with_coords:
        return [], 0.0

    remaining = list(stops_with_coords)
    ordered = []
    total_km = 0.0

    # Start from depot if provided, else first item
    if depot_lat is not None and depot_lon is not None:
        current_lat, current_lon = float(depot_lat), float(depot_lon)
    else:
        first = remaining.pop(0)
        ordered.append(first)
        current_lat, current_lon = float(first[1]), float(first[2])

    while remaining:
        best_idx = 0
        best_dist = float("inf")
        for idx, (_, lat, lon) in enumerate(remaining):
            d = haversine_km(current_lat, current_lon, float(lat), float(lon))
            if d < best_dist:
                best_dist = d
                best_idx = idx
        winner = remaining.pop(best_idx)
        ordered.append(winner)
        total_km += best_dist
        current_lat, current_lon = float(winner[1]), float(winner[2])

    return ordered, total_km


# ── High-level route generation ──────────────────────────────────


@transaction.atomic
def generate_routes_for_date(distributor, route_date, vehicle=None):
    """
    Generate optimised DeliveryRoute(s) for all confirmed orders
    assigned to *distributor* on *route_date*.

    Steps
    -----
    1.  Fetch confirmed, unrouted orders for the distributor on that date.
    2.  Determine vehicle capacity (from the vehicle arg, or the
        distributor's first active vehicle as a fallback).
    3.  Cluster orders geographically so each cluster fits one truck.
    4.  For each cluster, create a DeliveryRoute + RouteStops in
        nearest-neighbour order.

    Returns a list of newly created DeliveryRoute instances.
    """
    from orders.models import Order
    from routing.models import DeliveryRoute, RouteStop

    orders = (
        Order.objects
        .filter(
            distributor=distributor,
            preferred_delivery_date=route_date,
            status__in=("confirmed", "assigned"),
        )
        .exclude(route_stops__isnull=False)  # not already on a route
        .select_related("vendor")
        .prefetch_related("items")
    )

    order_list = list(orders)
    if not order_list:
        return []

    capacity = vehicle.cylinder_capacity if vehicle else None
    if capacity is None:
        default_vehicle = (
            distributor.vehicles.filter(is_active=True)
            .order_by("-cylinder_capacity")
            .first()
        )
        if default_vehicle is None:
            raise ValueError(
                "No vehicle provided and the distributor has no active vehicles. "
                "Please register a vehicle first."
            )
        capacity = default_vehicle.cylinder_capacity
        vehicle = default_vehicle
    clusters = cluster_orders_by_geography(order_list, capacity)
    if not clusters:
        return []

    routes_created = []

    for cluster in clusters:
        route = DeliveryRoute(
            distributor=distributor,
            vehicle=vehicle,
            route_date=route_date,
            status="optimised",
        )
        route.save()

        # Build (order, lat, lon) tuples for nearest-neighbour ordering
        stop_tuples = [
            (o, float(o.vendor.latitude), float(o.vendor.longitude))
            for o in cluster
        ]

        ordered_stops, total_km = nearest_neighbour_order(stop_tuples)

        # Compute cluster centroid
        if ordered_stops:
            avg_lat = sum(s[1] for s in ordered_stops) / len(ordered_stops)
            avg_lon = sum(s[2] for s in ordered_stops) / len(ordered_stops)
            route.cluster_latitude = Decimal(str(round(avg_lat, 7)))
            route.cluster_longitude = Decimal(str(round(avg_lon, 7)))
        route.total_distance_km = Decimal(str(round(total_km, 2)))
        route.save(update_fields=[
            "cluster_latitude", "cluster_longitude",
            "total_distance_km", "updated_at",
        ])

        prev_km = Decimal("0")
        for position, (order, lat, lon) in enumerate(ordered_stops, start=1):
            if position > 1:
                prev_order = ordered_stops[position - 2]
                seg_km = haversine_km(prev_order[1], prev_order[2], lat, lon)
            else:
                seg_km = 0.0

            # Build cylinders_to_deliver from order items
            deliver_payload: dict = defaultdict(dict)
            for item in order.items.all():
                deliver_payload[str(item.brand_id)][item.cylinder_size] = item.quantity

            RouteStop.objects.create(
                route=route,
                vendor=order.vendor,
                order=order,
                stop_order=position,
                latitude=order.vendor.latitude,
                longitude=order.vendor.longitude,
                distance_from_prev_km=Decimal(str(round(seg_km, 2))),
                cylinders_to_deliver=dict(deliver_payload),
            )

        routes_created.append(route)

    return routes_created
