"""
Shared pytest fixtures for the LPGDel test suite.
"""

import pytest
from django.test import RequestFactory
from graphene_django.utils.testing import graphql_query

from core.dataloaders import DataLoaderRegistry


@pytest.fixture
def rf():
    return RequestFactory()


@pytest.fixture
def graphql_request(rf, db):
    """A fake request with DataLoader registry attached (anonymous)."""
    from django.contrib.auth.models import AnonymousUser

    request = rf.post("/graphql/")
    request.user = AnonymousUser()
    request.loaders = DataLoaderRegistry()
    return request


@pytest.fixture
def auth_graphql_request(rf, db, user):
    """A fake request with DataLoader registry + authenticated user."""
    request = rf.post("/graphql/")
    request.user = user
    request.loaders = DataLoaderRegistry()
    return request


@pytest.fixture
def user(db):
    from django.contrib.auth.models import User
    return User.objects.create_user(
        username="testuser", password="testpass123", email="test@lpgdel.co.ke"
    )


@pytest.fixture
def execute_query(auth_graphql_request):
    """Helper to execute a graphql query string against the schema."""
    from lpgdel.schema import schema

    def _execute(query, variables=None):
        result = schema.execute(
            query,
            variables=variables,
            context_value=auth_graphql_request,
        )
        return result

    return _execute
