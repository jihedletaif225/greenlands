#!/bin/sh

# Wait for Postgres to be ready
/wait-for-postgres.sh db

# Perform database migration
python manage.py migrate

# Load initial data if it exists
if [ -f "local_data.json" ]; then
    echo "Loading initial data..."
    python manage.py loaddata local_data.json
fi

# Collect static files
python manage.py collectstatic --noinput

# Calculate optimal worker count (2 * CPU cores + 1)
WORKERS=${GUNICORN_WORKERS:-$((2 * $(nproc) + 1))}

# Start Django application with optimized Gunicorn settings
exec gunicorn config.wsgi:application \
    --bind 0.0.0.0:8000 \
    --workers $WORKERS \
    --worker-class gevent \
    --worker-connections 1000 \
    --max-requests 1000 \
    --max-requests-jitter 100 \
    --timeout 30 \
    --keep-alive 5 \
    --preload \
    --access-logfile - \
    --error-logfile - \
    --log-level info