"""Seed the demo identities used by the preview sign-in screen."""

from django.core.management.base import BaseCommand, CommandError

from core import demo


class Command(BaseCommand):
    help = "Create/update demo portal users and memberships (requires DEMO_MODE=True)."

    def handle(self, *args, **options):
        if not demo.demo_mode_enabled():
            raise CommandError("DEMO_MODE is disabled; refusing to seed demo accounts.")

        users = demo.seed_demo_accounts()
        for user in users:
            self.stdout.write(f"  {user.get_username()} — {user.get_full_name()}")
        self.stdout.write(
            self.style.SUCCESS(f"Seeded {len(users)} demo account(s).")
        )
