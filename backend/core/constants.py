"""
Single source of truth for cylinder size choices.

Import from here everywhere — never duplicate these lists.
"""

CYLINDER_SIZE_CHOICES = [
    ("6kg", "6 kg"),
    ("13kg", "13 kg"),
    ("22kg", "22.5 kg"),
    ("48kg", "48 kg"),
]

CYLINDER_SIZES = [size for size, _ in CYLINDER_SIZE_CHOICES]
