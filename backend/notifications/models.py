from django.db import models

from core.models import TimestampedModel


class Notification(TimestampedModel):
    """
    An ops alert for the dashboard.

    Written by the Supabase `daily-digest` Edge Function (service role)
    and by Django code paths that need to page a human. Read by the
    dashboard via GraphQL; realtime fan-out is handled by Supabase
    Realtime on this table (see supabase/migrations/001_realtime.sql).
    """

    SEVERITY_CHOICES = [
        ("info", "Info"),
        ("warning", "Warning"),
        ("critical", "Critical"),
    ]

    severity = models.CharField(
        max_length=10, choices=SEVERITY_CHOICES, default="info"
    )
    title = models.CharField(max_length=200)
    body = models.TextField(blank=True, default="")
    # Dashboard deep-link, e.g. "/cylinders" or "/orders?status=pending"
    link_url = models.CharField(max_length=200, blank=True, default="")
    is_read = models.BooleanField(default=False)

    class Meta:
        db_table = "notifications"
        ordering = ["-created_at"]
        indexes = [
            models.Index(fields=["is_read", "-created_at"]),
            models.Index(fields=["severity"]),
        ]

    def __str__(self):
        return f"[{self.severity}] {self.title}"
