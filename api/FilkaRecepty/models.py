import logging
import os
import shutil
import uuid

from django.contrib.auth.base_user import BaseUserManager
from django.contrib.auth.models import AbstractUser
from django.core.exceptions import ValidationError
from django.db import models, transaction
from django.db.models.signals import post_delete, pre_save
from django.dispatch import receiver
from django.utils import timezone
from django.utils.html import format_html
from django.utils.translation import gettext_lazy as _
from imagekit.models import ImageSpecField, ProcessedImageField
from imagekit.processors import ResizeToFill, ResizeToFit
from PIL import Image, UnidentifiedImageError

from .utils import remove_accents

logger = logging.getLogger(__name__)


class SoftDeleteQuerySet(models.QuerySet):
    def delete(self):
        return self.update(is_deleted=True, deleted_at=timezone.now())


class LiveFoodManager(models.Manager):
    def get_queryset(self):
        return SoftDeleteQuerySet(self.model, using=self._db).filter(is_deleted=False)


class SoftDeleteModel(models.Model):
    is_deleted = models.BooleanField(default=False, db_index=True)
    deleted_at = models.DateTimeField(null=True, blank=True, db_index=True)

    objects = models.Manager()
    live_objects = LiveFoodManager()

    class Meta:
        abstract = True

    def delete(self, *args, **kwargs):
        return self.__class__.objects.filter(pk=self.pk).update(
            is_deleted=True, deleted_at=timezone.now()
        )


class CustomUserManager(BaseUserManager):
    def create_user(self, email, password, **extra_fields):
        if not email:
            raise ValueError(_("The Email must be set"))
        email = self.normalize_email(email)
        user = self.model(email=email, **extra_fields)

        user.set_password(password)
        user.save()
        return user

    def create_superuser(self, email, password, **extra_fields):
        extra_fields.setdefault("is_staff", True)
        extra_fields.setdefault("is_superuser", True)
        extra_fields.setdefault("is_active", True)

        if extra_fields.get("is_staff") is not True:
            raise ValueError(_("Superuser must have is_staff=True."))
        if extra_fields.get("is_superuser") is not True:
            raise ValueError(_("Superuser must have is_superuser=True."))
        return self.create_user(email, password, **extra_fields)


def get_user_upload_path(instance, filename):
    return "/".join(["profile_image", str(instance.upload_folder), filename])


class CustomUser(AbstractUser):
    ROLE_CHOICES = (
        ("User_edit", "User_edit"),
        ("Editor", "Editor"),
        ("Admin", "Admin"),
        ("User_readOnly", "User_readOnly"),
    )
    username = None
    email = models.EmailField(_("email address"), unique=True)
    role = models.CharField(
        _("role"), max_length=15, choices=ROLE_CHOICES, default="User_edit"
    )
    avatar = models.ImageField(
        _("profile picture"), upload_to=get_user_upload_path, blank=True, null=True
    )
    upload_folder = models.CharField(max_length=255, blank=True)

    USERNAME_FIELD = "email"
    REQUIRED_FIELDS = ["first_name", "last_name"]

    objects = CustomUserManager()

    def __str__(self):
        return self.email

    def __unicode__(self):
        return self.email

    def avatar_tag(self):
        if self.avatar:
            return format_html(
                '<img src="{}" width="50" height="50" />', self.avatar.url
            )
        return "-"

    avatar_tag.short_description = "Photo"

    def save(self, *args, **kwargs):
        super().save(*args, **kwargs)
        if self.avatar:
            try:
                if os.path.exists(self.avatar.path):
                    img = Image.open(self.avatar.path)
                    if img.height > 500 or img.width > 500:
                        output_size = (500, 500)
                        img.thumbnail(output_size)
                        img.save(self.avatar.path, optimize=True, quality=85)
            except (UnidentifiedImageError, IOError, OSError) as e:
                logger.error(
                    f"Chyba pri spracovaní novej profilovej fotky pre{self.email}: {str(e)}"
                )


@receiver(post_delete, sender=CustomUser)
def auto_delete_avatar_on_delete(sender, instance, **kwargs):
    if instance.avatar:
        try:
            if os.path.isfile(instance.avatar.path):
                instance.avatar.delete(save=False)

                folder = os.path.dirname(instance.avatar.path)
                if os.path.isdir(folder) and not os.listdir(folder):
                    shutil.rmtree(folder)
        except Exception as e:
            logger.error(
                f"Chyba pri mazaní profilovej fotky po zmazaní užívateľa {instance.email}: {e}"
            )


@receiver(pre_save, sender=CustomUser)
def auto_delete_old_avatar_on_change(sender, instance, **kwargs):
    if not instance.pk:
        return False

    try:
        old_obj = sender.objects.get(pk=instance.pk)
        old_avatar = old_obj.avatar
    except sender.DoesNotExist:
        return False

    new_avatar = instance.avatar

    if old_avatar and old_avatar != new_avatar:
        try:
            if os.path.isfile(old_avatar.path):
                os.remove(old_avatar.path)

                folder = os.path.dirname(old_avatar.path)
                if os.path.isdir(folder) and not os.listdir(folder):
                    os.rmdir(folder)
        except Exception as e:
            logger.error(
                f"Chyba pri odstraňovaní starej profilovej fotky pre užívateľa {instance.email}: {e}"
            )


class SocialMedia(models.Model):
    social_media = models.CharField(
        max_length=60,
        unique=True,
        error_messages={"unique": "Táto sociálna sieť už existuje."},
    )
    position = models.PositiveIntegerField(default=1)

    def __str__(self):
        return self.social_media


class UserSocialLink(models.Model):
    user = models.ForeignKey(
        CustomUser, on_delete=models.CASCADE, related_name="social_links"
    )

    platform = models.ForeignKey(SocialMedia, on_delete=models.PROTECT)
    url_platform = models.URLField(max_length=255)

    class Meta:
        unique_together = ("user", "platform")
        verbose_name = "Link používateľa na sociálnu sieť"

    def __str__(self):
        return f"{self.user.email} - {self.platform.social_media}"


class LoginLog(models.Model):
    user = models.ForeignKey(
        CustomUser,
        on_delete=models.SET_NULL,
        related_name="login_logs",
        null=True,
        blank=True,
        db_index=True,
    )
    email = models.EmailField(max_length=255, db_index=True)
    first_name = models.CharField(max_length=150, blank=True)
    last_name = models.CharField(max_length=150, blank=True)
    target_email = models.EmailField(max_length=255, blank=True)
    target_first_name = models.CharField(max_length=150, blank=True)
    target_last_name = models.CharField(max_length=150, blank=True)
    login_time = models.DateTimeField(auto_now_add=True)
    action = models.CharField(max_length=50, default="login")
    ip_address = models.GenericIPAddressField(null=True, blank=True)
    user_agent = models.TextField(blank=True)
    browser = models.CharField(max_length=100, blank=True)
    os = models.CharField(max_length=100, blank=True)
    device = models.CharField(max_length=100, blank=True)
    is_successful = models.BooleanField(default=True, db_index=True)
    details = models.TextField(blank=True, null=True)

    class Meta:
        ordering = ["-login_time"]

    def __str__(self):
        return f"{self.first_name} {self.last_name} ({self.email}) - {self.action}"


class TagGroups(models.Model):
    groupName = models.CharField(
        max_length=60,
        unique=True,
        error_messages={"unique": "Táto skupina už existuje."},
    )

    def __str__(self):
        return self.groupName


class FoodTags(models.Model):
    foodTag = models.CharField(
        max_length=60,
        unique=True,
        error_messages={"unique": "Toto označenie už v tejto skupine existuje."},
    )
    group = models.ForeignKey(
        TagGroups,
        related_name="food_tags",
        on_delete=models.PROTECT,
    )

    def delete(self, *args, **kwargs):
        if self.foodTags.exists():
            raise ValidationError(
                f"Tag '{self.foodTag}' nemôžete vymazať, lebo je priradený k receptu."
            )
        super().delete(*args, **kwargs)

    def __str__(self):
        return f"{self.group.groupName}: {self.foodTag}"


class Steps(SoftDeleteModel):
    food = models.ForeignKey("Foods", on_delete=models.CASCADE, related_name="steps")
    step = models.CharField(max_length=1500, unique=False, blank=False)
    position = models.PositiveIntegerField(default=1)

    def __str__(self):
        return self.step


class Unit(models.Model):
    unit = models.CharField(
        max_length=60,
        unique=True,
        error_messages={"unique": "Táto jednotka už existuje."},
    )
    position = models.PositiveIntegerField(default=1)
    zeroAllowed = models.BooleanField(default=False, db_index=True)

    def __str__(self):
        return self.unit


class Ingredient(models.Model):
    ingredient = models.CharField(max_length=60, unique=True)

    def __str__(self):
        return self.ingredient


class Url(SoftDeleteModel):
    food = models.ForeignKey("Foods", on_delete=models.CASCADE, related_name="urls")
    urlName = models.CharField(max_length=255)
    url = models.URLField(max_length=1000, unique=False)

    def __str__(self):
        return self.url


class IngredientsGroup(SoftDeleteModel):
    food = models.ForeignKey(
        "Foods", on_delete=models.CASCADE, related_name="ingredientsGroup"
    )
    groupName = models.CharField(max_length=100, blank=True, null=True)
    position = models.PositiveIntegerField(default=1)

    class Meta:
        ordering = ["position"]

    def __str__(self):
        return (
            self.groupName
            if self.groupName
            else f"Skupina bez názvu ({self.food.name})"
        )

    def delete(self, *args, **kwargs):
        super().delete(*args, **kwargs)
        self.ingredients.all().delete()

    @property
    def all_ingredients(self):
        return Ingredients.objects.filter(group=self)


class Ingredients(SoftDeleteModel):
    group = models.ForeignKey(
        IngredientsGroup,
        on_delete=models.CASCADE,
        related_name="ingredients",
    )

    units = models.ForeignKey(
        Unit,
        on_delete=models.PROTECT,
        related_name="units",
    )
    quantity = models.DecimalField(max_digits=10, decimal_places=2, default=0)
    ingredientName = models.ForeignKey(
        Ingredient,
        on_delete=models.PROTECT,
        related_name="ingredientName",
    )

    position = models.PositiveIntegerField(default=1)

    def __str__(self):
        return f"{self.quantity} {self.units.unit} {self.ingredientName.ingredient}"

    def clean(self):
        if self.quantity < 0:
            raise ValidationError({"quantity": "Množstvo nemôže byť záporné."})


def get_upload_path(instance, filename):
    return "/".join(["image", str(instance.upload_folder), filename])


class ImageFood(SoftDeleteModel):
    food = models.ForeignKey("Foods", on_delete=models.CASCADE, related_name="images")
    upload_folder = models.CharField(max_length=255)
    image = ProcessedImageField(
        upload_to=get_upload_path,
        processors=[ResizeToFit(None, 1000)],
        format="JPEG",
        options={"quality": 80},
        blank=True,
        null=True,
    )

    position = models.PositiveIntegerField(default=1)
    thumbnail = ImageSpecField(
        source="image",
        processors=[ResizeToFill(400, 300)],
        format="WEBP",
        options={"quality": 70},
    )

    def __str__(self):
        return self.upload_folder or f"Image for {self.food.name}"

    def __unicode__(self):
        return self.upload_folder

    def image_img(self):
        if self.image:
            return '<img src="%s" width="50" height="50" />' % self.image.url
        else:
            return "(Sin imagen)"

    image_img.short_description = "Thumb"
    image_img.allow_tags = True


# @receiver(post_delete, sender=ImageFood)
# def auto_delete_file_on_delete(sender, instance, **kwargs):
#     try:
#         if instance.image and os.path.isfile(instance.image.path):
#             file_path = instance.image.path
#             folder = os.path.dirname(file_path)

#             os.remove(file_path)

#             if not os.listdir(folder):
#                 shutil.rmtree(folder)
#     except Exception as e:
#         logger.error(f"Chyba pri mazaní fotografie receptu: {e}")


class Foods(SoftDeleteModel):
    name = models.CharField(max_length=300)
    date = models.DateTimeField()
    foodTags = models.ManyToManyField(FoodTags, related_name="foodTags")
    user = models.ForeignKey(CustomUser, on_delete=models.PROTECT, related_name="foods")
    search_name = models.CharField(
        max_length=60, editable=False, db_index=True, blank=True
    )

    def __str__(self):
        return self.name

    def save(self, *args, **kwargs):
        if self.name:
            self.search_name = remove_accents(self.name.lower())
        super().save(*args, **kwargs)

    def delete(self, *args, **kwargs):
        try:
            with transaction.atomic():
                self.is_deleted = True
                self.deleted_at = timezone.now()
                self.save()

                self.steps.filter(is_deleted=False).update(
                    is_deleted=True, deleted_at=self.deleted_at
                )
                self.urls.filter(is_deleted=False).update(
                    is_deleted=True, deleted_at=self.deleted_at
                )
                self.images.filter(is_deleted=False).update(
                    is_deleted=True, deleted_at=self.deleted_at
                )

                groups = self.ingredientsGroup.all()
                for group in groups:
                    group.ingredients.filter(is_deleted=False).update(
                        is_deleted=True, deleted_at=self.deleted_at
                    )

                    if not group.is_deleted:
                        group.is_deleted = True
                        group.deleted_at = self.deleted_at
                        group.save()
        except Exception as e:
            logger.error(f"Chyba pri soft-delete receptu {self.id}: {e}")
            raise


class PasswordReset(models.Model):
    user = models.ForeignKey(CustomUser, on_delete=models.CASCADE)
    reset_id = models.UUIDField(default=uuid.uuid4, unique=True, editable=False)
    created_when = models.DateTimeField(auto_now_add=True)

    def __str__(self):
        return f"Password reset for {self.user.email} at {self.created_when}"


class DeletionLog(models.Model):
    date_executed = models.DateTimeField(auto_now_add=True)
    is_successful = models.BooleanField(default=True, db_index=True)
    foods_deleted = models.IntegerField(default=0)
    images_deleted = models.IntegerField(default=0)
    ingredients_groups_deleted = models.IntegerField(default=0)
    ingredients_deleted = models.IntegerField(default=0)
    steps_deleted = models.IntegerField(default=0)
    urls_deleted = models.IntegerField(default=0)
    total_freed_space = models.CharField(max_length=100, blank=True)
    details = models.TextField(blank=True, null=True)

    def __str__(self):
        stav = "Úspešné" if self.is_successful else "Neúspešné"
        return f"{stav} čistenie z {self.date_executed.strftime('%d.%m.%Y %H:%M')}"


class Topic(SoftDeleteModel):
    topic = models.CharField(max_length=255)
    recipe = models.ForeignKey(Foods, on_delete=models.SET_NULL, null=True, blank=True)
    recipe_name = models.CharField(max_length=255, blank=True, null=True)
    author = models.ForeignKey(
        CustomUser, on_delete=models.CASCADE, related_name="topics"
    )
    foodTags = models.ManyToManyField(FoodTags, related_name="topicTags")
    date = models.DateTimeField(auto_now_add=True)


class Message(SoftDeleteModel):
    topic = models.ForeignKey(Topic, on_delete=models.CASCADE, related_name="messages")
    user = models.ForeignKey(
        CustomUser,
        on_delete=models.SET_NULL,
        null=True,
        blank=True,
    )
    message = models.TextField()
    date = models.DateTimeField(auto_now_add=True)
    parent_message = models.ForeignKey(
        "self", null=True, blank=True, on_delete=models.SET_NULL, related_name="replies"
    )
