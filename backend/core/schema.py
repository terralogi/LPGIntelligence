"""Production GraphQL surface for portal authentication and memberships."""

import graphene
from graphene_django import DjangoObjectType
from graphql import GraphQLError

from core import auth
from core.constants import ROLE_LABELS
from core.models import UserMembership

from django.contrib.auth import get_user_model

User = get_user_model()


class MembershipType(DjangoObjectType):
    role = graphene.String(required=True)
    role_label = graphene.String()

    class Meta:
        model = UserMembership
        fields = ("id", "role", "organization", "is_demo")

    def resolve_role_label(root, info):
        return ROLE_LABELS.get(root.role, root.role)


class UserType(DjangoObjectType):
    name = graphene.String()
    initials = graphene.String()
    role_label = graphene.String()
    organization = graphene.String()
    is_demo = graphene.Boolean()
    memberships = graphene.List(MembershipType)

    class Meta:
        model = User
        fields = (
            "id",
            "username",
            "email",
            "first_name",
            "last_name",
            "is_staff",
            "is_active",
            "date_joined",
        )

    def resolve_name(root, info):
        return root.get_full_name() or root.get_username()

    def resolve_initials(root, info):
        return auth.initials_for(root.get_full_name() or root.get_username())

    def resolve_role_label(root, info):
        return auth.user_role_label(root)

    def resolve_organization(root, info):
        return auth.user_organization(root)

    def resolve_is_demo(root, info):
        return auth.is_demo_user(root)

    def resolve_memberships(root, info):
        return auth.membership_rows(root)


def _auth_error(exc: auth.AuthError) -> GraphQLError:
    return GraphQLError(str(exc))


class Login(graphene.Mutation):
    class Arguments:
        username = graphene.String(required=True)
        password = graphene.String(required=True)

    token = graphene.String(required=True)
    user = graphene.Field(UserType, required=True)

    @classmethod
    def mutate(cls, root, info, username, password):
        try:
            user = auth.authenticate_password(info.context, username, password)
        except auth.AuthError as exc:
            raise _auth_error(exc)
        return cls(token=auth.issue_token(user, info.context), user=user)


class GoogleAuth(graphene.Mutation):
    class Arguments:
        id_token = graphene.String(required=True)

    token = graphene.String(required=True)
    user = graphene.Field(UserType, required=True)

    @classmethod
    def mutate(cls, root, info, id_token):
        try:
            claims = auth.verify_google_credential(id_token)
            user = auth.get_or_create_google_user(claims)
        except auth.AuthError as exc:
            raise _auth_error(exc)
        return cls(token=auth.issue_token(user, info.context), user=user)


class Query(graphene.ObjectType):
    me = graphene.Field(UserType)
    realtime_token = graphene.String(
        description=(
            "Short-lived Supabase JWT for Realtime. Null when Realtime is "
            "unconfigured or the caller is anonymous."
        )
    )

    def resolve_me(root, info):
        user = info.context.user
        return user if user and user.is_authenticated else None

    def resolve_realtime_token(root, info):
        user = info.context.user
        if not user or not user.is_authenticated:
            return None
        try:
            return auth.issue_supabase_token(user)
        except auth.AuthError:
            return None


class Mutation(graphene.ObjectType):
    login = Login.Field()
    google_auth = GoogleAuth.Field()
