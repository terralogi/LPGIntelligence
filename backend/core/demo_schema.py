"""GraphQL surface that exists only when DEMO_MODE is enabled."""

import graphene
from graphql import GraphQLError

from core import auth, demo
from core.schema import UserType


class DemoAccountType(graphene.ObjectType):
    key = graphene.String(required=True)
    name = graphene.String(required=True)
    email = graphene.String(required=True)
    initials = graphene.String(required=True)
    role_label = graphene.String(required=True)
    organization = graphene.String(required=True)
    memberships = graphene.List(graphene.String, required=True)


class DemoLogin(graphene.Mutation):
    class Arguments:
        account_key = graphene.String(required=True)

    token = graphene.String(required=True)
    user = graphene.Field(UserType, required=True)

    @classmethod
    def mutate(cls, root, info, account_key):
        try:
            user = demo.login_demo(account_key)
        except auth.AuthError as exc:
            raise GraphQLError(str(exc))
        return cls(token=auth.issue_token(user, info.context), user=user)


class Query(graphene.ObjectType):
    demo_accounts = graphene.List(DemoAccountType, required=True)

    def resolve_demo_accounts(root, info):
        return demo.demo_accounts()


class Mutation(graphene.ObjectType):
    demo_login = DemoLogin.Field()
