from django.core.management.base import BaseCommand
from django.apps import apps
from django.db import transaction
import json


class Command(BaseCommand):
    help = 'Restore database from a backup JSON file with conflict handling'

    def add_arguments(self, parser):
        parser.add_argument('backup_file', type=str, help='Path to the backup JSON file')
        parser.add_argument(
            '--update',
            action='store_true',
            help='Update existing records instead of failing on conflicts'
        )
        parser.add_argument(
            '--skip-existing',
            action='store_true',
            help='Skip records that already exist'
        )

    def handle(self, *args, **options):
        backup_file = options['backup_file']
        update_existing = options.get('update', False)
        skip_existing = options.get('skip_existing', False)

        try:
            with open(backup_file, 'r') as f:
                data = json.load(f)
        except FileNotFoundError:
            self.stdout.write(self.style.ERROR(f'File not found: {backup_file}'))
            return
        except json.JSONDecodeError as e:
            self.stdout.write(self.style.ERROR(f'Invalid JSON file: {e}'))
            return

        created_count = 0
        updated_count = 0
        skipped_count = 0
        error_count = 0

        with transaction.atomic():
            for item in data:
                model_label = item.get('model')
                pk = item.get('pk')
                fields = item.get('fields', {})

                if not model_label:
                    continue

                try:
                    # Get the model class
                    app_label, model_name = model_label.split('.')
                    Model = apps.get_model(app_label, model_name)

                    # Try to get existing object
                    try:
                        obj = Model.objects.get(pk=pk)
                        
                        if update_existing:
                            # Update existing object
                            for field_name, value in fields.items():
                                setattr(obj, field_name, value)
                            obj.save()
                            updated_count += 1
                            self.stdout.write(
                                self.style.SUCCESS(f'Updated {model_label} (pk={pk})')
                            )
                        elif skip_existing:
                            skipped_count += 1
                            self.stdout.write(
                                self.style.WARNING(f'Skipped existing {model_label} (pk={pk})')
                            )
                        else:
                            error_count += 1
                            self.stdout.write(
                                self.style.ERROR(
                                    f'Record already exists: {model_label} (pk={pk}). '
                                    'Use --update or --skip-existing flag.'
                                )
                            )
                    
                    except Model.DoesNotExist:
                        # Create new object
                        obj = Model(pk=pk, **fields)
                        obj.save()
                        created_count += 1
                        self.stdout.write(
                            self.style.SUCCESS(f'Created {model_label} (pk={pk})')
                        )

                except Exception as e:
                    error_count += 1
                    self.stdout.write(
                        self.style.ERROR(f'Error processing {model_label} (pk={pk}): {str(e)}')
                    )

        # Summary
        self.stdout.write(self.style.SUCCESS('\n=== Restore Summary ==='))
        self.stdout.write(f'Created: {created_count}')
        self.stdout.write(f'Updated: {updated_count}')
        self.stdout.write(f'Skipped: {skipped_count}')
        self.stdout.write(f'Errors: {error_count}')
        
        if error_count > 0:
            self.stdout.write(
                self.style.WARNING(
                    '\nSome records had errors. Review the output above for details.'
                )
            )
