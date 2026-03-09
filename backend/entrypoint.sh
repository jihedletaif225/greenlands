#!/bin/sh
set -e

# Wait for Postgres
/wait-for-postgres.sh db

# Migrate DB
python manage.py migrate --noinput

# Optional admin bootstrap for platforms without shell access (e.g. Render free plan).
# If these env vars are set, create/update the admin account on startup:
# DJANGO_SUPERUSER_USERNAME, DJANGO_SUPERUSER_EMAIL, DJANGO_SUPERUSER_PASSWORD
if [ -n "${DJANGO_SUPERUSER_USERNAME:-}" ] && [ -n "${DJANGO_SUPERUSER_EMAIL:-}" ] && [ -n "${DJANGO_SUPERUSER_PASSWORD:-}" ]; then
    echo "Ensuring startup admin user exists..."
    python manage.py shell -c "from django.contrib.auth import get_user_model; User=get_user_model(); u, created = User.objects.get_or_create(username='${DJANGO_SUPERUSER_USERNAME}', defaults={'email':'${DJANGO_SUPERUSER_EMAIL}'}); u.email='${DJANGO_SUPERUSER_EMAIL}'; u.is_staff=True; u.is_superuser=True; u.is_active=True; u.set_password('${DJANGO_SUPERUSER_PASSWORD}'); u.save(); print('Admin user ready:', u.username)"
else
    echo "Startup admin bootstrap skipped (set DJANGO_SUPERUSER_USERNAME/EMAIL/PASSWORD to enable)."
fi

# Startup data import is intentionally disabled.
# Data should be managed via Django Admin:
# System Data -> Download JSON / Restore Database.
echo "Startup data import disabled. Use admin backup/restore workflow."

# Collect static files (clear first to ensure fresh collection into volume)
python manage.py collectstatic --noinput --clear

# Start Django (simple & stable)
exec gunicorn config.wsgi:application \
    --bind 0.0.0.0:8000

