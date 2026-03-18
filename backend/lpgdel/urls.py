from django.contrib import admin
from django.urls import path
from django.conf import settings
from django.conf.urls.static import static
from django.views.decorators.csrf import csrf_exempt
from graphene_django.views import GraphQLView

# CSRF is exempt for the GraphQL endpoint because authentication is handled
# exclusively via JWT tokens in the Authorization header (not session cookies).
# If session/cookie-based auth is ever added, this must be revisited.
_graphql_view = GraphQLView.as_view(graphiql=settings.GRAPHIQL)
if not settings.SESSION_ENGINE == 'django.contrib.sessions.backends.db' or not getattr(settings, 'GRAPHQL_USE_SESSION_AUTH', False):
    _graphql_view = csrf_exempt(_graphql_view)

urlpatterns = [
    path("admin/", admin.site.urls),
    path("graphql/", _graphql_view),
]

if settings.DEBUG:
    urlpatterns += static(settings.MEDIA_URL, document_root=settings.MEDIA_ROOT)
    urlpatterns += static(settings.STATIC_URL, document_root=settings.STATIC_ROOT)
