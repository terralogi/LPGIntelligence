from django.db import models
from django.core.validators import MinValueValidator, MaxValueValidator, RegexValidator

from core.models import TimestampedModel
from core.validators import phone_validator
from core.constants import CYLINDER_SIZE_CHOICES


class FillingPlant(TimestampedModel):
    """
    An LPG refilling facility. Plants receive empty cylinders from
    distributors, refill them, and dispatch full cylinders back out.
    """

    name = models.CharField(max_length=200)
    code = models.CharField(
        max_length=10,
        unique=True,
        validators=[RegexValidator(r"^[A-Z0-9]{3,8}$", "3-8 uppercase alphanumeric")],
    )
    license_number = models.CharField(max_length=50, unique=True)

    # Location
    address = models.TextField()
    city = models.CharField(max_length=50)
    county = models.CharField(max_length=50)
    latitude = models.DecimalField(
        max_digits=10, decimal_places=7, null=True, blank=True
    )
    longitude = models.DecimalField(
        max_digits=10, decimal_places=7, null=True, blank=True
    )

    # Contact
    manager_name = models.CharField(max_length=100)
    email = models.EmailField()
    phone_number = models.CharField(max_length=15, validators=[phone_validator])

    # Operations
    operational_hours_start = models.TimeField(default="08:00")
    operational_hours_end = models.TimeField(default="17:00")
    is_active = models.BooleanField(default=True)

    # Safety
    last_safety_inspection = models.DateField(null=True, blank=True)
    safety_compliance_score = models.PositiveIntegerField(
        validators=[MinValueValidator(0), MaxValueValidator(100)], default=100
    )

    class Meta:
        db_table = "filling_plants"
        ordering = ["name"]
        indexes = [
            models.Index(fields=["code"]),
            models.Index(fields=["county"]),
            models.Index(fields=["is_active"]),
        ]

    def __str__(self):
        return f"{self.name} ({self.city})"

    @property
    def total_daily_capacity(self):
        return sum(
            self.capacities.values_list("daily_capacity", flat=True)
        )


class PlantCapacity(TimestampedModel):
    """
    Per-size daily capacity for a filling plant.

    One row per (plant, cylinder_size). Adding a new cylinder size
    is just an INSERT — no schema migration needed.
    """

    plant = models.ForeignKey(
        FillingPlant, on_delete=models.CASCADE, related_name="capacities"
    )
    cylinder_size = models.CharField(max_length=5, choices=CYLINDER_SIZE_CHOICES)
    daily_capacity = models.PositiveIntegerField(validators=[MinValueValidator(1)])

    class Meta:
        db_table = "plant_capacities"
        constraints = [
            models.UniqueConstraint(
                fields=["plant", "cylinder_size"],
                name="unique_plant_size_capacity",
            )
        ]

    def __str__(self):
        return f"{self.plant.code} — {self.cylinder_size}: {self.daily_capacity}/day"
