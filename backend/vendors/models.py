from django.db import models
from django.contrib.auth.models import User
from django.core.validators import MinValueValidator, MaxValueValidator

from core.models import TimestampedModel
from core.validators import phone_validator


class Vendor(TimestampedModel):
    """
    A retail gas shop that sells LPG cylinders to consumers.

    Vendors place orders with distributors, receive full cylinders,
    sell to walk-in customers, and return empties.
    """

    SHOP_TYPES = [
        ("standalone", "Standalone Gas Shop"),
        ("supermarket", "Supermarket"),
        ("kiosk", "Kiosk"),
        ("petrol_station", "Petrol Station"),
        ("other", "Other"),
    ]

    user = models.OneToOneField(
        User, on_delete=models.CASCADE, related_name="vendor_profile"
    )

    # Business identity
    business_name = models.CharField(max_length=200)
    registration_number = models.CharField(
        max_length=50, unique=True, blank=True, null=True
    )
    shop_type = models.CharField(
        max_length=50, choices=SHOP_TYPES, default="standalone"
    )
    brands = models.ManyToManyField(
        "brands.Brand",
        related_name="vendors",
        blank=True,
        help_text="Cylinder brands this shop sells.",
    )
    distributor = models.ForeignKey(
        "distributors.Distributor",
        on_delete=models.SET_NULL,
        null=True,
        blank=True,
        related_name="vendors",
        help_text="Depot that supplies this shop.",
    )

    # Contact
    owner_name = models.CharField(max_length=100, blank=True, default="")
    email = models.EmailField(blank=True)
    phone_number = models.CharField(max_length=15, validators=[phone_validator])
    mpesa_number = models.CharField(
        max_length=15,
        validators=[phone_validator],
        blank=True,
        help_text="M-Pesa registered number (if different from phone)",
    )

    # Location
    physical_address = models.TextField(blank=True, default="")
    city = models.CharField(max_length=50, blank=True, default="")
    county = models.CharField(max_length=50, blank=True, default="")
    latitude = models.DecimalField(
        max_digits=10, decimal_places=7, null=True, blank=True
    )
    longitude = models.DecimalField(
        max_digits=10, decimal_places=7, null=True, blank=True
    )

    # Credit
    credit_limit_kes = models.DecimalField(
        max_digits=10, decimal_places=2, default=0, validators=[MinValueValidator(0)]
    )
    outstanding_balance_kes = models.DecimalField(
        max_digits=10,
        decimal_places=2,
        default=0,
        help_text="Positive = vendor owes money",
    )

    # Status
    is_active = models.BooleanField(default=True)
    is_verified = models.BooleanField(default=False)
    phone_verified = models.BooleanField(default=False)
    terms_accepted_at = models.DateTimeField(null=True, blank=True)

    class Meta:
        db_table = "vendors"
        ordering = ["business_name"]
        indexes = [
            models.Index(fields=["county", "is_active"]),
            models.Index(fields=["is_verified"]),
            models.Index(fields=["phone_number"]),
        ]

    def __str__(self):
        return f"{self.business_name} ({self.city})"

    @property
    def available_credit_kes(self):
        return self.credit_limit_kes - self.outstanding_balance_kes
