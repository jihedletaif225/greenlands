# ============================================
# Stage 1: Builder
# ============================================
FROM python:3.10-alpine AS builder

WORKDIR /app

# Install build dependencies
RUN apk add --no-cache gcc musl-dev postgresql-dev python3-dev linux-headers

# Copy and install Python dependencies
COPY requirements.txt .
RUN pip wheel --no-cache-dir --no-deps --wheel-dir /app/wheels -r requirements.txt

# ============================================
# Stage 2: Runner (Production)
# ============================================
FROM python:3.10-alpine AS runner

WORKDIR /app/backend

# Set environment variables
ENV PYTHONUNBUFFERED=1
ENV PYTHONDONTWRITEBYTECODE=1

# Install runtime dependencies only
RUN apk add --no-cache postgresql-client libpq

# Copy wheels from builder and install
COPY --from=builder /app/wheels /wheels
RUN pip install --no-cache /wheels/*

# Create non-root user for security
RUN addgroup --system --gid 1001 django && \
    adduser --system --uid 1001 --ingroup django djangouser

# Copy scripts first (before switching user)
COPY wait-for-postgres.sh /wait-for-postgres.sh
COPY entrypoint.sh /entrypoint.sh
RUN chmod +x /wait-for-postgres.sh /entrypoint.sh

# Copy application code
COPY --chown=djangouser:django . .

# Fix: Give djangouser ownership of the PARENT directory so it can create new subfolders
RUN chown djangouser:django /app/backend

# Switch to non-root user
USER djangouser

# Set entrypoint
ENTRYPOINT ["/entrypoint.sh"]
