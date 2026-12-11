"""Seed the canonical LPG cylinder catalogue used by public onboarding."""

from __future__ import annotations

from decimal import Decimal

from django.contrib.auth import get_user_model
from django.core.management.base import BaseCommand, CommandError
from django.db import transaction

from brands.models import Brand, BrandPrice

User = get_user_model()

CATALOGUE = [
    {
        "name": "Total Energies",
        "code": "TOTAL",
        "company_name": "Total Energies Kenya Ltd",
        "license_number": "CAT-TOTAL-001",
        "contact_person": "Total Energies",
        "email": "catalogue@lpgintel.local",
        "phone_number": "+254700000001",
        "headquarters_address": "Nairobi",
        "city": "Nairobi",
        "bcrm_compliance_score": 98,
        "prices": {
            "6kg": ("1900", "4500"),
            "13kg": ("3200", "6500"),
            "22kg": ("5400", "9500"),
            "48kg": ("11500", "18000"),
        },
    },
    {
        "name": "Rubis Energy",
        "code": "RUBIS",
        "company_name": "Rubis Energy Kenya Ltd",
        "license_number": "CAT-RUBIS-001",
        "contact_person": "Rubis Energy",
        "email": "catalogue@lpgintel.local",
        "phone_number": "+254700000002",
        "headquarters_address": "Nairobi",
        "city": "Nairobi",
        "bcrm_compliance_score": 96,
        "prices": {
            "6kg": ("1850", "4500"),
            "13kg": ("3150", "6500"),
            "22kg": ("5300", "9500"),
            "48kg": ("11200", "18000"),
        },
    },
    {
        "name": "Shell",
        "code": "SHELL",
        "company_name": "Vivo Energy Kenya Ltd",
        "license_number": "CAT-SHELL-001",
        "contact_person": "Shell",
        "email": "catalogue@lpgintel.local",
        "phone_number": "+254700000003",
        "headquarters_address": "Nairobi",
        "city": "Nairobi",
        "bcrm_compliance_score": 94,
        "prices": {
            "6kg": ("1950", "4500"),
            "13kg": ("3250", "6500"),
            "22kg": ("5500", "9500"),
            "48kg": ("11700", "18000"),
        },
    },
    {
        "name": "K-Gas",
        "code": "KGAS",
        "company_name": "K-Gas Ltd",
        "license_number": "CAT-KGAS-001",
        "contact_person": "K-Gas",
        "email": "catalogue@lpgintel.local",
        "phone_number": "+254700000004",
        "headquarters_address": "Nairobi",
        "city": "Nairobi",
        "bcrm_compliance_score": 91,
        "prices": {
            "6kg": ("1800", "4500"),
            "13kg": ("3050", "6500"),
            "22kg": ("5100", "9500"),
            "48kg": ("10900", "18000"),
        },
    },
    {
        "name": "ProGas",
        "code": "PROGAS",
        "company_name": "ProGas Kenya Ltd",
        "license_number": "CAT-PROGAS-001",
        "contact_person": "ProGas",
        "email": "catalogue@lpgintel.local",
        "phone_number": "+254700000005",
        "headquarters_address": "Nairobi",
        "city": "Nairobi",
        "bcrm_compliance_score": 88,
        "prices": {
            "6kg": ("1820", "4500"),
            "13kg": ("3100", "6500"),
            "22kg": ("5200", "9500"),
            "48kg": ("11000", "18000"),
        },
    },
    {
        "name": "Hashi Energy",
        "code": "HASHI",
        "company_name": "Hashi Energy Ltd",
        "license_number": "CAT-HASHI-001",
        "contact_person": "Hashi Energy",
        "email": "catalogue@lpgintel.local",
        "phone_number": "+254700000006",
        "headquarters_address": "Nairobi",
        "city": "Nairobi",
        "bcrm_compliance_score": 85,
        "prices": {
            "6kg": ("1780", "4500"),
            "13kg": ("3000", "6500"),
            "22kg": ("5000", "9500"),
            "48kg": ("10700", "18000"),
        },
    },
]


class Command(BaseCommand):
    help = "Create or update the canonical brand catalogue and prices."

    def add_arguments(self, parser):
        parser.add_argument(
            "--admin-username",
            help="Existing staff user recorded as the brand creator.",
        )

    @transaction.atomic
    def handle(self, *args, **options):
        admin_username = options.get("admin_username")
        if admin_username:
            try:
                creator = User.objects.get(username=admin_username, is_staff=True)
            except User.DoesNotExist as exc:
                raise CommandError(
                    f"Staff user {admin_username!r} not found."
                ) from exc
        else:
            creator, created = User.objects.get_or_create(
                username="catalogue",
                defaults={
                    "email": "catalogue@lpgintel.local",
                    "first_name": "Catalogue",
                    "is_active": False,
                },
            )
            if created:
                creator.set_unusable_password()
                creator.save(update_fields=["password"])

        brands_created = 0
        prices_created = 0
        for row in CATALOGUE:
            prices = row["prices"]
            brand_defaults = {
                key: value for key, value in row.items() if key != "prices"
            }
            brand, created = Brand.objects.update_or_create(
                code=row["code"],
                defaults={
                    **brand_defaults,
                    "created_by": creator,
                    "is_active": True,
                },
            )
            brands_created += int(created)
            for size, (refill, deposit) in prices.items():
                _, price_created = BrandPrice.objects.update_or_create(
                    brand=brand,
                    cylinder_size=size,
                    defaults={
                        "refill_price_kes": Decimal(refill),
                        "cylinder_deposit_kes": Decimal(deposit),
                    },
                )
                prices_created += int(price_created)

        self.stdout.write(
            self.style.SUCCESS(
                f"Catalogue ready: {len(CATALOGUE)} brands "
                f"({brands_created} new), {prices_created} new prices."
            )
        )
