# Backend Dockerfile for GreenLands Django Application
FROM python:3.11-alpine AS base

# Set environment variables
ENV PYTHONDONTWRITEBYTECODE=1
ENV PYTHONUNBUFFERED=1
ENV PIP_NO_CACHE_DIR=1
ENV PIP_DISABLE_PIP_VERSION_CHECK=1

# Install system dependencies
RUN apk update && apk add --no-cache \
    postgresql-dev \
    gcc \
    python3-dev \
    musl-dev \
    libffi-dev \
    jpeg-dev \
    zlib-dev \
    freetype-dev \
    lcms2-dev \
    openjpeg-dev \
    tiff-dev \
    tk-dev \
    tcl-dev \
    harfbuzz-dev \
    fribidi-dev \
    libimagequant-dev \
    libxcb-dev \
    libpng-dev \
    && rm -rf /var/cache/apk/*

# Create non-root user early
RUN addgroup -g 1001 -S django && \
    adduser -S django -u 1001 -G django

# Set work directory and change ownership
WORKDIR /app
RUN chown django:django /app

# Switch to non-root user for remaining operations
USER django

# Install Python dependencies
COPY --chown=django:django requirements-local.txt .
RUN pip install --upgrade pip
RUN pip install -r requirements-local.txt

# Copy project
COPY --chown=django:django . .

# Create staticfiles directory
RUN mkdir -p /app/staticfiles

# Create media directory
RUN mkdir -p /app/media

# Collect static files (skip if it fails due to missing files)
RUN python manage.py collectstatic --noinput || echo "Static files collection failed, will collect at runtime"

# Expose port
EXPOSE 8000

# Health check
HEALTHCHECK --interval=30s --timeout=30s --start-period=5s --retries=3 \
    CMD python -c "import requests; requests.get('http://localhost:8000/api/v1/health/', timeout=10)" || exit 1

# Run the application
CMD ["sh", "-c", "python manage.py collectstatic --noinput --clear && gunicorn --bind 0.0.0.0:8000 --workers 3 --timeout 120 config.wsgi:application"]