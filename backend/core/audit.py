from django.contrib.auth.models import User

from core.models import AuditLog


def record_audit(actor: User | None, action: str, target: str = "") -> None:
    AuditLog.objects.create(actor=actor, action=action, target=target)
