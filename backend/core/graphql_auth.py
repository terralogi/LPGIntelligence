"""GraphQL auth middleware that authenticates once per request.

`graphql_jwt` caches the authenticated user per GraphQL path. Sibling root
fields each re-authenticate, which turns a multi-field dashboard query into
dozens of repeated `auth_user` lookups. For a remote (Supabase) database that
is enough to exceed a Gunicorn worker timeout.

This subclass remembers that the request already resolved an authenticated
user and reuses `context.user` for the remaining fields.
"""

from graphql_jwt.middleware import JSONWebTokenMiddleware


class CachedJSONWebTokenMiddleware(JSONWebTokenMiddleware):
    def resolve(self, next, root, info, **kwargs):
        context = info.context
        if getattr(context, "_jwt_user_ready", False):
            return next(root, info, **kwargs)

        result = super().resolve(next, root, info, **kwargs)
        user = getattr(context, "user", None)
        if user is not None and getattr(user, "is_authenticated", False):
            context._jwt_user_ready = True
        return result
