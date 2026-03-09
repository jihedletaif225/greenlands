# Data Management Guide

This guide explains how to manage data across local development and production (Render) environments.

## Overview

The system uses Django fixtures (JSON files) to manage data. The main file is `local_data.json` which contains all database records.

## Key Components

### 1. `local_data.json`
- Location: `backend/local_data.json`
- Contains: All database records (users, products, orders, etc.)
- Excludes: Permissions and content types (auto-generated)

### 2. `restore_backup` Management Command
- Location: `backend/users/management/commands/restore_backup.py`
- Purpose: Load data with conflict handling
- Flags:
  - `--update`: Update existing records with new data
  - `--skip-existing`: Skip records that already exist
  - Default: Fail on conflicts

### 3. `entrypoint.sh`
- Runs on every Render deploy
- Only loads data if `LOAD_INITIAL_DATA=true` environment variable is set
- Prevents accidental data overwrites in production

### 4. Admin Panel
- Backup: Download current database as JSON
- Restore: Upload JSON file to update database

---

## Workflows

### Scenario 1: First Deploy to Render

**Goal**: Load initial data to a fresh Render database

**Steps**:
1. Ensure `local_data.json` has your desired data
2. In Render dashboard, set environment variable: `LOAD_INITIAL_DATA=true`
3. Deploy to Render
4. Data will be loaded automatically
5. **Important**: Remove or set `LOAD_INITIAL_DATA=false` after first deploy

**Commands**:
```bash
# If needed, create local_data.json from your local database
cd backend
python manage.py dumpdata --exclude auth.permission --exclude contenttypes --indent 2 --output local_data.json

# Commit and push
git add backend/local_data.json
git commit -m "Add initial data"
git push
```

---

### Scenario 2: Update Production Data from Local

**Goal**: Replace production data with your local database

**Method A: Via Admin Panel (Easiest)**
1. Create backup from local:
   ```powershell
   cd backend
   python manage.py dumpdata --exclude auth.permission --exclude contenttypes --indent 2 --output local_backup.json
   ```
2. Go to https://greenlands-cklp.onrender.com/admin/
3. Click "Restore Database"
4. Upload `local_backup.json`
5. Done! Data is updated

**Method B: Direct Database Connection**
```powershell
cd backend

# Create backup from local
python manage.py dumpdata --exclude auth.permission --exclude contenttypes --indent 2 --output local_backup.json

# Connect to Render database
$env:DATABASE_URL="postgresql://greenlands_9z5g_user:AQR9INwrVMvvhQmpa73zbvBHuQuk6yTv@dpg-d67oktv5r7bs73dgrrlg-a.frankfurt-postgres.render.com/greenlands_9z5g"

# Load data
python manage.py restore_backup local_backup.json --update
```

**Method C: Via Git (Automatic on Deploy)**
1. Update `local_data.json`:
   ```powershell
   cd backend
   python manage.py dumpdata --exclude auth.permission --exclude contenttypes --indent 2 --output local_data.json
   ```
2. Set Render environment variable: `LOAD_INITIAL_DATA=true`
3. Commit and push:
   ```bash
   git add backend/local_data.json
   git commit -m "Update production data"
   git push
   ```
4. Render will deploy and load the data
5. **Important**: Set `LOAD_INITIAL_DATA=false` after deploy

---

### Scenario 3: Update Local from Production

**Goal**: Sync your local database with production data

**Steps**:
1. Download backup from admin panel:
   - Go to https://greenlands-cklp.onrender.com/admin/
   - Click "Backup Full Database"
   - Save the JSON file

2. Update local_data.json:
   ```powershell
   Copy-Item "C:\Users\YourName\Downloads\greenlands_backup_*.json" "C:\Projects\greenlands\backend\local_data.json" -Force
   ```

3. Load to local database:
   ```powershell
   cd backend
   python manage.py restore_backup local_data.json --update
   ```

4. Commit to Git (optional):
   ```bash
   git add backend/local_data.json
   git commit -m "Sync local_data.json with production"
   git push
   ```

---

### Scenario 4: Regular Redeploy (Code Changes Only)

**Goal**: Deploy code changes without affecting data

**Steps**:
1. Make your code changes
2. Ensure `LOAD_INITIAL_DATA` is NOT set to `true` in Render
3. Commit and push:
   ```bash
   git add .
   git commit -m "Your changes"
   git push
   ```
4. Render deploys automatically
5. Data remains unchanged ✅

---

### Scenario 5: Complete Database Reset

**Goal**: Start fresh with clean data

**Method A: Via Django**
```powershell
cd backend

# Connect to Render
$env:DATABASE_URL="postgresql://greenlands_9z5g_user:AQR9INwrVMvvhQmpa73zbvBHuQuk6yTv@dpg-d67oktv5r7bs73dgrrlg-a.frankfurt-postgres.render.com/greenlands_9z5g"

# Flush all data
python manage.py flush --noinput

# Load fresh data
python manage.py loaddata local_data.json
```

**Method B: Via Render Dashboard**
1. Go to Render Dashboard → PostgreSQL
2. Delete the database
3. Create a new database
4. Update backend service to use new database
5. Set `LOAD_INITIAL_DATA=true`
6. Redeploy

---

## Important Notes

### ⚠️ Data Persistence
- **Production data is NOT automatically backed up**
- Download backups regularly from admin panel
- Store backups in a safe location

### ⚠️ Environment Variables
- `LOAD_INITIAL_DATA=true`: Loads data on deploy (use only for first deploy or intentional updates)
- `LOAD_INITIAL_DATA=false` or unset: Skips data loading (default for production)

### ⚠️ Encoding
- Always use UTF-8 encoding for JSON files
- Windows PowerShell may create UTF-16 files - use `--output` flag instead of `>`

### ⚠️ Foreign Keys
- The `restore_backup` command handles foreign key relationships automatically
- Data is loaded in the correct order

### ⚠️ Conflicts
- `--update`: Overwrites existing records
- `--skip-existing`: Keeps existing records
- Default: Fails on duplicates

---

## Troubleshooting

### Issue: "Data reverts after 12 hours"
**Cause**: `LOAD_INITIAL_DATA=true` is set in Render
**Solution**: Set `LOAD_INITIAL_DATA=false` or remove the variable

### Issue: "Foreign key errors"
**Cause**: Old `loaddata` command doesn't handle relationships
**Solution**: Use `restore_backup` command instead

### Issue: "UTF-8 encoding errors"
**Cause**: File created with wrong encoding
**Solution**: Use `--output` flag instead of `>` redirection

### Issue: "Changes not appearing on website"
**Cause**: Next.js caching
**Solution**: Wait 60 seconds (revalidation time) or clear cache

---

## Quick Reference

### Create Backup
```bash
python manage.py dumpdata --exclude auth.permission --exclude contenttypes --indent 2 --output backup.json
```

### Restore Backup (Update Mode)
```bash
python manage.py restore_backup backup.json --update
```

### Restore Backup (Skip Existing)
```bash
python manage.py restore_backup backup.json --skip-existing
```

### Connect to Render Database
```powershell
$env:DATABASE_URL="postgresql://greenlands_9z5g_user:AQR9INwrVMvvhQmpa73zbvBHuQuk6yTv@dpg-d67oktv5r7bs73dgrrlg-a.frankfurt-postgres.render.com/greenlands_9z5g"
```

---

## Best Practices

1. ✅ **Always backup before major changes**
2. ✅ **Keep `LOAD_INITIAL_DATA=false` in production**
3. ✅ **Use admin panel for routine updates**
4. ✅ **Test data changes locally first**
5. ✅ **Commit `local_data.json` to Git for version control**
6. ✅ **Download production backups weekly**
7. ✅ **Use `--update` flag for admin uploads**
8. ✅ **Document any manual data changes**

---

## Summary

The data management system is now robust and prevents accidental overwrites. Follow these guidelines:

- **Development**: Use `local_data.json` freely
- **Production**: Manage via admin panel or direct database commands
- **Deploys**: Data persists unless `LOAD_INITIAL_DATA=true`
- **Backups**: Download regularly from admin panel
