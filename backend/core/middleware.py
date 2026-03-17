"""
Django middleware that attaches a fresh DataLoaderRegistry to every request.

The GraphQL view (graphene-django) passes `request` as `info.context`,
so resolvers access loaders via `info.context.loaders`.
"""

from core.dataloaders import DataLoaderRegistry


class DataLoaderMiddleware:
    def __init__(self, get_response):
        self.get_response = get_response

    def __call__(self, request):
        request.loaders = DataLoaderRegistry()
        return self.get_response(request)
