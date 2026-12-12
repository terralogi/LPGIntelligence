"""Authentication and membership GraphQL tests."""

import jwt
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

    def test_cleanup_e2e_data_deletes_only_test_accounts(
        self, settings, execute_query
    ):
        settings.DEMO_MODE = True
        User = get_user_model()
        User.objects.create_user(username="e2e.run@e2e.lpgintel.test")
        User.objects.create_user(username="depot-123@example.com")
        User.objects.create_user(username="real-user@example.com")

        result = execute_query("mutation { cleanupE2eData { deleted } }")

        assert result.errors is None
        assert result.data["cleanupE2eData"]["deleted"] == 2
        assert not User.objects.filter(
            username__in=[
                "e2e.run@e2e.lpgintel.test",
                "depot-123@example.com",
            ]
        ).exists()
        assert User.objects.filter(username="real-user@example.com").exists()


@pytest.mark.django_db
class TestAdminQueries:
    def test_admin_users_requires_admin(self, execute_query):
        result = execute_query("{ adminUsers { id username } }")
        assert result.errors is not None
        assert "Admin access required" in str(result.errors[0])

    def test_admin_users_returns_real_accounts(self, execute_query, user):
        user.is_staff = True
        user.save(update_fields=["is_staff"])
        get_user_model().objects.create_user(username="extra-account")

        result = execute_query("{ adminUsers { id username isStaff } }")

        assert result.errors is None
        usernames = {row["username"] for row in result.data["adminUsers"]}
        assert {"testuser", "extra-account"} <= usernames


@pytest.mark.django_db
class TestPasswordLogin:
    def test_login_with_username_and_password(self, execute_query, user):
        UserMembership.objects.create(
            user=user, role="admin", organization="LPGINTEL"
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


@pytest.mark.django_db
class TestRealtimeToken:
    def test_token_is_null_when_unconfigured(self, execute_query, settings):
        settings.SUPABASE_JWT_SECRET = ""
        result = execute_query("{ realtimeToken }")
        assert result.errors is None
        assert result.data["realtimeToken"] is None

    def test_token_carries_scoped_claims(self, execute_query, user, settings):
        from distributors.models import Distributor
        from vendors.models import Vendor

        settings.SUPABASE_JWT_SECRET = (
            "test-supabase-jwt-secret-with-at-least-32-bytes"
        )
        user.is_staff = True
        user.save(update_fields=["is_staff"])
        UserMembership.objects.create(
            user=user, role="admin", organization="LPGINTEL"
        )
        vendor = Vendor.objects.create(
            user=user, business_name="Test Shop", phone_number="+254712345678"
        )
        distributor = Distributor.objects.create(
            user=user,
            business_name="Test Haulage",
            registration_number="REG-1",
            license_number="LIC-1",
            email="ops@example.com",
            phone_number="+254712345678",
            warehouse_address="Industrial Area",
            city="Nairobi",
            county="Nairobi",
            fleet_size=2,
            warehouse_capacity=500,
        )

        result = execute_query("{ realtimeToken }")
        assert result.errors is None

        claims = jwt.decode(
            result.data["realtimeToken"],
            settings.SUPABASE_JWT_SECRET,
            algorithms=["HS256"],
            audience="authenticated",
        )
        assert claims["sub"] == str(user.pk)
        assert claims["role"] == "authenticated"
        assert claims["is_staff"] is True
        assert claims["app_roles"] == ["admin"]
        assert claims["vendor_id"] == str(vendor.pk)
        assert claims["distributor_id"] == str(distributor.pk)
        assert claims["exp"] > claims["iat"]

    def test_token_is_null_for_anonymous(self, graphql_request):
        from lpgdel.schema import schema

        result = schema.execute(
            "{ realtimeToken }", context_value=graphql_request
        )
        assert result.errors is None
        assert result.data["realtimeToken"] is None


@pytest.mark.django_db
class TestSeedCatalogue:
    def test_seed_catalogue_is_idempotent(self):
        from brands.models import Brand, BrandPrice

        call_command("seed_catalogue", verbosity=0)
        call_command("seed_catalogue", verbosity=0)

        assert Brand.objects.count() == 6
        assert BrandPrice.objects.count() == 24
        assert Brand.objects.filter(is_active=True).count() == 6
        assert BrandPrice.objects.filter(refill_price_kes__gt=0).count() == 24


@pytest.mark.django_db
class TestGraphQLAuthPerformance:
    def test_multi_root_query_authenticates_once(self):
        import json

        from django.db import connection
        from django.test import Client
        from django.test.utils import CaptureQueriesContext
        from graphql_jwt.shortcuts import get_token

        user = get_user_model().objects.create_user(
            username="perf-auth", password="testpass123"
        )
        token = get_token(user)
        client = Client()

        with CaptureQueriesContext(connection) as queries:
            response = client.post(
                "/graphql/",
                data=json.dumps(
                    {"query": "{ me { id } myVendor { id } allBrands { id } }"}
                ),
                content_type="application/json",
                HTTP_AUTHORIZATION=f"JWT {token}",
            )

        assert response.status_code == 200
        assert response.json().get("errors") is None
        auth_queries = [
            query for query in queries.captured_queries
            if "auth_user" in query["sql"]
        ]
        assert len(auth_queries) == 1
