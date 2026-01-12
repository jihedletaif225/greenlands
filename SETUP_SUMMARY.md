# GreenLands Project Setup Summary

## Project Structure
- **Repository**: `jihedletaif225/greenlands` (renamed from greenLands to avoid case issues)
- **Frontend**: Next.js application
- **Backend**: Django application  
- **Database**: PostgreSQL 17
- **Reverse Proxy**: Nginx with SSL/HTTPS
- **Container Registry**: GitHub Container Registry (GHCR)

## Docker Compose Architecture

### Base Configuration (`docker-compose.yml`)
- Shared services configuration
- Database, frontend, backend, nginx services
- Network and volume definitions
- Environment variables from `.env` files

### Development Override (`docker-compose.dev.yml`)
- Builds images locally from Dockerfiles
- Exposes ports for direct access
- Development-specific environment variables
- **Usage**: `docker-compose -f docker-compose.yml -f docker-compose.dev.yml up`

### Production Override (`docker-compose.production.yml`)
- Uses pre-built images from GHCR
- Images: `ghcr.io/jihedletaif225/greenlands-frontend:latest` and `ghcr.io/jihedletaif225/greenlands-backend:latest`
- Production port mappings
- **Usage**: `docker-compose -f docker-compose.yml -f docker-compose.production.yml up`

## CI/CD Pipeline (`.github/workflows/deploy.yml`)

### Workflow Steps:
1. **Checkout** code from repository
2. **Setup Docker Buildx** for multi-platform builds
3. **Login** to GitHub Container Registry using `GITHUB_TOKEN`
4. **Build and Push Frontend** image to `ghcr.io/jihedletaif225/greenlands-frontend:latest`
5. **Build and Push Backend** image to `ghcr.io/jihedletaif225/greenlands-backend:latest`
6. **Deploy to VPS** via SSH:
   - Login to GHCR on VPS
   - Pull latest images using production compose
   - Start services with `docker-compose -f docker-compose.yml -f docker-compose.production.yml up -d`
   - Clean up unused Docker resources

### Required Secrets:
- `VPS_HOST`: Production server IP/domain
- `VPS_USER`: SSH username for VPS
- `VPS_SSH_KEY`: Private SSH key for VPS access
- `GITHUB_TOKEN`: Automatically provided by GitHub Actions

## Nginx Configuration

### Features:
- **HTTP to HTTPS redirect** (port 80 → 443)
- **SSL/TLS termination** with Let's Encrypt certificates
- **Reverse proxy** routing:
  - `/api/` → Django backend (port 8000)
  - `/admin/` → Django admin (port 8000)
  - `/static/` → Django static files
  - `/_next/static/` → Next.js build assets
  - `/images/` → Next.js public folder
  - `/` → Next.js frontend (port 3000)
- **Security headers** (X-Frame-Options, X-Content-Type-Options, etc.)
- **Gzip compression** for text assets
- **Caching headers** for static assets (1 year expiry)

### Domain: `greenland.tn` and `www.greenland.tn`

## Environment Files
- `.env`: Development environment variables
- `.env.production`: Production environment variables

## Key Environment Variables:
- Database: `POSTGRES_USER`, `POSTGRES_PASSWORD`, `POSTGRES_DB`
- Django: `SECRET_KEY`, `DEBUG`, `ALLOWED_HOSTS`
- External APIs: `STRIPE_*`, `BREVO_API_KEY`, `CLOUD_NAME`
- Frontend: `NEXT_PUBLIC_API_URL`

## Deployment Flow:
1. **Developer pushes** to main branch
2. **GitHub Actions** builds and pushes Docker images
3. **VPS deployment** pulls images and restarts services
4. **Nginx** routes traffic to appropriate services
5. **SSL certificates** handle HTTPS encryption

## Benefits of This Setup:
- ✅ **Environment separation**: Clean dev/prod configurations
- ✅ **Container registry**: Centralized image storage
- ✅ **Automated deployment**: Push-to-deploy workflow
- ✅ **SSL/HTTPS**: Secure production traffic
- ✅ **Reverse proxy**: Single entry point with routing
- ✅ **Scalable**: Easy to add more services
- ✅ **Maintainable**: Clear separation of concerns

## Potential Issues to Evaluate:
1. **GHCR permissions**: First-time package creation may need manual intervention
2. **SSL certificate paths**: Verify Let's Encrypt certificate locations on VPS
3. **Volume mounts**: Ensure static file volumes are correctly mapped
4. **Network connectivity**: Verify services can communicate within Docker network
5. **Environment variables**: Ensure all required variables are set in production