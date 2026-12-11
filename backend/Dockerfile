FROM python:3.12-slim

ENV PYTHONDONTWRITEBYTECODE=1 \
    PYTHONUNBUFFERED=1

WORKDIR /app

# System deps for psycopg2
RUN apt-get update && \
    apt-get install -y --no-install-recommends gcc libpq-dev && \
    rm -rf /var/lib/apt/lists/*

COPY requirements.txt .
RUN pip install --no-cache-dir -r requirements.txt

COPY . .

# Create required directories
RUN mkdir -p /app/logs /app/static /app/staticfiles /app/media

EXPOSE 8000

# collectstatic runs at container start (not build time) so required env vars
# like SECRET_KEY are guaranteed to be present.
CMD ["sh", "-c", "python manage.py collectstatic --noinput && gunicorn lpgdel.wsgi:application --bind 0.0.0.0:8000 --workers 3 --timeout 60 --graceful-timeout 30"]
