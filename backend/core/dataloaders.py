"""
GraphQL DataLoaders — cached DB lookups within a single request.

Attach a fresh DataLoaderRegistry to every GraphQL request context
so loaders are request-scoped (no stale cache across requests).

Usage in schema resolvers:
    brand = info.context.loaders.brand.load(brand_id)

NOTE: These are synchronous, request-scoped caches.  The promise-based
DataLoader was replaced because Promise.__await__ caused graphql-core
to switch to its async execution path, which graphene-django cannot
handle (AttributeError: 'coroutine' object has no attribute 'errors').
"""

from collections import defaultdict

from brands.models import Brand
from plants.models import FillingPlant
from distributors.models import Distributor
from vendors.models import Vendor


# ── Synchronous loader base ───────────────────────────────────────


class SyncLoader:
    """
    Simple synchronous loader with per-request caching.
    Subclasses implement ``fetch(key)`` to return a single result.
    """

    def __init__(self):
        self._cache = {}

    def load(self, key):
        if key not in self._cache:
            self._cache[key] = self.fetch(key)
        return self._cache[key]

    def fetch(self, key):
        raise NotImplementedError


class SyncModelLoader(SyncLoader):
    """Load a single model instance by PK with caching."""

    model = None

    def fetch(self, key):
        try:
            return self.model.objects.get(pk=key)
        except self.model.DoesNotExist:
            return None


class SyncRelatedLoader(SyncLoader):
    """Load a list of related objects by parent FK with caching."""

    def fetch(self, key):
        raise NotImplementedError


# ── Generic FK loaders ────────────────────────────────────────────


def _make_model_loader(model_class):
    return type(
        f"{model_class.__name__}Loader",
        (SyncModelLoader,),
        {"model": model_class},
    )


BrandLoader = _make_model_loader(Brand)
FillingPlantLoader = _make_model_loader(FillingPlant)
DistributorLoader = _make_model_loader(Distributor)
VendorLoader = _make_model_loader(Vendor)


# ── Reverse-FK / related-set loaders ─────────────────────────────


class BrandPricesLoader(SyncRelatedLoader):
    """Load BrandPrice rows for a brand PK."""

    def fetch(self, brand_id):
        from brands.models import BrandPrice

        return list(BrandPrice.objects.filter(brand_id=brand_id))


class PlantCapacitiesLoader(SyncRelatedLoader):
    """Load PlantCapacity rows for a plant PK."""

    def fetch(self, plant_id):
        from plants.models import PlantCapacity

        return list(PlantCapacity.objects.filter(plant_id=plant_id))


class OrderItemsLoader(SyncRelatedLoader):
    """Load OrderItem rows for an order PK."""

    def fetch(self, order_id):
        from orders.models import OrderItem

        return list(OrderItem.objects.filter(order_id=order_id))


class InventoryLoader(SyncRelatedLoader):
    """
    Load CylinderInventory rows for a (holder_type, holder_pk) tuple.
    holder_type is one of 'plant', 'distributor', 'vendor'.
    """

    def fetch(self, key):
        from cylinders.models import CylinderInventory

        holder_type, pk = key
        filt = {f"{holder_type}_id": pk}
        return list(CylinderInventory.objects.filter(**filt))


class TransferItemsLoader(SyncRelatedLoader):
    """Load InventoryTransferItem rows for a transfer PK."""

    def fetch(self, transfer_id):
        from cylinders.models import InventoryTransferItem

        return list(InventoryTransferItem.objects.filter(transfer_id=transfer_id))


class CylinderInspectionsLoader(SyncRelatedLoader):
    """Load CylinderSafetyInspection rows for a cylinder PK."""

    def fetch(self, cylinder_id):
        from cylinders.models import CylinderSafetyInspection

        return list(
            CylinderSafetyInspection.objects.filter(cylinder_id=cylinder_id).order_by(
                "-inspected_at"
            )
        )


# ── Registry (one per request) ────────────────────────────────────


class DataLoaderRegistry:
    """
    Instantiates one loader per type. Create a new registry per request
    to prevent cross-request caching.
    """

    def __init__(self):
        self.brand = BrandLoader()
        self.filling_plant = FillingPlantLoader()
        self.distributor = DistributorLoader()
        self.vendor = VendorLoader()
        self.brand_prices = BrandPricesLoader()
        self.plant_capacities = PlantCapacitiesLoader()
        self.order_items = OrderItemsLoader()
        self.inventory = InventoryLoader()
        self.transfer_items = TransferItemsLoader()
        self.cylinder_inspections = CylinderInspectionsLoader()
