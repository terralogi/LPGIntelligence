from django.contrib.auth.models import User
from django.db import models

from core.constants import ROLE_CHOICES


class TimestampedModel(models.Model):
    """Every model gets created_at and updated_at for free."""

    created_at = models.DateTimeField(auto_now_add=True)
    updated_at = models.DateTimeField(auto_now=True)

    class Meta:
        abstract = True


class UserMembership(TimestampedModel):
    """
    Portal role membership for a Django user.

    A user can hold multiple roles across organizations; the frontend only
    exposes the workspaces granted here. Demo accounts are flagged so the UI
    can label them clearly without special-casing usernames.
    """

    user = models.ForeignKey(
        User, on_delete=models.CASCADE, related_name="memberships"
    )
    role = models.CharField(max_length=32, choices=ROLE_CHOICES)
    organization = models.CharField(max_length=200, blank=True, default="")
    is_demo = models.BooleanField(default=False)

    class Meta:
        db_table = "user_memberships"
        ordering = ["user_id", "role"]
        constraints = [
            models.UniqueConstraint(
                fields=["user", "role"], name="unique_user_role_membership"
            )
        ]
        indexes = [
            models.Index(fields=["role"]),
            models.Index(fields=["is_demo"]),
        ]

    def __str__(self):
        return f"{self.user.get_username()} — {self.get_role_display()}"

class AuditLog(models.Model):
    """Privileged or account-changing action recorded for admin review."""

    actor = models.ForeignKey(
        User,
        on_delete=models.SET_NULL,
        null=True,
        blank=True,
        related_name="audit_logs",
    )
    action = models.CharField(max_length=200)
    target = models.CharField(max_length=200, blank=True, default="")
    created_at = models.DateTimeField(auto_now_add=True)

    class Meta:
        db_table = "audit_logs"
        ordering = ["-created_at"]
        indexes = [
            models.Index(fields=["created_at"]),
        ]

    def __str__(self):
        return f"{self.action} — {self.target}"
