import graphene
from graphene_django import DjangoObjectType

from .models import Notification


class NotificationType(DjangoObjectType):
    class Meta:
        model = Notification
        fields = "__all__"


class Query(graphene.ObjectType):
    notifications = graphene.List(
        NotificationType,
        unread_only=graphene.Boolean(default_value=False),
        severity=graphene.String(),
        limit=graphene.Int(default_value=20),
    )

    def resolve_notifications(root, info, unread_only=False, severity=None, limit=20):
        qs = Notification.objects.all()
        if unread_only:
            qs = qs.filter(is_read=False)
        if severity:
            qs = qs.filter(severity=severity)
        return qs[:limit]


def _require_auth(info):
    user = info.context.user
    if not user or not user.is_authenticated:
        raise PermissionError("Authentication required.")
    return user


class MarkNotificationRead(graphene.Mutation):
    """Mark a notification as read (dashboard bell)."""

    class Arguments:
        notification_id = graphene.ID(required=True)

    notification = graphene.Field(NotificationType)
    ok = graphene.Boolean()

    def mutate(root, info, notification_id):
        _require_auth(info)
        note = Notification.objects.get(pk=notification_id)
        note.is_read = True
        note.save(update_fields=["is_read", "updated_at"])
        return MarkNotificationRead(notification=note, ok=True)


class Mutation(graphene.ObjectType):
    mark_notification_read = MarkNotificationRead.Field()
