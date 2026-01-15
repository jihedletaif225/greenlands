# Docker .env Usage Audit & Fixes

## Summary

Removed all `.env` file dependencies from Docker image builds. Environment variables are now injected at **runtime** via `docker-compose` `env_file`, not baked into images.

## Issues Found & Fixed

### ❌ Issue 1: backend/Dockerfile copied .env during build

**Problem:**
```dockerfile
# WRONG: Baking .env into Docker image
COPY --chown=djangouser:django .env /app/.env
```

**Why it's wrong:**
- `.env` contains secrets that shouldn't be in images
- Images are immutable - can't change config without rebuild
- `.env` is in `.dockerignore` so copy would fail anyway

**Fix:**
```dockerfile
# CORRECT: No .env copying
COPY --chown=djangouser:django . .
# Environment variables injected at runtime via docker-compose
```

---

### ❌ Issue 2: backend/.dockerignore conflict

**Problem:**
- `.dockerignore` excludes `.env`
- But Dockerfile tried to copy `.env`
- This would cause build failure

**Fix:**
- Removed `COPY .env` from Dockerfile
- `.dockerignore` now works correctly

---

### ❌ Issue 3: GitHub Actions created .env during build

**Problem:**
```yaml
# WRONG: Creating .env for build
- name: Prepare production environment
  run: |
    cat > backend/.env << 'EOF'
    ${{ secrets.PRODUCTION_ENV }}
    EOF
```

**Why it's wrong:**
- Secrets baked into image
- Can't change config without rebuild
- Violates 12-factor app principles

**Fix:**
- Removed the step entirely
- Secrets are now on VPS in `.env` file
- Docker Compose injects them at runtime

---

### ✅ Issue 4: settings.py updated for runtime env vars

**Before:**
```python
# Expected .env file to exist
env_file_path = PROJECT_ROOT / '.env'
if env_file_path.exists():
    environ.Env.read_env(str(env_file_path))
else:
    print(f"⚠ No .env file found")  # Treated as warning
```

**After:**
```python
# Gracefully handles both local dev and Docker
env_file_path = PROJECT_ROOT / '.env'
if env_file_path.exists():
    environ.Env.read_env(str(env_file_path))  # Local development
    print(f"✓ Loaded environment from: {env_file_path}")
else:
    # Docker/Production - this is expected and correct
    print(f"✓ Using environment variables from docker-compose")
```

---

### ✅ Issue 5: docker-compose.production.yml updated

**Before:**
```yaml
backend:
  image: ghcr.io/.../backend:latest
  env_file:    
    - .env  # Only backend had this
```

**After:**
```yaml
frontend:
  env_file:
    - .env  # Added

backend:
  env_file:
    - .env  # Kept

db:
  env_file:
    - .env  # Added
```

---

## Current Architecture

### Build Time (GitHub Actions)
```
1. Checkout code
2. Build Docker images (NO .env involved)
3. Push images to registry
4. Deploy to VPS
```

### Runtime (VPS)
```
1. Pull Docker images
2. docker-compose reads .env from VPS
3. Injects env vars into containers
4. Django reads from os.environ
```

### File Structure

**VPS:**
```
/opt/app/
├── .env                          ← Environment variables (runtime)
├── docker-compose.yml
├── docker-compose.production.yml
└── nginx.conf
```

**Docker Images (no .env):**
```
Backend Image:
/app/
├── backend/
│   ├── config/
│   │   └── settings.py          ← Reads from os.environ
│   └── manage.py
└── (NO .env file)

Frontend Image:
/app/
├── .next/
├── public/
└── (NO .env file)
```

---

## Benefits of This Approach

### ✅ Security
- Secrets not baked into images
- Images can be public without exposing secrets
- Easy to rotate secrets (just update .env on VPS)

### ✅ Flexibility
- Same image works in dev/staging/prod
- Change config without rebuild
- Easy to test different configurations

### ✅ 12-Factor App Compliance
- Configuration via environment variables
- Strict separation of config from code
- One codebase, many deploys

### ✅ Docker Best Practices
- Immutable images
- Runtime configuration
- No secrets in layers

---

## How to Use

### Local Development
```bash
# .env file in project root
docker-compose up
```

### Production Deployment
```bash
# On VPS: /opt/app/.env exists
docker-compose -f docker-compose.yml -f docker-compose.production.yml up -d
```

### Updating Configuration
```bash
# On VPS
nano /opt/app/.env
docker-compose restart backend  # Apply changes
```

---

## Verification

### Check no .env in images:
```bash
# Backend
docker run --rm ghcr.io/jihedletaif225/greenlands-backend:latest ls -la /app/.env
# Should show: No such file or directory

# Frontend  
docker run --rm ghcr.io/jihedletaif225/greenlands-frontend:latest ls -la /app/.env
# Should show: No such file or directory
```

### Check env vars are injected:
```bash
# Backend
docker exec greenlands-backend env | grep DATABASE_URL
# Should show: DATABASE_URL=postgresql://...

# Frontend
docker exec greenlands-frontend env | grep NEXT_PUBLIC_API_URL
# Should show: NEXT_PUBLIC_API_URL=https://...
```

---

## Files Modified

1. ✅ `backend/Dockerfile` - Removed `.env` copy
2. ✅ `backend/config/settings.py` - Updated messaging
3. ✅ `.github/workflows/deploy.yml` - Removed env preparation step
4. ✅ `docker-compose.production.yml` - Added env_file to all services
5. ✅ `backend/.dockerignore` - Already correct (excludes .env)

---

## No Changes Needed

- ✅ `frontend/Dockerfile` - Never used .env (correct)
- ✅ `docker-compose.yml` - Already uses env_file (correct)
- ✅ `frontend/.dockerignore` - Doesn't need .env exclusion
