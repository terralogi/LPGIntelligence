"""Tests for Notification model and GraphQL operations."""

import pytest

from notifications.models import Notification


@pytest.mark.django_db
class TestNotificationModel:
    def test_defaults_unread(self):
        note = Notification.objects.create(title="Test", body="hello")
        assert note.is_read is False
        assert note.severity == "info"
        assert str(note) == "[info] Test"


@pytest.mark.django_db
class TestNotificationQueries:
    def test_unread_only_filter(self, execute_query):
        Notification.objects.create(title="Unread", severity="warning")
        read = Notification.objects.create(title="Read")
        read.is_read = True
        read.save()

        result = execute_query(
            "{ notifications(unreadOnly: true) { title isRead } }"
        )
        assert result.errors is None
        assert result.data["notifications"] == [
            {"title": "Unread", "isRead": False}
        ]

    def test_mark_read_mutation(self, execute_query):
        note = Notification.objects.create(title="Needs action")
        result = execute_query(
            f'mutation {{ markNotificationRead(notificationId: "{note.pk}") '
            "{ ok notification { isRead } } }",
        )
        assert result.errors is None
        assert result.data["markNotificationRead"]["ok"] is True
        assert result.data["markNotificationRead"]["notification"]["isRead"] is True
        note.refresh_from_db()
        assert note.is_read is True

    def test_mark_read_requires_auth(self, graphql_request):
        from django.contrib.auth.models import AnonymousUser

        from lpgdel.schema import schema

        graphql_request.user = AnonymousUser()
        note = Notification.objects.create(title="Needs auth")
        result = schema.execute(
            f'mutation {{ markNotificationRead(notificationId: "{note.pk}") {{ ok }} }}',
            context_value=graphql_request,  # anonymous
        )
        assert result.errors is not None
