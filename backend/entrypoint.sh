#!/bin/sh
set -e

# Wait for Postgres
/wait-for-postgres.sh db


# Migrate DB
python manage.py migrate --noinput

# Load initial data ONLY if LOAD_INITIAL_DATA env var is set to true
# This prevents overwriting production data on every deploy
if [ "${LOAD_INITIAL_DATA:-false}" = "true" ] && [ -f "local_data.json" ]; then
    echo "Loading initial data from local_data.json..."
    python manage.py restore_backup local_data.json --update || echo "⚠️ Data load failed. Skipping..."
else
    echo "Skipping data load (set LOAD_INITIAL_DATA=true to enable)"
fi

# Collect static files (clear first to ensure fresh collection into volume)
python manage.py collectstatic --noinput --clear


# Start Django (simple & stable)
exec gunicorn config.wsgi:application \
    --bind 0.0.0.0:8000
