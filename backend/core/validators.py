from django.core.validators import RegexValidator

phone_validator = RegexValidator(
    regex=r"^(\+254|0)[17]\d{8}$",
    message="Enter a valid Kenyan phone number (e.g. +254712345678 or 0712345678)",
)
