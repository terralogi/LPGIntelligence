import graphene
from graphene_django import DjangoObjectType
from django.db import transaction
from django.db.models import F

from .models import Cylinder, CylinderMovement, CylinderInventory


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


class Query(graphene.ObjectType):
    cylinder = graphene.Field(CylinderType, id=graphene.ID())
    cylinder_by_serial = graphene.Field(
        CylinderType, serial_number=graphene.String(required=True)
    )
    all_cylinders = graphene.List(CylinderType, status=graphene.String())
    cylinder_movements = graphene.List(
        CylinderMovementType, cylinder_id=graphene.ID(required=True)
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


def _adjust_inventory(holder_type, holder_id, brand_id, cylinder_size, status, delta):
    """Increment or decrement a CylinderInventory row."""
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
    if not created:
        inv.count = max(0, inv.count + delta)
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


class Mutation(graphene.ObjectType):
    register_cylinder = RegisterCylinder.Field()
    record_cylinder_movement = RecordCylinderMovement.Field()
