#!/usr/bin/env python3
"""
Data migration script from local database to Docker database
"""
import os
import subprocess
import sys

def run_command(command, description):
    """Run a shell command and handle errors"""
    print(f"🔄 {description}...")
    try:
        result = subprocess.run(command, shell=True, check=True, capture_output=True, text=True)
        print(f"✅ {description} completed successfully")
        return result.stdout
    except subprocess.CalledProcessError as e:
        print(f"❌ {description} failed: {e}")
        print(f"Error output: {e.stderr}")
        return None

def export_local_data():
    """Export data from local Django database"""
    print("📤 Exporting data from local database...")
    
    # Check if local Django is available
    if not os.path.exists('backend/manage.py'):
        print("❌ Django manage.py not found. Make sure you're in the project root.")
        return False
    
    # Export using Django fixtures (recommended for Django apps)
    export_cmd = """
    cd backend && python manage.py dumpdata 
    --natural-foreign 
    --natural-primary 
    --exclude auth.permission 
    --exclude contenttypes 
    --exclude admin.logentry 
    --exclude sessions.session 
    --exclude token_blacklist.outstandingtoken 
    --exclude token_blacklist.blacklistedtoken 
    --indent 2 
    > ../local_data.json
    """.replace('\n', ' ').strip()
    
    return run_command(export_cmd, "Exporting local data to local_data.json")

def import_to_docker():
    """Import data to Docker database"""
    print("📥 Importing data to Docker database...")
    
    if not os.path.exists('local_data.json'):
        print("❌ local_data.json not found. Please export local data first.")
        return False
    
    # Copy data file to Docker container
    copy_cmd = "docker cp local_data.json greenlands-backend-1:/app/backend/local_data.json"
    if not run_command(copy_cmd, "Copying data file to Docker container"):
        return False
    
    # Import data using Django loaddata
    import_cmd = "docker-compose exec backend python manage.py loaddata local_data.json"
    return run_command(import_cmd, "Loading data into Docker database")

def main():
    print("🚀 Starting data migration from local to Docker database")
    print("=" * 60)
    
    # Step 1: Export local data
    if export_local_data() is not None:
        print("✅ Local data exported successfully")
    else:
        print("❌ Failed to export local data")
        return
    
    # Step 2: Import to Docker
    if import_to_docker():
        print("✅ Data imported to Docker successfully")
        
        # Verify the import
        verify_cmd = "docker-compose exec backend python manage.py shell -c \"from products.models import Product; print(f'Products in Docker DB: {Product.objects.count()}')\""
        run_command(verify_cmd, "Verifying data import")
        
    else:
        print("❌ Failed to import data to Docker")

if __name__ == "__main__":
    main()