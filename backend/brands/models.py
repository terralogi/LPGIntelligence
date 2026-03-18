from django.db import models
from django.contrib.auth.models import User
from django.core.validators import MinValueValidator, MaxValueValidator, RegexValidator

from core.models import TimestampedModel
from core.validators import phone_validator
from core.constants import CYLINDER_SIZE_CHOICES


class Brand(TimestampedModel):
    """
    An LPG brand operating in Kenya (e.g. Rubis, Total, Shell/Vivo).

    Holds compliance data and acts as the ownership root for
    cylinders, distributor authorizations, and plant authorizations.
    Pricing is stored per-size in BrandPrice (no schema change when a
    new cylinder size is introduced).
    """

    name = models.CharField(max_length=100, unique=True)
    code = models.CharField(
        max_length=10,
        unique=True,
        validators=[RegexValidator(r"^[A-Z]{2,6}$", "2-6 uppercase letters")],
        help_text="Short code stamped on cylinders (e.g. RUB, TOT, SHL)",
    )
    company_name = models.CharField(max_length=200, help_text="Registered company name")
    license_number = models.CharField(max_length=50, unique=True)

    # Contact
    contact_person = models.CharField(max_length=100)
    email = models.EmailField()
    phone_number = models.CharField(max_length=15, validators=[phone_validator])

    # Address
    headquarters_address = models.TextField()
    city = models.CharField(max_length=50, default="Nairobi")
    country = models.CharField(max_length=50, default="Kenya")

    # Platform
    commission_rate = models.DecimalField(
        max_digits=5, decimal_places=3,
        validators=[MinValueValidator(0), MaxValueValidator(100)],
        default=2.5,
        help_text="Platform commission %",
    )
    is_active = models.BooleanField(default=True)

    # BCRM compliance (0-100)
    bcrm_compliance_score = models.PositiveIntegerField(
        validators=[MinValueValidator(0), MaxValueValidator(100)],
        default=100,
    )

    created_by = models.ForeignKey(
        User, on_delete=models.PROTECT, related_name="brands_created"
    )

    class Meta:
        db_table = "brands"
        ordering = ["name"]
        indexes = [
            models.Index(fields=["code"]),
            models.Index(fields=["is_active"]),
        ]

    def __str__(self):
        return f"{self.name} ({self.code})"


class BrandPrice(TimestampedModel):
    """
    Per-size pricing for a brand.

    One row per (brand, cylinder_size). Adding a new size is just an INSERT.
    """

    brand = models.ForeignKey(
        Brand, on_delete=models.CASCADE, related_name="prices"
    )
    cylinder_size = models.CharField(max_length=5, choices=CYLINDER_SIZE_CHOICES)
    cylinder_deposit_kes = models.DecimalField(
        max_digits=8, decimal_places=2, validators=[MinValueValidator(0)]
    )
    refill_price_kes = models.DecimalField(
        max_digits=8, decimal_places=2, validators=[MinValueValidator(0)]
    )

    class Meta:
        db_table = "brand_prices"
        constraints = [
            models.UniqueConstraint(
                fields=["brand", "cylinder_size"],
                name="unique_brand_size_price",
            )
        ]

    def __str__(self):
        return f"{self.brand.code} {self.cylinder_size} — KES {self.refill_price_kes}"


class BrandDistributor(TimestampedModel):
    """
    Authorization linking a Brand to a Distributor.

    A distributor may carry multiple brands; each relationship tracks
    territory, credit limit, and performance independently.
    """

    brand = models.ForeignKey(
        Brand, on_delete=models.CASCADE, related_name="brand_distributors"
    )
    distributor = models.ForeignKey(
        "distributors.Distributor",
        on_delete=models.CASCADE,
        related_name="brand_authorizations",
    )

    contract_number = models.CharField(max_length=50, unique=True)
    authorization_date = models.DateField(auto_now_add=True)
    credit_limit_kes = models.DecimalField(
        max_digits=10, decimal_places=2, validators=[MinValueValidator(0)], default=0
    )
    monthly_target = models.PositiveIntegerField(default=0, help_text="Cylinders/month")

    assigned_regions = models.JSONField(
        default=list, help_text="List of county names this distributor covers for this brand"
    )
    exclusive_territory = models.BooleanField(default=False)

    is_active = models.BooleanField(default=True)

    class Meta:
        db_table = "brand_distributors"
        constraints = [
            models.UniqueConstraint(
                fields=["brand", "distributor"], name="unique_brand_distributor"
            )
        ]
        indexes = [
            models.Index(fields=["brand", "is_active"]),
            models.Index(fields=["distributor", "is_active"]),
        ]

    def __str__(self):
        return f"{self.brand.code} ↔ {self.distributor}"


class BrandPlantAuthorization(TimestampedModel):
    """
    Authorization linking a Brand to a FillingPlant.

    Per-size capacity allocation lives in PlantCapacityAllocation—
    no schema migration when sizes change.
    """

    brand = models.ForeignKey(
        Brand, on_delete=models.CASCADE, related_name="plant_authorizations"
    )
    filling_plant = models.ForeignKey(
        "plants.FillingPlant",
        on_delete=models.CASCADE,
        related_name="brand_authorizations",
    )

    contract_number = models.CharField(max_length=50, unique=True)
    authorization_date = models.DateField(auto_now_add=True)

    processing_fee_kes = models.DecimalField(
        max_digits=8, decimal_places=2, validators=[MinValueValidator(0)],
        help_text="Per-cylinder refill processing fee",
    )

    is_active = models.BooleanField(default=True)

    class Meta:
        db_table = "brand_plant_authorizations"
        constraints = [
            models.UniqueConstraint(
                fields=["brand", "filling_plant"], name="unique_brand_plant"
            )
        ]

    def __str__(self):
        return f"{self.brand.code} @ {self.filling_plant.name}"

    @property
    def total_allocated_capacity(self):
        return sum(
            self.capacity_allocations.values_list("allocated_capacity", flat=True)
        )


class PlantCapacityAllocation(TimestampedModel):
    """
    How much of a plant's capacity is allocated to a specific brand
    for a specific cylinder size.

    One row per (authorization, cylinder_size).
    """

    authorization = models.ForeignKey(
        BrandPlantAuthorization,
        on_delete=models.CASCADE,
        related_name="capacity_allocations",
    )
    cylinder_size = models.CharField(max_length=5, choices=CYLINDER_SIZE_CHOICES)
    allocated_capacity = models.PositiveIntegerField(
        validators=[MinValueValidator(1)], help_text="Cylinders per day"
    )

    class Meta:
        db_table = "plant_capacity_allocations"
        constraints = [
            models.UniqueConstraint(
                fields=["authorization", "cylinder_size"],
                name="unique_authorization_size",
            )
        ]

    def __str__(self):
        return (
            f"{self.authorization} — "
            f"{self.cylinder_size}: {self.allocated_capacity}/day"
        )

