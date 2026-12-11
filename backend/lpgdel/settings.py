"""
Django settings for LPGDel project.

East African LPG Distribution Coordination Platform
Multi-sided logistics platform with GraphQL backend architecture.
"""

import os
from datetime import timedelta
from pathlib import Path

from django.core.exceptions import ImproperlyConfigured

import dj_database_url
from decouple import config

# Build paths inside the project like this: BASE_DIR / 'subdir'.
BASE_DIR = Path(__file__).resolve().parent.parent

# SECURITY WARNING: keep the secret key used in production secret!
SECRET_KEY = config(
    "SECRET_KEY",
    default="django-insecure-yi3mykiutts_$lg$5wn8^)+z40nn3fhe_m6%q(6j=ic-_&a1+e",
)

# SECURITY WARNING: don't run with debug turned on in production!
DEBUG = config("DEBUG", default=True, cast=bool)

ALLOWED_HOSTS = config(
    "ALLOWED_HOSTS",
    default="localhost,127.0.0.1,10.0.2.2",
    cast=lambda v: [s.strip() for s in v.split(",")],
)

# Application definition
DJANGO_APPS = [
    "django.contrib.admin",
    "django.contrib.auth",
    "django.contrib.contenttypes",
    "django.contrib.sessions",
    "django.contrib.messages",
    "django.contrib.staticfiles",
]

THIRD_PARTY_APPS = [
    "graphene_django",
    "corsheaders",
    "django_extensions",
]

PROJECT_APPS = [
    "core.apps.CoreConfig",
    "notifications.apps.NotificationsConfig",
    "brands.apps.BrandsConfig",
    "plants.apps.PlantsConfig",
    "distributors.apps.DistributorsConfig",
    "vendors.apps.VendorsConfig",
    "cylinders.apps.CylindersConfig",
    "orders.apps.OrdersConfig",
    "payments.apps.PaymentsConfig",
    "routing.apps.RoutingConfig",
]

INSTALLED_APPS = DJANGO_APPS + THIRD_PARTY_APPS + PROJECT_APPS

MIDDLEWARE = [
    "corsheaders.middleware.CorsMiddleware",
    "django.middleware.security.SecurityMiddleware",
    "whitenoise.middleware.WhiteNoiseMiddleware",
    "django.contrib.sessions.middleware.SessionMiddleware",
    "django.middleware.common.CommonMiddleware",
    "django.middleware.csrf.CsrfViewMiddleware",
    "django.contrib.auth.middleware.AuthenticationMiddleware",
    "django.contrib.messages.middleware.MessageMiddleware",
    "django.middleware.clickjacking.XFrameOptionsMiddleware",
    "core.middleware.DataLoaderMiddleware",
]

ROOT_URLCONF = "lpgdel.urls"

TEMPLATES = [
    {
        "BACKEND": "django.template.backends.django.DjangoTemplates",
        "DIRS": [BASE_DIR / "templates"],
        "APP_DIRS": True,
        "OPTIONS": {
            "context_processors": [
                "django.template.context_processors.request",
                "django.contrib.auth.context_processors.auth",
                "django.contrib.messages.context_processors.messages",
            ],
        },
    },
]

WSGI_APPLICATION = "lpgdel.wsgi.application"

# Database Configuration
# Primary: Supabase Postgres via DATABASE_URL, e.g.
#   postgresql://postgres.<ref>:<password>@aws-0-<region>.pooler.supabase.com:6543/postgres?sslmode=require
# (port 6543 = Supavisor pooled, 5432 = direct). Falls back to discrete
# DB_* vars (local Postgres) and finally local SQLite for zero-config dev.
DATABASES = {}
_SUPABASE_DB_URL = config("DATABASE_URL", default="")

if _SUPABASE_DB_URL:
    # SSL is negotiated from the URL itself (?sslmode=require on Supabase
    # hosted/pooled URLs). Local `supabase start` URLs have no sslmode → plain.
    _db = dj_database_url.parse(_SUPABASE_DB_URL, conn_max_age=60)
    # Recycle stale pooled connections and fail fast on network problems
    # instead of holding a gunicorn worker until it is SIGKILLed.
    _db["CONN_HEALTH_CHECKS"] = True
    _db.setdefault("OPTIONS", {})
    _db["OPTIONS"].setdefault("connect_timeout", 10)
    DATABASES = {"default": _db}
else:
    DATABASES = {
        "default": {
            "ENGINE": config("DB_ENGINE", default="django.db.backends.sqlite3"),
            "NAME": config("DB_NAME", default=BASE_DIR / "db.sqlite3"),
            "USER": config("DB_USER", default=""),
            "PASSWORD": config("DB_PASSWORD", default=""),
            "HOST": config("DB_HOST", default=""),
            "PORT": config("DB_PORT", default=""),
            "OPTIONS": {},
        }
    }

# Cache Configuration
# Local-memory cache is sufficient: no Redis/Celery in this architecture.
# (Background work moved to Supabase: pg_cron / Edge Functions / webhooks.)
CACHES = {
    "default": {
        "BACKEND": "django.core.cache.backends.locmem.LocMemCache",
    }
}

# Session Configuration
SESSION_ENGINE = "django.contrib.sessions.backends.db"

# Authentication backends – JWT backend is required for graphql_jwt to resolve users
AUTHENTICATION_BACKENDS = [
    "graphql_jwt.backends.JSONWebTokenBackend",
    "django.contrib.auth.backends.ModelBackend",
]

# Password validation
# https://docs.djangoproject.com/en/6.0/ref/settings/#auth-password-validators
AUTH_PASSWORD_VALIDATORS = [
    {
        "NAME": "django.contrib.auth.password_validation.UserAttributeSimilarityValidator",
    },
    {
        "NAME": "django.contrib.auth.password_validation.MinimumLengthValidator",
    },
    {
        "NAME": "django.contrib.auth.password_validation.CommonPasswordValidator",
    },
    {
        "NAME": "django.contrib.auth.password_validation.NumericPasswordValidator",
    },
]

# Internationalization
# East Africa timezone and localization settings
LANGUAGE_CODE = "en-us"
TIME_ZONE = "Africa/Nairobi"  # East Africa Time (EAT)
USE_I18N = True
USE_TZ = True

# Static files (CSS, JavaScript, Images)
STATIC_URL = "/static/"
STATIC_ROOT = BASE_DIR / "staticfiles"
STATICFILES_DIRS = [BASE_DIR / "static"]

# Media files (User uploads)
MEDIA_URL = "/media/"
MEDIA_ROOT = BASE_DIR / "media"

# Supabase Storage (S3-compatible) for production media/uploads.
# Leave the credentials blank locally to keep FileSystemStorage.
SUPABASE_STORAGE_BUCKET = config("SUPABASE_STORAGE_BUCKET", default="")
SUPABASE_STORAGE_S3_ENDPOINT = config("SUPABASE_STORAGE_S3_ENDPOINT", default="")
SUPABASE_STORAGE_ACCESS_KEY_ID = config("SUPABASE_STORAGE_ACCESS_KEY_ID", default="")
SUPABASE_STORAGE_SECRET_ACCESS_KEY = config("SUPABASE_STORAGE_SECRET_ACCESS_KEY", default="")
SUPABASE_STORAGE_REGION = config("SUPABASE_STORAGE_REGION", default="us-east-1")
SUPABASE_STORAGE_QUERYSTRING_AUTH = config(
    "SUPABASE_STORAGE_QUERYSTRING_AUTH", default=True, cast=bool
)

_SUPABASE_STORAGE_READY = all(
    [
        SUPABASE_STORAGE_BUCKET,
        SUPABASE_STORAGE_S3_ENDPOINT,
        SUPABASE_STORAGE_ACCESS_KEY_ID,
        SUPABASE_STORAGE_SECRET_ACCESS_KEY,
    ]
)

if not DEBUG and not _SUPABASE_STORAGE_READY:
    raise ImproperlyConfigured(
        "Supabase Storage is required in production. Set "
        "SUPABASE_STORAGE_BUCKET, SUPABASE_STORAGE_S3_ENDPOINT, "
        "SUPABASE_STORAGE_ACCESS_KEY_ID and "
        "SUPABASE_STORAGE_SECRET_ACCESS_KEY."
    )

STORAGES = {
    "staticfiles": {
        "BACKEND": (
            "django.contrib.staticfiles.storage.StaticFilesStorage"
            if DEBUG
            else "whitenoise.storage.CompressedManifestStaticFilesStorage"
        )
    },
}

if _SUPABASE_STORAGE_READY:
    STORAGES["default"] = {
        "BACKEND": "storages.backends.s3.S3Storage",
        "OPTIONS": {
            "access_key": SUPABASE_STORAGE_ACCESS_KEY_ID,
            "secret_key": SUPABASE_STORAGE_SECRET_ACCESS_KEY,
            "bucket_name": SUPABASE_STORAGE_BUCKET,
            "endpoint_url": SUPABASE_STORAGE_S3_ENDPOINT,
            "region_name": SUPABASE_STORAGE_REGION,
            "addressing_style": "path",
            "signature_version": "s3v4",
            "querystring_auth": SUPABASE_STORAGE_QUERYSTRING_AUTH,
            "file_overwrite": False,
            "default_acl": None,
        },
    }
else:
    STORAGES["default"] = {
        "BACKEND": "django.core.files.storage.FileSystemStorage",
    }

# Default primary key field type
DEFAULT_AUTO_FIELD = "django.db.models.BigAutoField"

# GraphQL Configuration
GRAPHENE = {
    "SCHEMA": "lpgdel.schema.schema",
    "MIDDLEWARE": [
        "core.graphql_auth.CachedJSONWebTokenMiddleware",
    ],
}

# GraphQL JWT Configuration
GRAPHQL_JWT = {
    "JWT_ALLOW_ARGUMENT": True,
    "JWT_ARGUMENT_NAME": "token",
    "JWT_VERIFY_EXPIRATION": True,
    "JWT_EXPIRATION_DELTA": timedelta(
        seconds=config("JWT_EXPIRATION_DELTA", default=3600, cast=int)
    ),
    "JWT_REFRESH_EXPIRATION_DELTA": timedelta(
        seconds=config("JWT_REFRESH_EXPIRATION_DELTA", default=604800, cast=int)
    ),
}

# Supabase Realtime JWT bridge.
# Django signs short-lived Supabase tokens (HS256) that carry the RLS claims
# the `001_realtime.sql` policies check: vendor_id, distributor_id, is_staff
# and app_roles. Use the project's JWT secret (Dashboard → Project Settings →
# API → JWT Secret). Leave blank to disable Realtime; the frontend then keeps
# working without live updates.
SUPABASE_JWT_SECRET = config("SUPABASE_JWT_SECRET", default="")
SUPABASE_REALTIME_TOKEN_TTL = config(
    "SUPABASE_REALTIME_TOKEN_TTL", default=3600, cast=int
)

# Portal authentication
# Demo mode exposes the demo account chooser and demoLogin mutation. Turn this
# off in production; real users sign in with Google or username/password.
DEMO_MODE = config("DEMO_MODE", default=DEBUG, cast=bool)
# Optional only; demo sign-in is click-based. Set a dev-only password here
# to enable username/email + password login for seeded demo accounts.
DEMO_PASSWORD = config("DEMO_PASSWORD", default="")

# Google Identity Services client IDs (comma-separated for web/iOS/Android).
GOOGLE_OAUTH_CLIENT_IDS = config(
    "GOOGLE_OAUTH_CLIENT_IDS",
    default=config("GOOGLE_OAUTH_CLIENT_ID", default=""),
    cast=lambda v: [s.strip() for s in v.split(",") if s.strip()],
)
# Optional first-time membership for Google users. When empty, an admin must
# assign a role in Django admin before the user can open a workspace.
GOOGLE_DEFAULT_ROLE = config("GOOGLE_DEFAULT_ROLE", default="")
GOOGLE_DEFAULT_ORGANIZATION = config("GOOGLE_DEFAULT_ORGANIZATION", default="")

# Background tasks: none in-process. Supabase provides pg_cron (scheduled SQL),
# Edge Functions (webhooks/queue workers) and Realtime for event fan-out.

# CORS Configuration (for frontend/mobile apps)
CORS_ALLOWED_ORIGINS = config(
    "CORS_ALLOWED_ORIGINS",
    default="http://localhost:3000,http://127.0.0.1:3000",
    cast=lambda v: [s.strip() for s in v.split(",")],
)
CORS_ALLOW_CREDENTIALS = True

# GraphiQL Configuration (GraphQL IDE)
GRAPHIQL = config("GRAPHIQL", default=DEBUG, cast=bool)

# Security Settings
SECURE_BROWSER_XSS_FILTER = True
SECURE_CONTENT_TYPE_NOSNIFF = True
X_FRAME_OPTIONS = "DENY"

# Logging Configuration
LOGGING = {
    "version": 1,
    "disable_existing_loggers": False,
    "formatters": {
        "verbose": {
            "format": "{levelname} {asctime} {module} {process:d} {thread:d} {message}",
            "style": "{",
        },
        "simple": {
            "format": "{levelname} {message}",
            "style": "{",
        },
    },
    "handlers": {
        "console": {
            "level": "INFO",
            "class": "logging.StreamHandler",
            "formatter": "simple",
        },
    },
    "root": {
        "handlers": ["console"],
        "level": "INFO",
    },
    "loggers": {
        "django": {
            "handlers": ["console"],
            "level": "INFO",
            "propagate": False,
        },
        "graphql": {
            "handlers": ["console"],
            "level": "INFO",
            "propagate": False,
        },
    },
}
