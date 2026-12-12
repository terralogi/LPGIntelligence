"""Demo-only accounts and seeding helpers.

This module is the single home for demo identities. Production authentication
lives in ``core.auth`` and never imports this module unless ``DEMO_MODE`` is
enabled. Demo users are marked with ``UserMembership.is_demo`` so they can be
audited and removed without touching real accounts.
"""

from __future__ import annotations

import json
from functools import lru_cache
from pathlib import Path
from typing import Any

from django.conf import settings
from django.contrib.auth import get_user_model
from django.db.models import Q

from core.auth import AuthError, initials_for, split_name
from core.constants import ROLE_ORDER
from core.models import UserMembership

User = get_user_model()

DEMO_ACCOUNTS_FILE = Path(__file__).with_name("demo_accounts.json")
E2E_EMAIL_DOMAIN = "e2e.lpgintel.test"


def demo_mode_enabled() -> bool:
    return bool(getattr(settings, "DEMO_MODE", False))


@lru_cache(maxsize=1)
def load_demo_accounts() -> tuple[dict[str, Any], ...]:
    """Read and validate the demo account fixture from disk."""
    with DEMO_ACCOUNTS_FILE.open(encoding="utf-8") as handle:
        accounts = json.load(handle)

    seen: set[str] = set()
    for account in accounts:
        key = account.get("key")
        if not key or key in seen:
            raise ValueError("Demo accounts must have unique non-empty keys.")
        seen.add(key)

        memberships = account.get("memberships") or []
        if not memberships:
            raise ValueError(f"Demo account {key} has no memberships.")
        for membership in memberships:
            if membership.get("role") not in ROLE_ORDER:
                raise ValueError(
                    f"Demo account {key} has unknown role {membership.get('role')!r}."
                )

    return tuple(accounts)


def demo_accounts() -> list[dict[str, Any]]:
    """Public card data for the sign-in screen; empty when demo mode is off."""
    if not demo_mode_enabled():
        return []
    return [
        {
            **account,
            "initials": initials_for(account["name"]),
            "memberships": [membership["role"] for membership in account["memberships"]],
        }
        for account in load_demo_accounts()
    ]


def get_demo_account(key: str) -> dict[str, Any] | None:
    return next(
        (account for account in load_demo_accounts() if account["key"] == key),
        None,
    )


def _apply_demo_password(user: User, created: bool) -> None:
    password = getattr(settings, "DEMO_PASSWORD", "")
    if password:
        if created or not user.check_password(password):
            user.set_password(password)
            user.save(update_fields=["password"])
    elif created or user.has_usable_password():
        # Demo sign-in is click-only unless an explicit DEV password is set.
        user.set_unusable_password()
        user.save(update_fields=["password"])


def _seed_demo_user(account: dict[str, Any]) -> User:
    first_name, last_name = split_name(account["name"])
    user, created = User.objects.get_or_create(
        username=account["key"],
        defaults={
            "email": account["email"],
            "first_name": first_name,
            "last_name": last_name,
            "is_active": True,
        },
    )

    if not created:
        user.email = account["email"]
        user.first_name = first_name
        user.last_name = last_name
        user.is_active = True
        user.save(update_fields=["email", "first_name", "last_name", "is_active"])

    _apply_demo_password(user, created)

    roles: list[str] = []
    for membership in account["memberships"]:
        role = membership["role"]
        UserMembership.objects.update_or_create(
            user=user,
            role=role,
            defaults={
                "organization": membership.get("organization", ""),
                "is_demo": True,
            },
        )
        roles.append(role)

    user.memberships.filter(is_demo=True).exclude(role__in=roles).delete()

    if "admin" in roles and not user.is_staff:
        user.is_staff = True
        user.save(update_fields=["is_staff"])

    return user


def seed_demo_accounts() -> list[User]:
    """Create/update every configured demo identity. Idempotent."""
    if not demo_mode_enabled():
        raise AuthError("Demo mode is disabled.")
    return [_seed_demo_user(account) for account in load_demo_accounts()]


def login_demo(account_key: str) -> User:
    if not demo_mode_enabled():
        raise AuthError("Demo sign-in is disabled.")
    account = get_demo_account(account_key)
    if account is None:
        raise AuthError("Unknown demo account.")
    return _seed_demo_user(account)


def _e2e_user_filter() -> Q:
    """Match test accounts without touching demo or real users."""
    domain = f"@{E2E_EMAIL_DOMAIN}"
    legacy = Q(username__endswith="@example.com") & (
        Q(username__startswith="e2e.") | Q(username__startswith="depot-")
    )
    return Q(username__endswith=domain) | Q(email__endswith=domain) | legacy


def cleanup_e2e_data() -> int:
    """Delete accounts created by browser tests, cascading their profiles.

    Legacy ``@example.com`` runs are included so old test rows are removed on
    the next cleanup. Demo accounts use a different reserved domain and are
    never matched.
    """
    if not demo_mode_enabled():
        raise AuthError("E2E cleanup is only available in demo mode.")

    users = User.objects.filter(_e2e_user_filter()).distinct()
    count = users.count()
    users.delete()
    return count
