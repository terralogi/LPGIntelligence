"""Authentication and membership GraphQL tests."""

import pytest
from django.contrib.auth import get_user_model
from django.core.management import call_command

from core import demo
from core.models import UserMembership


@pytest.mark.django_db
class TestDemoAccounts:
    def test_demo_accounts_are_listed(self, execute_query):
        result = execute_query(
            "{ demoAccounts { key name roleLabel memberships } }"
        )
        assert result.errors is None
        accounts = result.data["demoAccounts"]
        assert len(accounts) == 6
        amina = next(account for account in accounts if account["key"] == "u-amina")
        assert amina["name"] == "Amina Mwangi"
        assert amina["memberships"] == ["brand-manager"]

    def test_demo_login_creates_user_and_memberships(self, execute_query):
        result = execute_query(
            """
            mutation {
                demoLogin(accountKey: "u-peter") {
                    token
                    user {
                        username
                        name
                        roleLabel
                        organization
                        isDemo
                        memberships { role organization isDemo }
                    }
                }
            }
            """
        )
        assert result.errors is None
        payload = result.data["demoLogin"]
        assert payload["token"]
        user = payload["user"]
        assert user["username"] == "u-peter"
        assert user["isDemo"] is True
        assert {row["role"] for row in user["memberships"]} == {
            "brand-manager",
            "distributor-manager",
        }
        assert UserMembership.objects.filter(is_demo=True).count() == 2

    def test_demo_fixture_uses_reserved_email_domains(self):
        for account in demo.load_demo_accounts():
            assert account["email"].endswith("@demo.lpgintel.test")

    def test_seed_demo_accounts_command_is_idempotent(self):
        call_command("seed_demo_accounts", verbosity=0)
        call_command("seed_demo_accounts", verbosity=0)
        assert UserMembership.objects.filter(is_demo=True).count() == 7

        keys = [account["key"] for account in demo.load_demo_accounts()]
        users = get_user_model().objects.filter(username__in=keys)
        assert users.count() == 6
        assert not any(user.has_usable_password() for user in users)

    def test_demo_mode_can_be_disabled(self, settings, execute_query):
        settings.DEMO_MODE = False
        listing = execute_query("{ demoAccounts { key } }")
        assert listing.errors is None
        assert listing.data["demoAccounts"] == []

        login = execute_query(
            'mutation { demoLogin(accountKey: "u-amina") { token } }'
        )
        assert login.errors is not None


@pytest.mark.django_db
class TestPasswordLogin:
    def test_login_with_username_and_password(self, execute_query, user):
        UserMembership.objects.create(
            user=user, role="admin", organization="LPGINTELLIGENCE"
        )
        result = execute_query(
            """
            mutation {
                login(username: "testuser", password: "testpass123") {
                    token
                    user { username roleLabel memberships { role } }
                }
            }
            """
        )
        assert result.errors is None
        payload = result.data["login"]
        assert payload["token"]
        assert payload["user"]["roleLabel"] == "Administrator"

    def test_login_rejects_bad_password(self, execute_query, user):
        result = execute_query(
            'mutation { login(username: "testuser", password: "wrong") { token } }'
        )
        assert result.errors is not None


@pytest.mark.django_db
class TestGoogleAuth:
    def test_google_auth_creates_user(self, monkeypatch, execute_query):
        monkeypatch.setattr(
            "core.auth.verify_google_credential",
            lambda credential: {
                "email": "new.person@example.com",
                "email_verified": True,
                "given_name": "New",
                "family_name": "Person",
            },
        )
        result = execute_query(
            """
            mutation {
                googleAuth(idToken: "fake") {
                    token
                    user { username email firstName lastName memberships { role } }
                }
            }
            """
        )
        assert result.errors is None
        user = result.data["googleAuth"]["user"]
        assert user["email"] == "new.person@example.com"
        assert user["firstName"] == "New"
        assert user["lastName"] == "Person"
        assert user["memberships"] == []

    def test_me_returns_memberships(self, execute_query, user):
        UserMembership.objects.create(
            user=user, role="brand-manager", organization="Rubis Energy"
        )
        result = execute_query("{ me { username roleLabel organization memberships { role } } }")
        assert result.errors is None
        assert result.data["me"]["roleLabel"] == "Brand Manager"
        assert result.data["me"]["memberships"] == [
            {"role": "brand-manager"}
        ]
