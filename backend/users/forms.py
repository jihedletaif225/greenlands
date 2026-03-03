from django import forms

class DbImportForm(forms.Form):
    backup_file = forms.FileField(
        label='Select Backup File (.json)',
        help_text='Upload a local_data.json or exported backup file to restore.'
    )
