"""Production authentication helpers: JWT issuance and Google sign-in."""

from __future__ import annotations

import logging
import time
from typing import Any

import jwt
from django.conf import settings
from django.contrib.auth import get_user_model
from graphql_jwt.shortcuts import get_token, get_user_by_token

from core.constants import ROLE_LABELS, ROLE_ORDER
from core.models import UserMembership

logger = logging.getLogger(__name__)

User = get_user_model()

class AuthError(Exception):
    """Authentication failure with a message safe to return to the client."""


def split_name(name: str) -> tuple[str, str]:
    parts = name.strip().split(" ", 1)
    return parts[0], parts[1] if len(parts) > 1 else ""


def initials_for(name: str) -> str:
    parts = [part for part in name.split() if part]
    if not parts:
        return "?"
    if len(parts) == 1:
        return parts[0][:2].upper()
    return (parts[0][0] + parts[-1][0]).upper()


def authenticate_password(request, username: str, password: str):
    from django.contrib.auth import authenticate

    identifier = username.strip()
    if not User.objects.filter(username=identifier).exists():
        match = User.objects.filter(email__iexact=identifier).first()
        if match is not None:
            identifier = match.get_username()

    user = authenticate(request=request, username=identifier, password=password)
    if user is None or not user.is_active:
        raise AuthError("Invalid username or password.")
    return user


def _google_client_ids() -> list[str]:
    ids = getattr(settings, "GOOGLE_OAUTH_CLIENT_IDS", None)
    if ids:
        return [client_id for client_id in ids if client_id]
    legacy = getattr(settings, "GOOGLE_OAUTH_CLIENT_ID", "")
    return [legacy] if legacy else []


def verify_google_credential(credential: str) -> dict[str, Any]:
    """Verify a Google Identity Services ID token and return its claims."""
    client_ids = _google_client_ids()
    if not client_ids:
        raise AuthError("Google sign-in is not configured on the server.")
    if not credential:
        raise AuthError("Missing Google credential.")

    from google.auth.transport import requests as google_requests
    from google.oauth2 import id_token

    request = google_requests.Request()
    claims = None
    last_error: Exception | None = None
    for client_id in client_ids:
        try:
            claims = id_token.verify_oauth2_token(
                credential, request, client_id, clock_skew_in_seconds=10
            )
            break
        except ValueError as exc:  # wrong audience, expired, malformed
            last_error = exc

    if claims is None:
        logger.info("Google credential rejected: %s", last_error)
        raise AuthError("Google credential could not be verified.")

    if not claims.get("email"):
        raise AuthError("Google account did not include an email address.")
    if claims.get("email_verified") is False:
        raise AuthError("Google email address is not verified.")
    return claims


def get_or_create_google_user(claims: dict[str, Any]) -> User:
    email = str(claims["email"]).strip().lower()
    user = User.objects.filter(email__iexact=email).first()
    if user is None:
        user, _ = User.objects.get_or_create(
            username=email,
            defaults={
                "email": email,
                "first_name": claims.get("given_name", ""),
                "last_name": claims.get("family_name", ""),
            },
        )

    if not user.is_active:
        raise AuthError("This account is disabled.")

    changed = []
    if not user.email:
        user.email = email
        changed.append("email")
    if not user.first_name and claims.get("given_name"):
        user.first_name = claims["given_name"]
        changed.append("first_name")
    if not user.last_name and claims.get("family_name"):
        user.last_name = claims["family_name"]
        changed.append("last_name")
    if changed:
        user.save(update_fields=changed)

    default_role = getattr(settings, "GOOGLE_DEFAULT_ROLE", "")
    if default_role and not user.memberships.exists():
        UserMembership.objects.create(
            user=user,
            role=default_role,
            organization=getattr(settings, "GOOGLE_DEFAULT_ORGANIZATION", ""),
        )

    return user


def membership_rows(user: User):
    return user.memberships.order_by("id")


def user_roles(user: User) -> list[str]:
    roles = set(user.memberships.values_list("role", flat=True))
    return [role for role in ROLE_ORDER if role in roles]


def user_role_label(user: User) -> str:
    roles = user_roles(user)
    if not roles:
        return ""
    return ROLE_LABELS.get(roles[0], roles[0])


def user_organization(user: User) -> str:
    membership = user.memberships.order_by("id").first()
    return membership.organization if membership else ""


def is_demo_user(user: User) -> bool:
    return user.memberships.filter(is_demo=True).exists()


def supabase_realtime_claims(user: User) -> dict[str, Any]:
    """Supabase JWT claims consumed by the scoped Realtime RLS policies.

    Mirrors `supabase/migrations/001_realtime.sql`: the Postgres role is
    `authenticated`, and tenant scope comes from `vendor_id`,
    `distributor_id`, `is_staff` and `app_roles`.
    """
    from distributors.models import Distributor
    from vendors.models import Vendor

    vendor_id = (
        Vendor.objects.filter(user=user).values_list("id", flat=True).first()
    )
    distributor_id = (
        Distributor.objects.filter(user=user).values_list("id", flat=True).first()
    )

    return {
        "sub": str(user.pk),
        "role": "authenticated",
        "aud": "authenticated",
        "email": user.email or "",
        "vendor_id": str(vendor_id) if vendor_id is not None else None,
        "distributor_id": (
            str(distributor_id) if distributor_id is not None else None
        ),
        "is_staff": bool(user.is_staff),
        "app_roles": user_roles(user),
    }


def issue_supabase_token(user: User) -> str:
    """Sign a short-lived Supabase JWT for Realtime subscriptions."""
    secret = getattr(settings, "SUPABASE_JWT_SECRET", "")
    if not secret:
        raise AuthError("Realtime is not configured.")

    issued_at = int(time.time())
    ttl = int(getattr(settings, "SUPABASE_REALTIME_TOKEN_TTL", 3600))
    payload = supabase_realtime_claims(user)
    payload.update({"iat": issued_at, "exp": issued_at + ttl})
    return jwt.encode(payload, secret, algorithm="HS256")


def issue_token(user: User, context=None) -> str:
    return get_token(user, context, roles=user_roles(user))


def user_from_token(token: str, context=None):
    try:
        return get_user_by_token(token, context)
    except Exception:  # noqa: BLE001 - invalid tokens are unauthenticated
        return None
