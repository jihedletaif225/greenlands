import json

from django.apps import apps
from django.core.management.base import BaseCommand
from django.db import transaction


class Command(BaseCommand):
    help = (
        "Idempotent initial-data seed from a Django fixture-like JSON file. "
        "Matches existing rows by business keys (slug/email/name/version) "
        "instead of primary key where possible."
    )

    MODEL_LOOKUP_PRIORITY = {
        "taggit.tag": ("slug", "name"),
        "products.brand": ("slug", "name"),
        "products.category": ("slug",),
        "products.color": ("name",),
        "products.size": ("name",),
        "products.product": ("slug", "sku", "title"),
        "users.user": ("email", "username"),
        "affiliates.affiliateterms": ("version",),
        "affiliates.affiliatefraudrule": ("name",),
    }

    SKIP_MODELS = {"contenttypes.contenttype", "auth.permission"}

    def add_arguments(self, parser):
        parser.add_argument(
            "seed_file",
            type=str,
            nargs="?",
            default="local_data.json",
            help="Path to the seed JSON file (default: local_data.json).",
        )
        parser.add_argument(
            "--allow-pk-fallback",
            action="store_true",
            help=(
                "Fallback to PK-based matching when no business key is available. "
                "Not recommended for cross-environment syncing."
            ),
        )

    def handle(self, *args, **options):
        seed_file = options["seed_file"]
        allow_pk_fallback = options["allow_pk_fallback"]

        try:
            with open(seed_file, "r", encoding="utf-8") as f:
                items = json.load(f)
        except FileNotFoundError:
            self.stdout.write(self.style.ERROR(f"Seed file not found: {seed_file}"))
            return
        except json.JSONDecodeError as exc:
            self.stdout.write(self.style.ERROR(f"Invalid JSON in {seed_file}: {exc}"))
            return

        created_count = 0
        updated_count = 0
        skipped_count = 0
        error_count = 0

        with transaction.atomic():
            for item in items:
                model_label = item.get("model")
                pk = item.get("pk")
                fields = item.get("fields", {})

                if not model_label:
                    skipped_count += 1
                    continue

                if model_label in self.SKIP_MODELS:
                    skipped_count += 1
                    continue

                try:
                    app_label, model_name = model_label.split(".")
                    Model = apps.get_model(app_label, model_name)
                except Exception as exc:
                    error_count += 1
                    self.stdout.write(
                        self.style.ERROR(
                            f"Unknown model '{model_label}' (pk={pk}): {exc}"
                        )
                    )
                    continue

                scalar_fields, many_to_many_fields = self._split_fields(Model, fields)
                lookup = self._build_lookup(
                    model_label=model_label,
                    model=Model,
                    fields=scalar_fields,
                    pk=pk,
                    allow_pk_fallback=allow_pk_fallback,
                )

                if not lookup:
                    skipped_count += 1
                    self.stdout.write(
                        self.style.WARNING(
                            f"Skipped {model_label} (pk={pk}): no reliable lookup key."
                        )
                    )
                    continue

                try:
                    obj, created = Model.objects.update_or_create(
                        defaults=scalar_fields,
                        **lookup,
                    )

                    for field_name, value in many_to_many_fields.items():
                        getattr(obj, field_name).set(value or [])

                    if created:
                        created_count += 1
                        self.stdout.write(
                            self.style.SUCCESS(
                                f"Created {model_label} using lookup {lookup}"
                            )
                        )
                    else:
                        updated_count += 1
                        self.stdout.write(
                            self.style.SUCCESS(
                                f"Updated {model_label} using lookup {lookup}"
                            )
                        )
                except Exception as exc:
                    error_count += 1
                    self.stdout.write(
                        self.style.ERROR(
                            f"Error seeding {model_label} (pk={pk}): {exc}"
                        )
                    )

        self.stdout.write(self.style.SUCCESS("\n=== Seed Summary ==="))
        self.stdout.write(f"Created: {created_count}")
        self.stdout.write(f"Updated: {updated_count}")
        self.stdout.write(f"Skipped: {skipped_count}")
        self.stdout.write(f"Errors: {error_count}")

        if error_count > 0:
            self.stdout.write(
                self.style.WARNING(
                    "Some records failed. Review logs and fix fixture integrity/order."
                )
            )

    def _split_fields(self, model, fields):
        scalar_fields = {}
        many_to_many_fields = {}

        for key, value in fields.items():
            try:
                model_field = model._meta.get_field(key)
            except Exception:
                # Unknown/non-model key in fixture; keep behavior tolerant.
                continue

            if model_field.many_to_many:
                many_to_many_fields[key] = value
            else:
                scalar_fields[key] = value

        return scalar_fields, many_to_many_fields

    def _build_lookup(self, model_label, model, fields, pk, allow_pk_fallback):
        configured_keys = self.MODEL_LOOKUP_PRIORITY.get(model_label, ())
        for key in configured_keys:
            value = fields.get(key)
            if value not in (None, "", []):
                return {key: value}

        unique_scalar_fields = []
        for field in model._meta.fields:
            if field.primary_key:
                continue
            if not getattr(field, "unique", False):
                continue
            if getattr(field, "many_to_many", False):
                continue
            unique_scalar_fields.append(field.name)

        for key in unique_scalar_fields:
            value = fields.get(key)
            if value not in (None, "", []):
                return {key: value}

        if allow_pk_fallback and pk is not None:
            return {"pk": pk}

        return None
