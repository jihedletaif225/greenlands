# Data Seeding and Restore Workflow

## Purpose
- `restore_backup` is for full backup restore scenarios (disaster recovery or full environment sync).
- `seed_initial_data` is for curated reference fixtures only (not full `dumpdata` backups).
- Production runtime should not auto-import data on startup.

## Commands
- Full backup restore (recommended for admin exports):
  - `python manage.py restore_backup local_data.json --update`
  - By default this skips framework/system models (`auth.permission`, `contenttypes`, sessions, admin logs, token blacklist).
  - Use `--include-system-data` only when you intentionally need those rows.
- Curated reference seed (advanced use only):
  - `python manage.py seed_initial_data local_data.json`
- Optional fallback for legacy fixtures:
  - `python manage.py seed_initial_data local_data.json --allow-pk-fallback`

## Admin Panel Backup/Restore
1. Download:
   - Django admin -> `System Data` -> `Backup Full Database` -> `Download JSON`.
2. Restore:
   - Django admin -> `System Data` -> `Restore Database` -> choose `.json` file.
   - The backend validates UTF-8 + JSON first, then runs `restore_backup --update`.

## Startup Behavior
- `backend/entrypoint.sh` does not import fixture data.
- Container start only runs migrations + collectstatic + app start.
- This prevents redeploy/restart from overwriting admin changes.

## Production Standard
1. First deploy:
   - If data is needed, use Admin Restore with your backup JSON.
2. After first deploy:
   - Future redeploys run migrations only, not data imports.
3. Data/content updates:
   - Use admin or dedicated import processes for business updates.
   - Do not rely on replacing `local_data.json` + redeploy for regular content operations.
4. Disaster recovery:
   - Use backup/restore flow (`restore_backup`).

## Why this pattern
- Prevents stale/duplicate behavior caused by PK mismatches across environments.
- Keeps deploys deterministic and avoids mutating data on every container restart.
- Aligns with standard production practice: migrations for schema, controlled import for data.
