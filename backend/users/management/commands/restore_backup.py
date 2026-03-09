from django.core.management.base import BaseCommand
from django.core import serializers
from django.db import transaction
import json


class Command(BaseCommand):
    help = 'Restore database from a backup JSON file with conflict handling'
    DEFAULT_SKIPPED_MODELS = {
        'auth.permission',
        'contenttypes.contenttype',
        'admin.logentry',
        'sessions.session',
        'token_blacklist.outstandingtoken',
        'token_blacklist.blacklistedtoken',
    }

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
        parser.add_argument(
            '--include-system-data',
            action='store_true',
            help='Include framework/system models (permissions, sessions, admin logs, token blacklist).'
        )

    def handle(self, *args, **options):
        backup_file = options['backup_file']
        update_existing = options.get('update', False)
        skip_existing = options.get('skip_existing', False)
        include_system_data = options.get('include_system_data', False)

        try:
            with open(backup_file, 'r', encoding='utf-8') as f:
                data = f.read()
        except FileNotFoundError:
            self.stdout.write(self.style.ERROR(f'File not found: {backup_file}'))
            return
        except Exception as e:
            self.stdout.write(self.style.ERROR(f'Error reading file: {e}'))
            return

        created_count = 0
        updated_count = 0
        skipped_count = 0
        error_count = 0

        try:
            # Use Django's deserializer which handles relationships properly
            objects = serializers.deserialize('json', data, ignorenonexistent=True)
            
            # Process each object individually with its own transaction
            for deserialized_obj in objects:
                try:
                    with transaction.atomic():
                        obj = deserialized_obj.object
                        model_label = f"{obj._meta.app_label}.{obj._meta.model_name}"
                        pk = obj.pk

                        if not include_system_data and model_label in self.DEFAULT_SKIPPED_MODELS:
                            skipped_count += 1
                            continue

                        # Check if object exists
                        existing = obj.__class__.objects.filter(pk=pk).first()
                        
                        if existing:
                            if update_existing:
                                # Update existing object
                                deserialized_obj.save()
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
                        else:
                            # Create new object
                            deserialized_obj.save()
                            created_count += 1
                            self.stdout.write(
                                self.style.SUCCESS(f'Created {model_label} (pk={pk})')
                            )

                except Exception as e:
                    error_count += 1
                    try:
                        obj = deserialized_obj.object
                        model_label = f"{obj._meta.app_label}.{obj._meta.model_name}"
                        pk = obj.pk
                        self.stdout.write(
                            self.style.ERROR(f'Error processing {model_label} (pk={pk}): {str(e)}')
                        )
                    except:
                        self.stdout.write(
                            self.style.ERROR(f'Error processing object: {str(e)}')
                        )

        except Exception as e:
            self.stdout.write(self.style.ERROR(f'Error deserializing data: {str(e)}'))
            return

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
