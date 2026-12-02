"""
Notifications App Configuration
Ops alerts written by Supabase Edge Functions (daily-digest) and read
by the dashboard over GraphQL. No Celery required.
"""

from django.apps import AppConfig


class NotificationsConfig(AppConfig):
    default_auto_field = 'django.db.models.BigAutoField'
    name = 'notifications'
    verbose_name = 'Notifications'
