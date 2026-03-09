from django.http import HttpResponse, HttpResponseForbidden
from django.contrib.auth.decorators import login_required
from django.core.management import call_command
from django.utils import timezone
from django.views.decorators.http import require_POST
import io
import json

from django.shortcuts import redirect
from django.contrib import messages
from .forms import DbImportForm
import os
import tempfile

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
    
    # Exclude framework/system tables that are noisy or environment-specific.
    excluded_models = [
        'auth.permission',
        'contenttypes',
        'admin.logentry',
        'sessions.session',
        'token_blacklist.outstandingtoken',
        'token_blacklist.blacklistedtoken',
    ]

    call_command(
        'dumpdata', 
        exclude=excluded_models,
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
@require_POST
def upload_db_backup(request):
    if not request.user.is_staff:
        return HttpResponseForbidden("You do not have permission to upload backups.")

    form = DbImportForm(request.POST, request.FILES)
    if not form.is_valid():
        messages.error(request, "Invalid request.")
        return redirect('/admin/')

    backup_file = request.FILES['backup_file']
    temp_path = None

    try:
        with tempfile.NamedTemporaryFile(
            mode='wb',
            suffix='.json',
            prefix='temp_restore_',
            delete=False,
        ) as destination:
            temp_path = destination.name
            for chunk in backup_file.chunks():
                destination.write(chunk)

        # Fast pre-check so users get clear errors before restore starts.
        with open(temp_path, 'r', encoding='utf-8') as temp_input:
            json.load(temp_input)

        # --update updates existing records when PKs already exist.
        call_command('restore_backup', temp_path, update=True)
        messages.success(
            request,
            "Database restore completed. Records were created/updated."
        )
    except UnicodeDecodeError as e:
        messages.error(
            request,
            f"Error: backup file encoding must be UTF-8. Details: {str(e)}"
        )
    except json.JSONDecodeError as e:
        messages.error(request, f"Error: invalid JSON file. Details: {str(e)}")
    except Exception as e:
        messages.error(request, f"Error restoring database: {str(e)}")
    finally:
        if temp_path and os.path.exists(temp_path):
            os.remove(temp_path)

    return redirect('/admin/')
