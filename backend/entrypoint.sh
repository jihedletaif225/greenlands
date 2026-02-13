#!/bin/sh
set -e

# Wait for Postgres
/wait-for-postgres.sh db


# Migrate DB
python manage.py migrate --noinput

# Load initial data (optional)
if [ -f "local_data.json" ]; then
    echo "Loading initial data..."
python manage.py loaddata local_data.json || echo "⚠️ Fixture load failed (probably already exists). Skipping..."
fi

# Collect static files (clear first to ensure fresh collection into volume)
# Ensure the staticfiles directory is writable
mkdir -p /app/backend/staticfiles
chmod 777 /app/backend/staticfiles

python manage.py collectstatic --noinput --clear


# Start Django (simple & stable)
exec gunicorn config.wsgi:application \
    --bind 0.0.0.0:8000
