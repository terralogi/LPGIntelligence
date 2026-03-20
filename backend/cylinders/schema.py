import datetime

import graphene
from graphene_django import DjangoObjectType
from django.db import transaction
from django.db.models import F, Q
from django.utils import timezone

from .models import (
    Cylinder, CylinderMovement, CylinderInventory,
    InventoryTransfer, InventoryTransferItem,
)


class CylinderType(DjangoObjectType):
    class Meta:
        model = Cylinder
        fields = "__all__"

    def resolve_brand(self, info):
        return info.context.loaders.brand.load(self.brand_id)


class CylinderMovementType(DjangoObjectType):
    class Meta:
        model = CylinderMovement
        fields = "__all__"


class CylinderInventoryType(DjangoObjectType):
    class Meta:
        model = CylinderInventory
        fields = "__all__"


# ── Inventory Transfer types (MVP primary flow) ──────────────────


class InventoryTransferItemType(DjangoObjectType):
    class Meta:
        model = InventoryTransferItem
        fields = "__all__"


class InventoryTransferType(DjangoObjectType):
    items = graphene.List(InventoryTransferItemType)

    class Meta:
        model = InventoryTransfer
        fields = "__all__"

    def resolve_items(self, info):
        # Use prefetch_related on the queryset (see resolve_inventory_transfers)
        # rather than DataLoader, because Graphene executes resolvers
        # synchronously and Promise-based DataLoaders do not dispatch
        # in that context.  Prefetching achieves the same single-query
        # batching without the Promise issue.
        return self.items.all()


class Query(graphene.ObjectType):
    # -- Per-cylinder queries (kept for backward compatibility / Phase 2 QR) --
    cylinder = graphene.Field(CylinderType, id=graphene.ID())
    cylinder_by_serial = graphene.Field(
        CylinderType, serial_number=graphene.String(required=True)
    )
    all_cylinders = graphene.List(CylinderType, status=graphene.String())
    cylinder_movements = graphene.List(
        CylinderMovementType, cylinder_id=graphene.ID(required=True)
    )

    # -- Inventory transfer queries (MVP primary flow) --
    inventory_transfer = graphene.Field(
        InventoryTransferType, id=graphene.ID(), transfer_number=graphene.String(),
    )
    inventory_transfers = graphene.List(
        InventoryTransferType,
        holder_type=graphene.String(),
        holder_id=graphene.ID(),
        transfer_type=graphene.String(),
        order_id=graphene.ID(),
        date_from=graphene.Date(),
        date_to=graphene.Date(),
        limit=graphene.Int(default_value=50),
    )

    def resolve_cylinder(root, info, id=None):
        return Cylinder.objects.filter(pk=id).first() if id else None

    def resolve_cylinder_by_serial(root, info, serial_number):
        return Cylinder.objects.filter(serial_number=serial_number).first()

    def resolve_all_cylinders(root, info, status=None):
        qs = Cylinder.objects.all()
        if status:
            qs = qs.filter(status=status)
        return qs

    def resolve_cylinder_movements(root, info, cylinder_id):
        return CylinderMovement.objects.filter(cylinder_id=cylinder_id)

    def resolve_inventory_transfer(root, info, id=None, transfer_number=None):
        qs = InventoryTransfer.objects.prefetch_related("items")
        if id:
            return qs.filter(pk=id).first()
        if transfer_number:
            return qs.filter(transfer_number=transfer_number).first()
        return None

    def resolve_inventory_transfers(
        root, info, holder_type=None, holder_id=None,
        transfer_type=None, order_id=None,
        date_from=None, date_to=None, limit=50,
    ):
        qs = InventoryTransfer.objects.prefetch_related("items")
        if transfer_type:
            qs = qs.filter(transfer_type=transfer_type)
        if order_id:
            qs = qs.filter(order_id=order_id)
        if date_from:
            qs = qs.filter(created_at__gte=timezone.make_aware(
                datetime.datetime.combine(date_from, datetime.time.min)
            ))
        if date_to:
            qs = qs.filter(created_at__lte=timezone.make_aware(
                datetime.datetime.combine(date_to, datetime.time.max)
            ))
        if holder_type and holder_id:
            _VALID_HOLDER_TYPES = {"plant", "distributor", "vendor"}
            if holder_type not in _VALID_HOLDER_TYPES:
                raise ValueError(
                    f"Invalid holder_type: {holder_type}. "
                    f"Must be one of {sorted(_VALID_HOLDER_TYPES)}."
                )
            from_filt = {f"from_{holder_type}_id": holder_id}
            to_filt = {f"to_{holder_type}_id": holder_id}
            qs = qs.filter(Q(**from_filt) | Q(**to_filt))
        return qs[:limit]


# ---------- Mutations ----------


def _require_auth(info):
    user = info.context.user
    if not user or not user.is_authenticated:
        raise PermissionError("Authentication required.")
    return user


# Map of movement_type → (from_field, to_field, new_cylinder_status, from_inv_status, to_inv_status)
# from_inv_status: inventory bucket to decrement at source
# to_inv_status:   inventory bucket to increment at destination
_MOVEMENT_RULES = {
    "plant_to_distributor": ("from_plant", "to_distributor", "in_transit", "full", "full"),
    "distributor_to_vendor": ("from_distributor", "to_vendor", "in_transit", "full", "full"),
    "vendor_to_consumer": ("from_vendor", None, "full", "full", None),
    "consumer_return": (None, "to_vendor", "empty", None, "empty"),
    "vendor_to_distributor": ("from_vendor", "to_distributor", "in_transit", "empty", "empty"),
    "distributor_to_plant": ("from_distributor", "to_plant", "refilling", "empty", "empty"),
}

# Map of field name → (holder_field on Cylinder, holder_type for inventory)
_HOLDER_MAP = {
    "from_plant": ("current_plant", "plant"),
    "to_plant": ("current_plant", "plant"),
    "from_distributor": ("current_distributor", "distributor"),
    "to_distributor": ("current_distributor", "distributor"),
    "from_vendor": ("current_vendor", "vendor"),
    "to_vendor": ("current_vendor", "vendor"),
}


class InsufficientStockError(Exception):
    """Raised when a transfer would reduce inventory below zero."""
    pass


def _adjust_inventory(holder_type, holder_id, brand_id, cylinder_size, status, delta,
                      strict=False):
    """
    Increment or decrement a CylinderInventory row.

    Args:
        strict: If True, raise InsufficientStockError when a decrement would
                result in a negative count. Used by inventory transfers.
                If False (legacy), silently clamp to 0.
    """
    if holder_id is None:
        return
    filt = {
        f"{holder_type}_id": holder_id,
        "brand_id": brand_id,
        "cylinder_size": cylinder_size,
        "cylinder_status": status,
    }
    inv, created = CylinderInventory.objects.get_or_create(
        **filt, defaults={"count": max(0, delta)}
    )
    if created:
        if strict and delta < 0:
            inv.delete()
            holder_label = f"{holder_type}#{holder_id}"
            raise InsufficientStockError(
                f"Insufficient stock at {holder_label}: "
                f"{cylinder_size} {status} has 0, "
                f"but {abs(delta)} requested."
            )
        return

    # Lock the row to prevent concurrent read-modify-write races.
    inv = CylinderInventory.objects.select_for_update().get(pk=inv.pk)
    new_count = inv.count + delta
    if strict and new_count < 0:
        holder_label = f"{holder_type}#{holder_id}"
        raise InsufficientStockError(
            f"Insufficient stock at {holder_label}: "
            f"{cylinder_size} {status} has {inv.count}, "
            f"but {abs(delta)} requested."
        )
    inv.count = max(0, new_count)
    inv.save(update_fields=["count", "updated_at"])


class RegisterCylinder(graphene.Mutation):
    """Register a new physical cylinder into the system."""

    class Arguments:
        serial_number = graphene.String(required=True)
        brand_id = graphene.ID(required=True)
        size = graphene.String(required=True)
        current_plant_id = graphene.ID()
        manufacture_date = graphene.Date()

    cylinder = graphene.Field(CylinderType)
    ok = graphene.Boolean()

    def mutate(root, info, serial_number, brand_id, size, **kwargs):
        _require_auth(info)
        cyl = Cylinder(
            serial_number=serial_number,
            brand_id=brand_id,
            size=size,
            status="empty",
            current_plant_id=kwargs.get("current_plant_id"),
            manufacture_date=kwargs.get("manufacture_date"),
        )
        cyl.full_clean()
        cyl.save()

        # Seed inventory if placed at a plant
        if cyl.current_plant_id:
            _adjust_inventory("plant", cyl.current_plant_id, cyl.brand_id, cyl.size, "empty", 1)

        return RegisterCylinder(cylinder=cyl, ok=True)


class RecordCylinderMovement(graphene.Mutation):
    """
    Record a cylinder changing hands.

    Atomically creates CylinderMovement audit row, updates the
    Cylinder's holder FKs + status, and adjusts CylinderInventory
    counts for both the old and new holders.
    """

    class Arguments:
        cylinder_id = graphene.ID(required=True)
        movement_type = graphene.String(required=True)
        from_id = graphene.ID()
        to_id = graphene.ID()
        notes = graphene.String()

    movement = graphene.Field(CylinderMovementType)
    cylinder = graphene.Field(CylinderType)
    ok = graphene.Boolean()

    @transaction.atomic
    def mutate(root, info, cylinder_id, movement_type, from_id=None, to_id=None, notes=""):
        user = _require_auth(info)

        rule = _MOVEMENT_RULES.get(movement_type)
        if not rule:
            raise ValueError(f"Invalid movement_type: {movement_type}")

        from_field, to_field, new_status, from_inv_status, to_inv_status = rule
        cylinder = Cylinder.objects.select_for_update().get(pk=cylinder_id)

        # Build movement kwargs
        move_kwargs = {
            "cylinder": cylinder,
            "movement_type": movement_type,
            "scanned_by": user,
            "notes": notes,
        }
        if from_field and from_id:
            move_kwargs[from_field + "_id"] = from_id
        if to_field and to_id:
            move_kwargs[to_field + "_id"] = to_id

        movement = CylinderMovement.objects.create(**move_kwargs)

        # -- Inventory adjustments --
        # Use explicit inventory statuses from movement rules rather than
        # inferring from cylinder lifecycle status (which may be in_transit/refilling).

        # Decrement old holder
        if from_field and from_id and from_inv_status:
            _, old_holder_type = _HOLDER_MAP[from_field]
            _adjust_inventory(old_holder_type, int(from_id), cylinder.brand_id, cylinder.size, from_inv_status, -1)

        # Update cylinder holder FKs
        cylinder.current_plant = None
        cylinder.current_distributor = None
        cylinder.current_vendor = None

        if to_field and to_id and to_inv_status:
            cyl_field, new_holder_type = _HOLDER_MAP[to_field]
            setattr(cylinder, cyl_field + "_id", to_id)
            _adjust_inventory(new_holder_type, int(to_id), cylinder.brand_id, cylinder.size, to_inv_status, 1)

        cylinder.status = new_status
        cylinder.save()

        return RecordCylinderMovement(movement=movement, cylinder=cylinder, ok=True)


# ── Inventory Transfer mutations (MVP primary flow) ──────────────

# Map of transfer_type → (from_field, to_field)
_TRANSFER_RULES = {
    "plant_to_distributor": ("from_plant", "to_distributor"),
    "distributor_to_vendor": ("from_distributor", "to_vendor"),
    "vendor_sale": ("from_vendor", None),
    "consumer_return": (None, "to_vendor"),
    "vendor_to_distributor": ("from_vendor", "to_distributor"),
    "distributor_to_plant": ("from_distributor", "to_plant"),
}

# Map of field name → holder_type for CylinderInventory
_TRANSFER_HOLDER_MAP = {
    "from_plant": "plant",
    "to_plant": "plant",
    "from_distributor": "distributor",
    "to_distributor": "distributor",
    "from_vendor": "vendor",
    "to_vendor": "vendor",
}


class TransferItemInput(graphene.InputObjectType):
    brand_id = graphene.ID(required=True)
    cylinder_size = graphene.String(required=True)
    cylinder_status = graphene.String(required=True)
    quantity = graphene.Int(required=True)


class RecordInventoryTransfer(graphene.Mutation):
    """
    Record a batch inventory transfer between holders.

    Atomically creates an InventoryTransfer with its line items and
    adjusts CylinderInventory counts for source and destination.
    """

    class Arguments:
        transfer_type = graphene.String(required=True)
        from_id = graphene.ID()
        to_id = graphene.ID()
        order_id = graphene.ID()
        items = graphene.List(TransferItemInput, required=True)
        notes = graphene.String()

    transfer = graphene.Field(InventoryTransferType)
    ok = graphene.Boolean()

    @transaction.atomic
    def mutate(root, info, transfer_type, items, from_id=None, to_id=None,
               order_id=None, notes=""):
        user = _require_auth(info)

        rule = _TRANSFER_RULES.get(transfer_type)
        if not rule:
            raise ValueError(f"Invalid transfer_type: {transfer_type}")

        if not items:
            raise ValueError("At least one item is required.")

        from_field, to_field = rule

        # Validate that required endpoints are provided
        if from_field and not from_id:
            raise ValueError(
                f"Transfer type '{transfer_type}' requires from_id "
                f"(source {from_field.replace('from_', '')})."
            )
        if to_field and not to_id:
            raise ValueError(
                f"Transfer type '{transfer_type}' requires to_id "
                f"(destination {to_field.replace('to_', '')})."
            )
        if not from_field and from_id:
            raise ValueError(
                f"Transfer type '{transfer_type}' does not accept from_id."
            )
        if not to_field and to_id:
            raise ValueError(
                f"Transfer type '{transfer_type}' does not accept to_id."
            )

        # Build transfer header
        transfer_kwargs = {
            "transfer_type": transfer_type,
            "confirmed_by": user,
            "notes": notes,
        }
        if from_field and from_id:
            transfer_kwargs[from_field + "_id"] = from_id
        if to_field and to_id:
            transfer_kwargs[to_field + "_id"] = to_id
        if order_id:
            transfer_kwargs["order_id"] = order_id

        transfer = InventoryTransfer(**transfer_kwargs)
        transfer.save()

        # Create line items and adjust inventory
        for item_input in items:
            if item_input.quantity < 1:
                raise ValueError("Quantity must be at least 1.")

            transfer_item = InventoryTransferItem(
                transfer=transfer,
                brand_id=item_input.brand_id,
                cylinder_size=item_input.cylinder_size,
                cylinder_status=item_input.cylinder_status,
                quantity=item_input.quantity,
            )
            transfer_item.full_clean()
            transfer_item.save()

            # Decrement source inventory (strict mode: reject if insufficient)
            if from_field and from_id:
                src_holder_type = _TRANSFER_HOLDER_MAP[from_field]
                _adjust_inventory(
                    src_holder_type, int(from_id),
                    int(item_input.brand_id), item_input.cylinder_size,
                    item_input.cylinder_status, -item_input.quantity,
                    strict=True,
                )

            # Increment destination inventory
            if to_field and to_id:
                dst_holder_type = _TRANSFER_HOLDER_MAP[to_field]
                _adjust_inventory(
                    dst_holder_type, int(to_id),
                    int(item_input.brand_id), item_input.cylinder_size,
                    item_input.cylinder_status, +item_input.quantity,
                )

        return RecordInventoryTransfer(transfer=transfer, ok=True)


class Mutation(graphene.ObjectType):
    # MVP primary mutations
    record_inventory_transfer = RecordInventoryTransfer.Field()

    # Per-cylinder mutations (kept for backward compatibility / Phase 2 QR)
    register_cylinder = RegisterCylinder.Field(
        deprecation_reason="Use recordInventoryTransfer instead. "
        "Per-cylinder registration will move to an opt-in QR-tracking module in Phase 2.",
    )
    record_cylinder_movement = RecordCylinderMovement.Field(
        deprecation_reason="Use recordInventoryTransfer for batch inventory movements. "
        "Per-cylinder movement tracking will move to an opt-in QR-tracking module in Phase 2.",
    )
