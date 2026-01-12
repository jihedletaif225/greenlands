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

# Start Django application with Gunicorn
gunicorn config.wsgi:application --bind 0.0.0.0:8000