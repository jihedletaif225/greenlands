from django.http import HttpResponse, HttpResponseForbidden
from django.contrib.auth.decorators import login_required
from django.core.management import call_command
from django.utils import timezone
import io
import json

from django.shortcuts import render, redirect
from django.contrib import messages
from .forms import DbImportForm
import os

@login_required
def download_db_backup(request):
    """
    Generates a full database backup (fixture) and serves it as a downloadable JSON file.
    Accessible to any staff member.
    """
    if not request.user.is_staff:
        return HttpResponseForbidden("You do not have permission to download backups.")

    timestamp = timezone.now().strftime("%Y-%m-%d_%H-%M-%S")
    filename = f"greenlands_backup_{timestamp}.json"

    # Create an in-memory buffer to capture the output of dumpdata
    buffer = io.StringIO()
    
    # Run dumpdata command
    # Exclude contenttypes and auth.permission to avoid conflicts on import
    call_command(
        'dumpdata', 
        exclude=['auth.permission', 'contenttypes'], 
        indent=2, 
        stdout=buffer
    )

    # Get the value from the buffer
    data = buffer.getvalue()
    buffer.close()

    # Create the HTTP response with the file
    response = HttpResponse(data, content_type='application/json')
    response['Content-Disposition'] = f'attachment; filename="{filename}"'
    
    return response

@login_required
def upload_db_backup(request):
    if not request.user.is_staff:
        return HttpResponseForbidden("You do not have permission to upload backups.")

    if request.method == 'POST':
        form = DbImportForm(request.POST, request.FILES)
        if form.is_valid():
            backup_file = request.FILES['backup_file']
            
            # Save uploaded file temporarily
            temp_path = f"temp_restore_{timezone.now().timestamp()}.json"
            with open(temp_path, 'wb+') as destination:
                for chunk in backup_file.chunks():
                    destination.write(chunk)
            
            try:
                # Use custom restore command that handles conflicts
                # --skip-existing will skip records that already exist
                call_command('restore_backup', temp_path, skip_existing=True)
                messages.success(
                    request, 
                    "Database restore completed! New records were added, existing records were skipped."
                )
            except UnicodeDecodeError as e:
                messages.error(
                    request, 
                    f"Error: The backup file has an invalid encoding. "
                    f"Please ensure the file is saved as UTF-8. Details: {str(e)}"
                )
            except Exception as e:
                error_msg = str(e)
                messages.error(request, f"Error restoring database: {error_msg}")
            finally:
                # Cleanup
                if os.path.exists(temp_path):
                    os.remove(temp_path)
            
            return redirect('/admin/')
    else:
        form = DbImportForm()

    # If GET, or invalid form, likely we want to redirect back or show error
    # For simplicity in the admin dashboard integration, we might just redirect
    messages.error(request, "Invalid request.")
    return redirect('/admin/')
