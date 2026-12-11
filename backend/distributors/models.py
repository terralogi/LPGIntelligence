from django.db import models
from django.contrib.auth.models import User
from django.core.validators import MinValueValidator

from core.models import TimestampedModel
from core.validators import phone_validator


class Distributor(TimestampedModel):
    """
    A logistics company that transports cylinders between plants and vendors.

    Distributors pick up full cylinders from FillingPlants, deliver them
    to Vendors, and return empties on the way back.
    """

    user = models.OneToOneField(
        User, on_delete=models.CASCADE, related_name="distributor_profile"
    )

    # Business identity
    business_name = models.CharField(max_length=200)
    registration_number = models.CharField(max_length=50, unique=True)
    license_number = models.CharField(max_length=50, unique=True)

    # Contact
    email = models.EmailField()
    phone_number = models.CharField(max_length=15, validators=[phone_validator])

    # Location
    warehouse_address = models.TextField()
    city = models.CharField(max_length=50)
    county = models.CharField(max_length=50)

    # Fleet
    fleet_size = models.PositiveIntegerField(validators=[MinValueValidator(1)])
    warehouse_capacity = models.PositiveIntegerField(
        validators=[MinValueValidator(1)], help_text="Max cylinders stored"
    )

    # Status
    is_active = models.BooleanField(default=True)
    is_approved = models.BooleanField(default=False)
    approval_date = models.DateField(null=True, blank=True)
    phone_verified = models.BooleanField(default=False)
    terms_accepted_at = models.DateTimeField(null=True, blank=True)

    class Meta:
        db_table = "distributors"
        ordering = ["business_name"]
        indexes = [
            models.Index(fields=["city", "is_active"]),
            models.Index(fields=["is_approved"]),
        ]

    def __str__(self):
        return self.business_name


class Driver(TimestampedModel):
    """A depot driver who moves cylinders for a distributor."""

    user = models.OneToOneField(
        User, on_delete=models.CASCADE, related_name="driver_profile"
    )
    distributor = models.ForeignKey(
        Distributor,
        on_delete=models.SET_NULL,
        null=True,
        blank=True,
        related_name="drivers",
    )
    full_name = models.CharField(max_length=100)
    phone_number = models.CharField(max_length=15, validators=[phone_validator])
    licence_number = models.CharField(max_length=50, unique=True)
    vehicle = models.ForeignKey(
        "routing.Vehicle",
        on_delete=models.SET_NULL,
        null=True,
        blank=True,
        related_name="drivers",
    )

    is_active = models.BooleanField(default=True)
    is_approved = models.BooleanField(default=False)
    approval_date = models.DateField(null=True, blank=True)
    phone_verified = models.BooleanField(default=False)
    terms_accepted_at = models.DateTimeField(null=True, blank=True)

    class Meta:
        db_table = "drivers"
        ordering = ["full_name"]
        indexes = [
            models.Index(fields=["distributor", "is_approved"]),
            models.Index(fields=["is_active"]),
        ]

    def __str__(self):
        return f"{self.full_name} ({self.distributor})"
