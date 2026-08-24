from django.contrib import admin
from django.contrib.auth.admin import UserAdmin
from django.utils.html import format_html
from django.utils.translation import gettext_lazy as _

from .models import (
    CustomUser,
    DeletionLog,
    Foods,
    FoodTags,
    ImageFood,
    Ingredient,
    Ingredients,
    IngredientsGroup,
    LoginLog,
    Steps,
    TagGroups,
    Unit,
)


class EmailUserAdmin(UserAdmin):
    fieldsets = (
        (None, {"fields": ("email", "password")}),
        (_("Personal info"), {"fields": ("first_name", "last_name")}),
        (
            _("Permissions"),
            {
                "fields": (
                    "is_active",
                    "is_staff",
                    "is_superuser",
                    "groups",
                    "user_permissions",
                    "role",
                ),
            },
        ),
        (_("Important dates"), {"fields": ("last_login", "date_joined")}),
    )
    add_fieldsets = (
        (
            None,
            {
                "classes": ("wide",),
                "fields": ("email", "password1", "password2"),
            },
        ),
    )
    list_display = ("email", "first_name", "last_name", "is_staff", "avatar_thumbnail")
    list_filter = ("is_staff", "is_superuser", "is_active", "groups")
    search_fields = ("email", "first_name", "last_name")
    ordering = ("email",)
    filter_horizontal = (
        "groups",
        "user_permissions",
    )

    def avatar_thumbnail(self, obj):
        if obj.avatar:
            return format_html(
                '<img src="{}" style="width: 50px; height: 50px; border-radius: 50%;" />',
                obj.avatar.url,
            )
        return "Bez fotky"

    avatar_thumbnail.short_description = "Avatar"


admin.site.register(CustomUser, EmailUserAdmin)
admin.site.register(TagGroups)
admin.site.register(FoodTags)
admin.site.register(Unit)
admin.site.register(Ingredient)


@admin.register(LoginLog)
class LoginLogAdmin(admin.ModelAdmin):
    list_display = (
        "id",
        "user",
        "action",
        "first_name",
        "last_name",
        "email",
        "details",
        "is_successful",
        "login_time",
        "ip_address",
    )
    list_filter = ("action", "login_time")
    search_fields = (
        "email",
        "first_name",
        "last_name",
        "ip_address",
    )
    ordering = ("-login_time",)
    readonly_fields = ("login_time",)


@admin.register(Foods)
class FoodsAdmin(admin.ModelAdmin):
    list_display = ("name", "user", "date", "is_deleted")
    list_filter = ("is_deleted", "user", "foodTags")
    search_fields = ("name", "search_name")


@admin.register(DeletionLog)
class DeletionLogAdmin(admin.ModelAdmin):
    list_display = (
        "date_executed",
        "foods_deleted",
        "ingredients_deleted",
        "steps_deleted",
        "images_deleted",
    )

    list_filter = ("date_executed",)

    ordering = ("-date_executed",)

    readonly_fields = (
        "date_executed",
        "foods_deleted",
        "ingredients_deleted",
        "steps_deleted",
        "images_deleted",
        "details",
    )


admin.site.register(Steps)
admin.site.register(IngredientsGroup)
admin.site.register(Ingredients)
admin.site.register(ImageFood)
