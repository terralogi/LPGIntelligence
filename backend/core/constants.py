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


# ── Portal roles ──────────────────────────────────────────────────
# Keep these values in sync with frontend/src/lib/workspaces.ts.

ROLE_CHOICES = [
    ("brand-manager", "Brand Manager"),
    ("distributor-manager", "Distributor Manager"),
    ("plant-operator", "Plant Operator"),
    ("epra-regulator", "EPRA Regulator"),
    ("admin", "Administrator"),
]

ROLE_LABELS = dict(ROLE_CHOICES)
ROLE_ORDER = [role for role, _ in ROLE_CHOICES]
