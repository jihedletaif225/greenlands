#!/usr/bin/env bash
set -o errexit

pip install -r requirements.txt

echo ">>> Running collectstatic..."
python manage.py collectstatic --no-input

echo ">>> Contents of staticfiles after collectstatic:"
ls -R staticfiles/

echo ">>> Running migrations..."
python manage.py migrate
