import os
from datetime import timedelta

from django.core.management.base import BaseCommand
from django.db import transaction
from django.utils import timezone
from FilkaRecepty.models import (
    DeletionLog,
    Foods,
    ImageFood,
    Ingredients,
    IngredientsGroup,
    Steps,
    Url,
)


class Command(BaseCommand):
    def handle(self, *args, **options):
        limit_date = timezone.now() - timedelta(minutes=1)

        f_count = 0
        img_count = 0
        g_count = 0
        i_count = 0
        s_count = 0
        u_count = 0
        total_bytes = 0
        files_to_remove = []

        try:
            with transaction.atomic():
                recipes_to_delete = Foods.objects.filter(
                    is_deleted=True, deleted_at__lte=limit_date
                )
                f_count += recipes_to_delete.count()
                # Ingredients
                ingredientsGroup_to_delete = IngredientsGroup.objects.filter(
                    is_deleted=True, deleted_at__lte=limit_date
                )
                g_count += ingredientsGroup_to_delete.count()

                ingredients_to_delete = Ingredients.objects.filter(
                    is_deleted=True, deleted_at__lte=limit_date
                )
                i_count += ingredients_to_delete.count()

                # Steps
                steps_to_delete = Steps.objects.filter(
                    is_deleted=True, deleted_at__lte=limit_date
                )
                s_count += steps_to_delete.count()

                # Urls
                urls_to_delete = Url.objects.filter(
                    is_deleted=True, deleted_at__lte=limit_date
                )
                u_count += urls_to_delete.count()

                images_to_delete = ImageFood.objects.filter(
                    is_deleted=True, deleted_at__lte=limit_date
                )
                img_count += images_to_delete.count()
                for img in images_to_delete:
                    if img.image and os.path.isfile(img.image.path):
                        total_bytes += os.path.getsize(img.image.path)
                        files_to_remove.append(img.image.path)

                if total_bytes >= 1024 * 1024:
                    freed_space_text = f"{total_bytes / (1024 * 1024):.2f} MB"
                else:
                    freed_space_text = f"{total_bytes / 1024:.2f} KB"

                #  Mazanie
                IngredientsGroup.objects.filter(
                    is_deleted=True, deleted_at__lte=limit_date
                ).exclude(
                    food__is_deleted=True, food__deleted_at__lte=limit_date
                ).delete()

                Ingredients.objects.filter(
                    is_deleted=True, deleted_at__lte=limit_date
                ).delete()

                Steps.objects.filter(
                    is_deleted=True, deleted_at__lte=limit_date
                ).exclude(
                    food__is_deleted=True, food__deleted_at__lte=limit_date
                ).delete()

                Url.objects.filter(is_deleted=True, deleted_at__lte=limit_date).exclude(
                    food__is_deleted=True, food__deleted_at__lte=limit_date
                ).delete()

                ImageFood.objects.filter(
                    is_deleted=True, deleted_at__lte=limit_date
                ).exclude(
                    food__is_deleted=True, food__deleted_at__lte=limit_date
                ).delete()

                Foods.objects.filter(
                    is_deleted=True, deleted_at__lte=limit_date
                ).delete()

            for file_path in files_to_remove:
                try:
                    if os.path.isfile(file_path):
                        os.remove(file_path)
                except OSError:
                    pass

            DeletionLog.objects.create(
                is_successful=True,
                foods_deleted=f_count,
                ingredients_groups_deleted=g_count,
                ingredients_deleted=i_count,
                steps_deleted=s_count,
                images_deleted=img_count,
                urls_deleted=u_count,
                total_freed_space=freed_space_text,
                details=f"Úspešné čistenie záznamov od: {limit_date.strftime('%d.%m.%Y')}",
            )
            self.stdout.write(self.style.SUCCESS("Čistenie bolo úspešne dokončené."))

        except Exception as e:
            transaction.set_rollback(True)
            self.stdout.write(self.style.ERROR(f"Chyba: {e}"))
            DeletionLog.objects.create(
                is_successful=False,
                foods_deleted=0,
                ingredients_groups_deleted=0,
                ingredients_deleted=0,
                steps_deleted=0,
                images_deleted=0,
                urls_deleted=0,
                total_freed_space="0 KB",
                details=f"CHYBA PRI ČISTENÍ: {e}",
            )
