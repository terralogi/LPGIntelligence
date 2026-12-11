import datetime
import logging

import graphene
from graphene_django import DjangoObjectType
from django.db import transaction
from django.db.models import F, Q, Count, Max
from django.utils import timezone

from .models import (
    Cylinder, CylinderMovement, CylinderInventory,
    InventoryTransfer, InventoryTransferItem,
    CylinderSafetyInspection,
)

logger = logging.getLogger(__name__)


class CylinderType(DjangoObjectType):
    days_since_last_movement = graphene.Int()
    is_inspection_overdue = graphene.Boolean()
    last_known_location = graphene.String()

    class Meta:
        model = Cylinder
        fields = "__all__"

    def resolve_brand(self, info):
        return info.context.loaders.brand.load(self.brand_id)

    def resolve_days_since_last_movement(self, info):
        # Prefer an annotated value to avoid N+1 queries on list resolvers
        if hasattr(self, "last_movement"):
            last = self.last_movement
        else:
            last = self.movements.order_by("-scanned_at").values_list(
                "scanned_at", flat=True
            ).first()
        if last is None:
            return (timezone.now() - self.created_at).days
        return (timezone.now() - last).days

    def resolve_is_inspection_overdue(self, info):
        # Prefer an annotated value to avoid N+1 queries on list resolvers
        if hasattr(self, "last_pass"):
            last_pass = self.last_pass
        else:
            last_pass = self.inspections.filter(result="pass").order_by(
                "-inspected_at"
            ).values_list("inspected_at", flat=True).first()
        if last_pass is None:
            return True
        delta = (timezone.now() - last_pass).days
        return delta > CylinderSafetyInspection.INSPECTION_INTERVAL_DAYS

    def resolve_last_known_location(self, info):
        if self.current_plant_id:
            return f"plant:{self.current_plant_id}"
        if self.current_distributor_id:
            return f"distributor:{self.current_distributor_id}"
        if self.current_vendor_id:
            return f"vendor:{self.current_vendor_id}"
        return "unknown"


class CylinderMovementType(DjangoObjectType):
    class Meta:
        model = CylinderMovement
        fields = "__all__"


class CylinderInventoryType(DjangoObjectType):
    class Meta:
        model = CylinderInventory
        fields = "__all__"


# ── Safety Inspection types ──────────────────────────────────────


class CylinderSafetyInspectionType(DjangoObjectType):
    class Meta:
        model = CylinderSafetyInspection
        fields = "__all__"


# ── BCRM Compliance report types ─────────────────────────────────


class BCRMComplianceMetrics(graphene.ObjectType):
    """Computed BCRM compliance metrics for a brand over a period."""
    total_cylinders = graphene.Int()
    cylinders_in_circulation = graphene.Int()
    missing_cylinders = graphene.Int()
    condemned_cylinders = graphene.Int()
    inspection_overdue_count = graphene.Int()
    safety_inspections_performed = graphene.Int()
    safety_failures = graphene.Int()
    unauthorized_movements = graphene.Int()
    compliance_score = graphene.Float()


class BatchResultItem(graphene.ObjectType):
    """Result for a single cylinder in a batch scan."""
    serial_number = graphene.String()
    ok = graphene.Boolean()
    error = graphene.String()
    cylinder = graphene.Field(lambda: CylinderType)
    movement = graphene.Field(lambda: CylinderMovementType)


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
    cylinder_by_qr = graphene.Field(
        CylinderType, qr_code=graphene.String(required=True),
    )
    all_cylinders = graphene.List(
        CylinderType, status=graphene.String(), brand_id=graphene.ID(),
    )
    cylinder_movements = graphene.List(
        CylinderMovementType, cylinder_id=graphene.ID(required=True)
    )

    # -- Safety inspection queries --
    cylinder_inspections = graphene.List(
        CylinderSafetyInspectionType,
        cylinder_id=graphene.ID(required=True),
    )
    overdue_inspections = graphene.List(
        CylinderType,
        brand_id=graphene.ID(),
        days_overdue=graphene.Int(default_value=CylinderSafetyInspection.INSPECTION_INTERVAL_DAYS),
        limit=graphene.Int(default_value=100),
    )

    # -- BCRM Compliance queries --
    bcrm_compliance_report = graphene.Field(
        BCRMComplianceMetrics,
        brand_id=graphene.ID(required=True),
        start_date=graphene.Date(required=True),
        end_date=graphene.Date(required=True),
    )
    missing_cylinders = graphene.List(
        CylinderType,
        brand_id=graphene.ID(),
        days_missing=graphene.Int(default_value=30),
        limit=graphene.Int(default_value=100),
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

    # -- Vendor-scoped cylinder queries --
    my_vendor_cylinders = graphene.List(CylinderType)

    def resolve_my_vendor_cylinders(root, info):
        user = _require_auth(info)
        vendor = getattr(user, "vendor_profile", None)
        if vendor is None:
            return Cylinder.objects.none()
        return Cylinder.objects.filter(current_vendor=vendor)

    def resolve_cylinder(root, info, id=None):
        return Cylinder.objects.filter(pk=id).first() if id else None

    def resolve_cylinder_by_serial(root, info, serial_number):
        return Cylinder.objects.filter(serial_number=serial_number).first()

    def resolve_cylinder_by_qr(root, info, qr_code):
        return Cylinder.objects.filter(qr_code=qr_code).first()

    def resolve_all_cylinders(root, info, status=None, brand_id=None):
        qs = Cylinder.objects.filter(is_active=True).annotate(
            last_movement=Max("movements__scanned_at"),
            last_pass=Max(
                "inspections__inspected_at",
                filter=Q(inspections__result="pass"),
            ),
        )
        if status:
            qs = qs.filter(status=status)
        if brand_id:
            qs = qs.filter(brand_id=brand_id)
        return qs

    def resolve_cylinder_movements(root, info, cylinder_id):
        return CylinderMovement.objects.filter(cylinder_id=cylinder_id)

    # -- Safety inspection resolvers --

    def resolve_cylinder_inspections(root, info, cylinder_id):
        return CylinderSafetyInspection.objects.filter(cylinder_id=cylinder_id)

    def resolve_overdue_inspections(root, info, brand_id=None,
                                    days_overdue=CylinderSafetyInspection.INSPECTION_INTERVAL_DAYS,
                                    limit=100):
        """Return active cylinders whose last passing inspection is older than days_overdue."""
        cutoff = timezone.now() - datetime.timedelta(days=days_overdue)
        qs = Cylinder.objects.filter(is_active=True).exclude(status="condemned")
        if brand_id:
            qs = qs.filter(brand_id=brand_id)
        # Annotate with latest passing inspection date
        qs = qs.annotate(
            last_pass=Max(
                "inspections__inspected_at",
                filter=Q(inspections__result="pass"),
            )
        ).filter(Q(last_pass__isnull=True) | Q(last_pass__lt=cutoff))
        return qs[:limit]

    # -- BCRM Compliance resolvers --

    def resolve_bcrm_compliance_report(root, info, brand_id, start_date, end_date):
        """Compute BCRM compliance metrics for a brand in a date range."""
        start_dt = timezone.make_aware(
            datetime.datetime.combine(start_date, datetime.time.min)
        )
        end_dt = timezone.make_aware(
            datetime.datetime.combine(end_date, datetime.time.max)
        )

        brand_cyls = Cylinder.objects.filter(brand_id=brand_id, is_active=True)
        total = brand_cyls.count()
        status_counts = dict(
            brand_cyls.values_list("status").annotate(c=Count("id")).values_list("status", "c")
        )
        in_circulation = total - status_counts.get("condemned", 0) - status_counts.get("lost", 0)
        missing = status_counts.get("lost", 0)
        condemned = status_counts.get("condemned", 0)

        # Inspection overdue: no passing inspection in the last INSPECTION_INTERVAL_DAYS
        inspection_cutoff = timezone.now() - datetime.timedelta(
            days=CylinderSafetyInspection.INSPECTION_INTERVAL_DAYS
        )
        overdue = brand_cyls.exclude(status="condemned").annotate(
            last_pass=Max(
                "inspections__inspected_at",
                filter=Q(inspections__result="pass"),
            )
        ).filter(Q(last_pass__isnull=True) | Q(last_pass__lt=inspection_cutoff)).count()

        # Inspections in the period
        period_inspections = CylinderSafetyInspection.objects.filter(
            cylinder__brand_id=brand_id,
            inspected_at__gte=start_dt,
            inspected_at__lte=end_dt,
        )
        inspections_performed = period_inspections.count()
        safety_failures = period_inspections.filter(result="fail").count()

        # Unauthorized movements: movements where scanned_by is NULL
        # (i.e. unrecorded/unverified handoffs) in the period
        unauthorized = CylinderMovement.objects.filter(
            cylinder__brand_id=brand_id,
            scanned_at__gte=start_dt,
            scanned_at__lte=end_dt,
            scanned_by__isnull=True,
        ).count()

        # Compliance score: weighted formula (0-100)
        # - 40% cylinder accountability (in_circulation / total)
        # - 30% inspection compliance (1 - overdue / total)
        # - 20% safety pass rate (1 - failures / inspections)
        # - 10% authorized movements (1 - unauthorized / total_movements)
        if total == 0:
            score = 100.0
        else:
            accountability = in_circulation / total if total else 1.0
            insp_compliance = 1.0 - (overdue / total) if total else 1.0
            pass_rate = (
                1.0 - (safety_failures / inspections_performed)
                if inspections_performed else 1.0
            )
            total_movements = CylinderMovement.objects.filter(
                cylinder__brand_id=brand_id,
                scanned_at__gte=start_dt,
                scanned_at__lte=end_dt,
            ).count()
            auth_rate = (
                1.0 - (unauthorized / total_movements)
                if total_movements else 1.0
            )
            score = round(
                (accountability * 40 + insp_compliance * 30 + pass_rate * 20 + auth_rate * 10),
                2,
            )

        return BCRMComplianceMetrics(
            total_cylinders=total,
            cylinders_in_circulation=in_circulation,
            missing_cylinders=missing,
            condemned_cylinders=condemned,
            inspection_overdue_count=overdue,
            safety_inspections_performed=inspections_performed,
            safety_failures=safety_failures,
            unauthorized_movements=unauthorized,
            compliance_score=score,
        )

    def resolve_missing_cylinders(root, info, brand_id=None, days_missing=30, limit=100):
        """Cylinders with status='lost' or no movement for > days_missing days."""
        cutoff = timezone.now() - datetime.timedelta(days=days_missing)
        qs = Cylinder.objects.all()
        if brand_id:
            qs = qs.filter(brand_id=brand_id)
        # Explicitly lost (even if is_active=False) OR active with stale movement
        qs = qs.annotate(
            last_movement=Max("movements__scanned_at")
        ).filter(
            Q(status="lost")
            | Q(is_active=True, last_movement__isnull=True, created_at__lt=cutoff)
            | Q(is_active=True, last_movement__lt=cutoff)
        )
        return qs[:limit]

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

        # Drivers may only move stock for their own depot.
        if not user.is_staff:
            driver = getattr(user, "driver_profile", None)
            owner = getattr(user, "distributor_profile", None)
            distributor_id = (
                driver.distributor_id
                if driver is not None
                else owner.pk if owner is not None else None
            )
            if distributor_id is not None:
                if (
                    from_field == "from_distributor"
                    and from_id is not None
                    and str(from_id) != str(distributor_id)
                ):
                    raise PermissionError(
                        "You can only move stock for your own depot."
                    )
                if (
                    to_field == "to_distributor"
                    and to_id is not None
                    and str(to_id) != str(distributor_id)
                ):
                    raise PermissionError(
                        "You can only move stock for your own depot."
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


# ── BCRM Cylinder Scanning & Safety Inspection mutations ─────────


# Map holder_type → cylinder FK field name
_HOLDER_TYPE_FIELD = {
    "plant": "current_plant",
    "distributor": "current_distributor",
    "vendor": "current_vendor",
}


def _decrement_current_holder_inventory(cylinder):
    """
    Decrement CylinderInventory for the cylinder's current holder.

    Called before clearing holder FKs on condemn / mark_lost / failed
    inspection so that denormalized counts stay accurate.  Determines
    the appropriate inventory bucket from the cylinder's status
    (full → 'full', everything else → 'empty').
    """
    for holder_type, cyl_field in _HOLDER_TYPE_FIELD.items():
        holder_id = getattr(cylinder, f"{cyl_field}_id")
        if holder_id:
            inv_status = "full" if cylinder.status == "full" else "empty"
            _adjust_inventory(
                holder_type, int(holder_id),
                cylinder.brand_id, cylinder.size, inv_status, -1,
            )
            break


# Allowed scan actions → movement_type they delegate to.
# For movement-backed actions the cylinder status is determined by
# _MOVEMENT_RULES (the canonical source of truth for lifecycle status).
# Status-only actions (condemn, mark_lost) carry their target status
# directly since they have no corresponding movement rule.
_SCAN_ACTIONS = {
    "receive_at_plant": "distributor_to_plant",
    "dispatch_from_plant": "plant_to_distributor",
    "receive_at_distributor": "plant_to_distributor",
    "deliver_to_vendor": "distributor_to_vendor",
    "sell_to_consumer": "vendor_to_consumer",
    "consumer_return": "consumer_return",
    "return_empties_to_distributor": "vendor_to_distributor",
}

# Actions that only change status (no movement record)
_STATUS_ONLY_ACTIONS = {
    "condemn": "condemned",
    "mark_lost": "lost",
}


class ScanCylinder(graphene.Mutation):
    """
    QR-code-based cylinder scan action.

    Supports the full BCRM lifecycle: receive, dispatch, deliver, sell,
    return, condemn, mark-lost.  Internally delegates to the per-cylinder
    movement tracking system.
    """

    class Arguments:
        serial_number = graphene.String(required=True)
        action = graphene.String(required=True)
        location_id = graphene.ID(
            description="Plant, Distributor, or Vendor ID depending on the action."
        )
        notes = graphene.String()

    cylinder = graphene.Field(CylinderType)
    movement = graphene.Field(CylinderMovementType)
    ok = graphene.Boolean()
    message = graphene.String()

    @transaction.atomic
    def mutate(root, info, serial_number, action, location_id=None, notes=""):
        user = _require_auth(info)

        all_actions = set(_SCAN_ACTIONS) | set(_STATUS_ONLY_ACTIONS)
        if action not in all_actions:
            raise ValueError(
                f"Invalid scan action: {action}. "
                f"Must be one of {sorted(all_actions)}."
            )

        try:
            cylinder = Cylinder.objects.select_for_update().get(
                serial_number=serial_number, is_active=True
            )
        except Cylinder.DoesNotExist:
            raise ValueError(f"Cylinder '{serial_number}' not found or inactive.")

        movement = None

        if action in _STATUS_ONLY_ACTIONS:
            new_status = _STATUS_ONLY_ACTIONS[action]

            # Decrement inventory at the current holder before clearing
            _decrement_current_holder_inventory(cylinder)

            cylinder.status = new_status
            cylinder.is_active = False
            cylinder.current_plant = None
            cylinder.current_distributor = None
            cylinder.current_vendor = None
            cylinder.save()
            msg = f"Cylinder {serial_number} marked as {new_status}."
        else:
            # Determine from_id / to_id from the cylinder's current holder
            # and the action's semantics
            movement_type = _SCAN_ACTIONS[action]
            rule = _MOVEMENT_RULES.get(movement_type)
            if not rule:
                raise ValueError(f"Cannot map action '{action}' to a movement.")

            from_field, to_field, mv_status, from_inv_status, to_inv_status = rule

            # Derive from_id and to_id
            if from_field:
                # The "from" is the cylinder's current holder
                _, holder_type = _HOLDER_MAP[from_field]
                from_id = getattr(cylinder, f"current_{holder_type}_id")
                if not from_id:
                    raise ValueError(
                        f"Cylinder is not currently at a {holder_type}. "
                        f"Cannot perform action '{action}'."
                    )
            else:
                from_id = None

            to_id = location_id if to_field else None

            if to_field and not to_id:
                raise ValueError(
                    f"Action '{action}' requires location_id "
                    f"(destination {to_field.replace('to_', '')})."
                )

            # Build movement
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

            # Inventory adjustments
            if from_field and from_id and from_inv_status:
                _, old_holder_type = _HOLDER_MAP[from_field]
                _adjust_inventory(
                    old_holder_type, int(from_id),
                    cylinder.brand_id, cylinder.size, from_inv_status, -1,
                )

            cylinder.current_plant = None
            cylinder.current_distributor = None
            cylinder.current_vendor = None

            if to_field and to_id and to_inv_status:
                cyl_field, new_holder_type = _HOLDER_MAP[to_field]
                setattr(cylinder, cyl_field + "_id", to_id)
                _adjust_inventory(
                    new_holder_type, int(to_id),
                    cylinder.brand_id, cylinder.size, to_inv_status, 1,
                )

            cylinder.status = mv_status
            cylinder.save()
            msg = f"Cylinder {serial_number} scanned: {action}."

        return ScanCylinder(
            cylinder=cylinder, movement=movement, ok=True, message=msg,
        )


class RecordSafetyInspection(graphene.Mutation):
    """
    Record a safety inspection for a cylinder.

    If result is 'fail', the cylinder is automatically condemned.
    Updates Cylinder.last_inspection_date.
    """

    class Arguments:
        cylinder_id = graphene.ID(required=True)
        result = graphene.String(required=True)
        inspector_name = graphene.String(required=True)
        plant_id = graphene.ID()
        notes = graphene.String()
        valve_ok = graphene.Boolean(default_value=True)
        body_ok = graphene.Boolean(default_value=True)
        weight_ok = graphene.Boolean(default_value=True)
        markings_ok = graphene.Boolean(default_value=True)
        expiry_date_ok = graphene.Boolean(default_value=True)

    inspection = graphene.Field(CylinderSafetyInspectionType)
    cylinder = graphene.Field(CylinderType)
    ok = graphene.Boolean()

    @transaction.atomic
    def mutate(root, info, cylinder_id, result, inspector_name, **kwargs):
        user = _require_auth(info)

        valid_results = dict(CylinderSafetyInspection.RESULT_CHOICES)
        if result not in valid_results:
            raise ValueError(
                f"Invalid result: {result}. Must be one of {list(valid_results)}."
            )

        cylinder = Cylinder.objects.select_for_update().get(pk=cylinder_id)

        now = timezone.now()
        inspection = CylinderSafetyInspection.objects.create(
            cylinder=cylinder,
            inspected_at=now,
            inspector_name=inspector_name,
            inspected_by=user,
            plant_id=kwargs.get("plant_id"),
            result=result,
            notes=kwargs.get("notes", ""),
            valve_ok=kwargs.get("valve_ok", True),
            body_ok=kwargs.get("body_ok", True),
            weight_ok=kwargs.get("weight_ok", True),
            markings_ok=kwargs.get("markings_ok", True),
            expiry_date_ok=kwargs.get("expiry_date_ok", True),
        )

        # Update cylinder inspection date
        cylinder.last_inspection_date = now.date()
        if result == "fail":
            # Condemned: decrement current holder inventory and clear holder FKs
            _decrement_current_holder_inventory(cylinder)
            cylinder.status = "condemned"
            cylinder.is_active = False
            cylinder.current_plant = None
            cylinder.current_distributor = None
            cylinder.current_vendor = None
        cylinder.save()

        return RecordSafetyInspection(
            inspection=inspection, cylinder=cylinder, ok=True,
        )


class CylinderScanInput(graphene.InputObjectType):
    serial_number = graphene.String(required=True)
    action = graphene.String(required=True)
    location_id = graphene.ID()
    notes = graphene.String()


class ProcessBatch(graphene.Mutation):
    """
    Process multiple cylinder scans in one call.

    Each scan is processed independently — a single failure does not
    roll back the others. Returns per-cylinder results.
    """

    class Arguments:
        scans = graphene.List(CylinderScanInput, required=True)

    batch_id = graphene.String()
    processed_count = graphene.Int()
    failed_count = graphene.Int()
    results = graphene.List(BatchResultItem)

    def mutate(root, info, scans):
        user = _require_auth(info)
        import uuid as _uuid
        batch_id = f"BATCH-{_uuid.uuid4().hex[:8].upper()}"

        results = []
        ok_count = 0
        fail_count = 0

        for scan_input in scans:
            try:
                # Re-use ScanCylinder logic via direct call
                result = ScanCylinder.mutate(
                    root, info,
                    serial_number=scan_input.serial_number,
                    action=scan_input.action,
                    location_id=scan_input.get("location_id"),
                    notes=scan_input.get("notes", ""),
                )
                results.append(BatchResultItem(
                    serial_number=scan_input.serial_number,
                    ok=True,
                    error=None,
                    cylinder=result.cylinder,
                    movement=result.movement,
                ))
                ok_count += 1
            except (ValueError, PermissionError, InsufficientStockError) as exc:
                results.append(BatchResultItem(
                    serial_number=scan_input.serial_number,
                    ok=False,
                    error=str(exc),
                    cylinder=None,
                    movement=None,
                ))
                fail_count += 1
            except Exception:
                logger.exception(
                    "Unexpected error processing scan for %s",
                    scan_input.serial_number,
                )
                results.append(BatchResultItem(
                    serial_number=scan_input.serial_number,
                    ok=False,
                    error="Internal error processing this cylinder.",
                    cylinder=None,
                    movement=None,
                ))
                fail_count += 1

        return ProcessBatch(
            batch_id=batch_id,
            processed_count=ok_count,
            failed_count=fail_count,
            results=results,
        )


class Mutation(graphene.ObjectType):
    # MVP primary mutations
    record_inventory_transfer = RecordInventoryTransfer.Field()

    # BCRM cylinder scanning & compliance
    scan_cylinder = ScanCylinder.Field()
    record_safety_inspection = RecordSafetyInspection.Field()
    process_batch = ProcessBatch.Field()

    # Per-cylinder mutations (kept for backward compatibility / Phase 2 QR)
    register_cylinder = RegisterCylinder.Field(
        deprecation_reason="Use recordInventoryTransfer instead. "
        "Per-cylinder registration will move to an opt-in QR-tracking module in Phase 2.",
    )
    record_cylinder_movement = RecordCylinderMovement.Field(
        deprecation_reason="Use recordInventoryTransfer for batch inventory movements. "
        "Per-cylinder movement tracking will move to an opt-in QR-tracking module in Phase 2.",
    )
