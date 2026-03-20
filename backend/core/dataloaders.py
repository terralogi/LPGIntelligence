"""
GraphQL DataLoaders — batch + cache DB lookups within a single request.

Attach a fresh DataLoaderRegistry to every GraphQL request context
so loaders are request-scoped (no stale cache across requests).

Usage in schema resolvers:
    brand = info.context.loaders.brand.load(brand_id)
"""

from collections import defaultdict

from promise import Promise
from promise.dataloader import DataLoader

from brands.models import Brand
from plants.models import FillingPlant
from distributors.models import Distributor
from vendors.models import Vendor


# ── Generic FK loader ──────────────────────────────────────────────


def _make_model_loader(model_class):
    """
    Factory that returns a DataLoader subclass for any Django model.
    Batches all `.load(pk)` calls in the same tick into one SQL query.
    """

    class ModelLoader(DataLoader):
        def batch_load_fn(self, keys):
            qs = model_class.objects.in_bulk(list(keys))
            return Promise.resolve([qs.get(k) for k in keys])

    return ModelLoader


BrandLoader = _make_model_loader(Brand)
FillingPlantLoader = _make_model_loader(FillingPlant)
DistributorLoader = _make_model_loader(Distributor)
VendorLoader = _make_model_loader(Vendor)


# ── Reverse-FK / related-set loaders ──────────────────────────────


class BrandPricesLoader(DataLoader):
    """Batch-load BrandPrice rows for a list of brand PKs."""

    def batch_load_fn(self, brand_ids):
        from brands.models import BrandPrice

        prices = BrandPrice.objects.filter(brand_id__in=brand_ids)
        grouped = defaultdict(list)
        for p in prices:
            grouped[p.brand_id].append(p)
        return Promise.resolve([grouped.get(bid, []) for bid in brand_ids])


class PlantCapacitiesLoader(DataLoader):
    """Batch-load PlantCapacity rows for a list of plant PKs."""

    def batch_load_fn(self, plant_ids):
        from plants.models import PlantCapacity

        caps = PlantCapacity.objects.filter(plant_id__in=plant_ids)
        grouped = defaultdict(list)
        for c in caps:
            grouped[c.plant_id].append(c)
        return Promise.resolve([grouped.get(pid, []) for pid in plant_ids])


class OrderItemsLoader(DataLoader):
    """Batch-load OrderItem rows for a list of order PKs."""

    def batch_load_fn(self, order_ids):
        from orders.models import OrderItem

        items = OrderItem.objects.filter(order_id__in=order_ids)
        grouped = defaultdict(list)
        for item in items:
            grouped[item.order_id].append(item)
        return Promise.resolve([grouped.get(oid, []) for oid in order_ids])


class InventoryLoader(DataLoader):
    """
    Batch-load CylinderInventory rows for a list of
    (holder_type, holder_pk) tuples.

    holder_type is one of 'plant', 'distributor', 'vendor'.
    """

    def batch_load_fn(self, keys):
        from cylinders.models import CylinderInventory

        # Group keys by holder type for minimal queries
        by_type = defaultdict(list)
        for holder_type, pk in keys:
            by_type[holder_type].append(pk)

        results = {}
        for holder_type, pks in by_type.items():
            filt = {f"{holder_type}_id__in": pks}
            rows = CylinderInventory.objects.filter(**filt)
            grouped = defaultdict(list)
            for row in rows:
                grouped[getattr(row, f"{holder_type}_id")].append(row)
            for pk in pks:
                results[(holder_type, pk)] = grouped.get(pk, [])

        return Promise.resolve([results.get(k, []) for k in keys])


class TransferItemsLoader(DataLoader):
    """Batch-load InventoryTransferItem rows for a list of transfer PKs."""

    def batch_load_fn(self, transfer_ids):
        from cylinders.models import InventoryTransferItem

        items = InventoryTransferItem.objects.filter(transfer_id__in=transfer_ids)
        grouped = defaultdict(list)
        for item in items:
            grouped[item.transfer_id].append(item)
        return Promise.resolve([grouped.get(tid, []) for tid in transfer_ids])


class CylinderInspectionsLoader(DataLoader):
    """Batch-load CylinderSafetyInspection rows for a list of cylinder PKs."""

    def batch_load_fn(self, cylinder_ids):
        from cylinders.models import CylinderSafetyInspection

        inspections = CylinderSafetyInspection.objects.filter(
            cylinder_id__in=cylinder_ids
        ).order_by("-inspected_at")
        grouped = defaultdict(list)
        for insp in inspections:
            grouped[insp.cylinder_id].append(insp)
        return Promise.resolve([grouped.get(cid, []) for cid in cylinder_ids])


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
