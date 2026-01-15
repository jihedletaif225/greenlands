# Environment Configuration Guide

## Overview

The Django backend now reads environment variables from `.env` file located at the **project root** (`/opt/app/.env`), not from `backend/.env`.

## Updated Code in `backend/config/settings.py`

```python
from pathlib import Path
import environ

# BASE_DIR points to backend/ folder
BASE_DIR = Path(__file__).resolve().parent.parent

# PROJECT_ROOT points to the root of the project (one level up from backend/)
PROJECT_ROOT = BASE_DIR.parent

# Initialize django-environ
env = environ.Env(
    DEBUG=(bool, False)  # Default to False for safety
)

# Read .env file from project root
env_file_path = PROJECT_ROOT / '.env'
if env_file_path.exists():
    environ.Env.read_env(str(env_file_path))
    print(f"✓ Loaded environment from: {env_file_path}")
else:
    print(f"⚠ No .env file found at {env_file_path}, using system environment variables")
```

## How It Works

### Local Development (without Docker)
```
/opt/app/
├── .env                    ← Django reads from here
├── backend/
│   └── config/
│       └── settings.py     ← Looks for .env in parent directory
└── frontend/
```

### Docker Development
```
Container filesystem:
/app/
├── .env                    ← Copied during build
├── backend/                ← WORKDIR
│   └── config/
│       └── settings.py     ← Reads from /app/.env
```

### Production (VPS with Docker)
- GitHub Actions creates `.env` from `PRODUCTION_ENV` secret
- `.env` is copied into Docker image during build
- Django reads from `/app/.env` inside container

## Environment Variables Loaded

All variables from `.env` are loaded, including:
- `DATABASE_URL` - PostgreSQL connection string
- `SECRET_KEY` - Django secret key
- `DEBUG` - Debug mode (True/False)
- `ALLOWED_HOSTS` - Comma-separated list of allowed hosts
- `CORS_ALLOWED_ORIGINS` - CORS configuration
- `STRIPE_SECRET_KEY`, `STRIPE_PUBLISHABLE_KEY` - Payment processing
- `CLOUD_NAME`, `API_KEY`, `API_SECRET` - Cloudinary media storage
- And all other variables defined in `.env`

## Verification

When Django starts, you'll see one of these messages:
- `✓ Loaded environment from: /opt/app/.env` - Success
- `⚠ No .env file found at /opt/app/.env, using system environment variables` - Fallback to env vars

## Migration from Old Setup

**Before:** `.env` was in `backend/` folder
```python
# Old code
BASE_DIR = Path(__file__).resolve().parent.parent
environ.Env.read_env(os.path.join(BASE_DIR, '.env'))  # backend/.env
```

**After:** `.env` is in project root
```python
# New code
BASE_DIR = Path(__file__).resolve().parent.parent
PROJECT_ROOT = BASE_DIR.parent
environ.Env.read_env(str(PROJECT_ROOT / '.env'))  # /opt/app/.env
```

## Docker Configuration

### Dockerfile
The `.env` file is copied during build:
```dockerfile
WORKDIR /app/backend
COPY . .
COPY .env /app/.env  # Copy to project root inside container
```

### GitHub Actions
Before building, `.env` is created from secrets:
```yaml
- name: Prepare production environment
  run: |
    cat > backend/.env << 'EOF'
    ${{ secrets.PRODUCTION_ENV }}
    EOF
```

## Troubleshooting

### Issue: "No .env file found"
**Solution:** Ensure `.env` exists at project root:
```bash
# Local development
ls -la /opt/app/.env

# Inside Docker container
docker exec -it greenlands-backend ls -la /app/.env
```

### Issue: Environment variables not loading
**Solution:** Check the startup logs:
```bash
docker logs greenlands-backend | grep "Loaded environment"
```

### Issue: Database connection fails
**Solution:** Verify DATABASE_URL in `.env`:
```bash
# Should use 'db' as host for Docker
DATABASE_URL=postgresql://postgres:password@db:5432/greenLands
```
