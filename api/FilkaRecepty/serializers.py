from django.db import transaction
from django.utils import timezone
from rest_framework import serializers, validators

from FilkaRecepty.models import (
    CustomUser,
    DeletionLog,
    Foods,
    FoodTags,
    ImageFood,
    Ingredient,
    Ingredients,
    IngredientsGroup,
    LoginLog,
    Message,
    SocialMedia,
    Steps,
    TagGroups,
    Topic,
    Unit,
    Url,
    UserSocialLink,
)


class UserSocialLinkSerializer(serializers.ModelSerializer):
    class Meta:
        model = UserSocialLink
        fields = ["platform", "url_platform"]

    def validate(self, data):
        platform = data.get("platform")
        if not SocialMedia.objects.filter(pk=platform.pk).exists():
            raise serializers.ValidationError(
                {"platform": "Táto sociálna sieť neexistuje v systéme."}
            )

        if not data.get("url_platform"):
            raise serializers.ValidationError({"url": "URL adresa musí byť vyplnená."})

        return data


class SocialMediaSerializer(serializers.ModelSerializer):
    class Meta:
        model = SocialMedia
        fields = [
            "id",
            "social_media",
            "position",
        ]


class UsersSerializer(serializers.ModelSerializer):
    avatar = serializers.ImageField(required=False, allow_null=True)
    foods_count = serializers.SerializerMethodField()
    available_social_media = serializers.SerializerMethodField()
    social_links = UserSocialLinkSerializer(many=True, read_only=True)

    class Meta:
        model = CustomUser
        fields = (
            "id",
            "email",
            "first_name",
            "last_name",
            "role",
            "upload_folder",
            "avatar",
            "is_superuser",
            "is_active",
            "foods_count",
            "available_social_media",
            "social_links",
        )
        read_only_fields = ["id", "email", "is_staff", "is_superuser"]

    @transaction.atomic
    def update(self, instance, validated_data):
        request = self.context.get("request")

        if "role" in validated_data:
            user = self.context["request"].user
            if not (user.is_staff or user.role == "Admin"):
                validated_data.pop("role")

        user = super().update(instance, validated_data)
        social_links_data = None
        if "social_links[0]platform" in request.data:
            social_links_data = []
            i = 0
            while f"social_links[{i}]platform" in request.data:
                social_links_data.append(
                    {
                        "platform_id": int(request.data[f"social_links[{i}]platform"]),
                        "url_platform": request.data[f"social_links[{i}]url_platform"],
                    }
                )
                i += 1

        if social_links_data is not None:
            user.social_links.all().delete()
            for link_data in social_links_data:
                UserSocialLink.objects.create(
                    user=user,
                    platform_id=link_data["platform_id"],
                    url_platform=link_data["url_platform"],
                )
        if social_links_data is None:
            user.social_links.all().delete()

        return user

    def validate(self, attrs):
        if "role" in attrs:
            user = self.context["request"].user
            if not (user.is_staff or user.role == "Admin"):
                raise serializers.ValidationError("Nemáte oprávnenie meniť rolu.")
        return attrs

    def get_foods_count(self, obj):
        if hasattr(obj, "foods_count"):
            return obj.foods_count

        return obj.foods.count()

    def get_available_social_media(self, obj):
        return SocialMediaSerializer(
            SocialMedia.objects.all().order_by("position"), many=True
        ).data


class FoodTagSerializer(serializers.ModelSerializer):
    class Meta:
        model = FoodTags
        unique_together = ("foodTag", "group")
        fields = ["id", "foodTag", "group"]

    def to_internal_value(self, data):
        if isinstance(data, str):
            data = {"foodTag": data}

        return super().to_internal_value(data)

    def validate(self, data):
        name = data.get("foodTag")
        group = data.get("group")

        if not group:
            return data

        exists = FoodTags.objects.filter(foodTag__iexact=name, group=group).exists()

        if exists:
            raise serializers.ValidationError("Tento tag už v tejto skupine existuje.")

        return data


class TagGroupSerializer(serializers.ModelSerializer):
    tags = FoodTagSerializer(source="food_tags", many=True, read_only=True)

    class Meta:
        model = TagGroups

        fields = ["id", "groupName", "tags"]
        extra_kwargs = {
            "groupName": {
                "validators": [
                    validators.UniqueValidator(
                        queryset=TagGroups.objects.all(),
                        message="Skupina s týmto názvom už existuje.",
                    )
                ]
            }
        }


class StepSerializer(serializers.ModelSerializer):
    position = serializers.IntegerField()

    class Meta:
        model = Steps
        fields = [
            "id",
            "step",
            "position",
            "is_deleted",
            "deleted_at",
        ]


class UrlSerializer(serializers.ModelSerializer):
    class Meta:
        model = Url
        fields = [
            "id",
            "url",
            "urlName",
            "is_deleted",
            "deleted_at",
        ]


class UnitSerializer(serializers.ModelSerializer):
    class Meta:
        model = Unit
        fields = [
            "id",
            "unit",
            "zeroAllowed",
            "position",
        ]


class ImageFoodSerializer(serializers.ModelSerializer):
    position = serializers.IntegerField()
    image = serializers.ImageField(required=False, allow_null=True)

    class Meta:
        model = ImageFood
        fields = "__all__"


class IngredientSerializer(serializers.ModelSerializer):
    class Meta:
        model = Ingredient
        fields = "__all__"


class IngredientsSerializer(serializers.ModelSerializer):
    units = serializers.PrimaryKeyRelatedField(queryset=Unit.objects.all())
    ingredientName = serializers.CharField(write_only=True)

    quantity = serializers.DecimalField(
        max_digits=10,
        decimal_places=2,
        coerce_to_string=False,
    )
    position = serializers.IntegerField()

    class Meta:
        model = Ingredients
        fields = [
            "id",
            "quantity",
            "position",
            "units",
            "ingredientName",
            "is_deleted",
            "deleted_at",
        ]

        extra_kwargs = {
            "quantity": {"required": True, "allow_blank": False},
            "position": {"required": True},
        }

    def validate_ingredientName(self, value):
        if not value:
            raise serializers.ValidationError(
                "Ingrediencia musí mať aspoň jeden názov."
            )
        return value

    def validate_units(self, value):
        if not value:
            raise serializers.ValidationError("Musíte vybrať aspoň jednu jednotku.")
        return value

    def to_internal_value(self, data):
        ingredient_strings = data.get("ingredientName")

        if not ingredient_strings:
            raise serializers.ValidationError("ingredientName je povinný údaj.")
        data_for_validation = data.copy()

        try:
            validated_data = super().to_internal_value(data_for_validation)
        except serializers.ValidationError as e:
            if "ingredientName" in e.detail:
                data_for_validation["ingredientName"] = None
                validated_data = super().to_internal_value(data_for_validation)
            else:
                raise e
        if isinstance(ingredient_strings, str):
            clean_name = ingredient_strings.strip()
            obj, _ = Ingredient.objects.get_or_create(ingredient=clean_name)
            validated_data["ingredientName"] = obj
        else:
            raise serializers.ValidationError("ingredientName musí byť string.")
        return validated_data

    def to_representation(self, instance):
        ret = super().to_representation(instance)

        ret["units"] = UnitSerializer(instance.units).data
        ret["ingredientName"] = IngredientSerializer(instance.ingredientName).data
        return ret


class IngredientsGroupSerializer(serializers.ModelSerializer):
    ingredients = IngredientsSerializer(many=True)
    groupName = serializers.CharField(required=False, allow_blank=True, allow_null=True)

    class Meta:
        model = IngredientsGroup
        fields = [
            "id",
            "groupName",
            "position",
            "ingredients",
            "is_deleted",
            "deleted_at",
        ]


class FoodSerializer(serializers.ModelSerializer):
    ingredientsGroup = IngredientsGroupSerializer(many=True)
    steps = StepSerializer(
        many=True,
    )
    urls = UrlSerializer(
        many=True,
        required=False,
    )
    user_details = UsersSerializer(
        source="user",
        read_only=True,
    )
    images = ImageFoodSerializer(many=True, required=False)
    foodTags = serializers.PrimaryKeyRelatedField(
        many=True, queryset=FoodTags.objects.all()
    )

    class Meta:
        model = Foods
        fields = "__all__"

    def to_representation(self, instance):
        ret = super().to_representation(instance)
        request = self.context.get("request")
        show_deleted = (
            request.query_params.get("is_deleted", "false").lower() == "true"
            if request
            else False
        )
        ret["foodTags"] = FoodTagSerializer(instance.foodTags.all(), many=True).data

        # IMAGES
        images_qs = (
            instance.images.all().order_by("-deleted_at", "position")
            if show_deleted
            else instance.images.filter(is_deleted=False).order_by("position")
        )
        ret["images"] = ImageFoodSerializer(
            images_qs, many=True, context=self.context
        ).data

        # STEPS
        steps_qs = (
            instance.steps.all().order_by("-deleted_at", "position")
            if show_deleted
            else instance.steps.filter(is_deleted=False).order_by("position")
        )

        ret["steps"] = StepSerializer(steps_qs, many=True).data
        # URLS
        urls_qs = (
            instance.urls.all().order_by("-deleted_at")
            if show_deleted
            else instance.urls.filter(is_deleted=False).order_by("id")
        )
        ret["urls"] = UrlSerializer(urls_qs, many=True).data
        # INGREDIENTS GROUP & INGREDIENTS
        groups_qs = (
            instance.ingredientsGroup.all().order_by("-deleted_at", "position")
            if show_deleted
            else instance.ingredientsGroup.filter(is_deleted=False).order_by("position")
        )

        groups_data = []
        for group in groups_qs:
            group_dict = IngredientsGroupSerializer(group).data

            ing_qs = (
                group.ingredients.all().order_by("-deleted_at", "position")
                if show_deleted
                else group.ingredients.filter(is_deleted=False).order_by("position")
            )

            group_dict["ingredients"] = IngredientsSerializer(ing_qs, many=True).data

            groups_data.append(group_dict)
        ret["ingredientsGroup"] = groups_data

        return ret

    @transaction.atomic
    def create(self, validated_data):
        groups_data = validated_data.pop("ingredientsGroup", [])
        steps_data = validated_data.pop("steps", [])
        urls_data = validated_data.pop("urls", [])
        tags_data = validated_data.pop("foodTags", [])

        self._validate_required_fields(groups_data, steps_data, tags_data)

        food = Foods.objects.create(**validated_data)
        food.foodTags.set(tags_data)

        self._save_related_data(food, groups_data, steps_data, urls_data)

        return food

    @transaction.atomic
    def update(self, instance, validated_data):
        groups_data = validated_data.pop("ingredientsGroup", None)
        steps_data = validated_data.pop("steps", None)
        tags_data = validated_data.pop("foodTags", None)
        urls_data = validated_data.pop("urls", None)
        images_data = validated_data.pop("images", None)

        self._validate_required_fields(groups_data, steps_data, tags_data)

        for attr, value in validated_data.items():
            setattr(instance, attr, value)
        instance.save()

        if tags_data is not None:
            instance.foodTags.set(tags_data)
        if images_data is not None:
            keep_images_ids = [img["id"] for img in images_data if "id" in img]

            instance.images.exclude(id__in=keep_images_ids).update(
                is_deleted=True, deleted_at=timezone.now()
            )
            for img_data in images_data:
                image_id = img_data.get("id")
                if image_id:
                    ImageFood.objects.filter(id=image_id).update(**img_data)
                else:
                    ImageFood.objects.create(food=instance, **img_data)

        if steps_data is not None:
            instance.steps.all().update(is_deleted=True, deleted_at=timezone.now())
            self._save_related_data(instance, steps_data=steps_data)

        if urls_data is not None:
            keep_urls_ids = [url["id"] for url in urls_data if "id" in url]

            instance.urls.exclude(id__in=keep_urls_ids).update(
                is_deleted=True, deleted_at=timezone.now()
            )
            for url_item in urls_data:
                url_id = url_item.get("id")
                if url_id:
                    Url.objects.filter(id=url_id).update(**url_item)
                else:
                    Url.objects.create(food=instance, **url_item)

        if groups_data is not None:
            keep_groups_ids = [g["id"] for g in groups_data if "id" in g]

            groups_to_delete = instance.ingredientsGroup.exclude(id__in=keep_groups_ids)
            groups_to_delete.update(is_deleted=True, deleted_at=timezone.now())
            Ingredients.objects.filter(group__in=groups_to_delete).update(
                is_deleted=True, deleted_at=timezone.now()
            )

            for group_item in groups_data:
                group_id = group_item.get("id")
                ingredients_in_group = group_item.pop("ingredients", [])

                if group_id:
                    IngredientsGroup.objects.filter(id=group_id).update(**group_item)
                    group_obj = IngredientsGroup.objects.get(id=group_id)
                else:
                    group_obj = IngredientsGroup.objects.create(
                        food=instance, **group_item
                    )

                keep_ing_ids = [i["id"] for i in ingredients_in_group if "id" in i]
                group_obj.ingredients.exclude(id__in=keep_ing_ids).update(
                    is_deleted=True, deleted_at=timezone.now()
                )

                for ing_data in ingredients_in_group:
                    ing_id = ing_data.get("id")
                    ing_name_obj = ing_data.pop("ingredientName", None)

                    if ing_id:
                        ing_qs = Ingredients.objects.filter(id=ing_id)
                        ing_qs.update(**ing_data)
                        if ing_name_obj:
                            ing_instance = ing_qs.first()
                            ing_instance.ingredientName = ing_name_obj
                            ing_instance.save()
                    else:
                        Ingredients.objects.create(
                            group=group_obj, ingredientName=ing_name_obj, **ing_data
                        )

        return Foods.live_objects.prefetch_related(
            "ingredientsGroup__ingredients__units",
            "ingredientsGroup__ingredients__ingredientName",
            "foodTags",
            "steps",
        ).get(pk=instance.pk)

    def _validate_required_fields(self, ingredients, steps, tags):
        errors = {}
        if ingredients is not None and len(ingredients) == 0:
            errors["ingredients"] = "Recept musí obsahovať aspoň jednu ingredienciu."
        if steps is not None and len(steps) == 0:
            errors["steps"] = "Postup nemôže byť prázdny."
        if tags is not None and len(tags) == 0:
            errors["foodTags"] = "Musíte vybrať aspoň jeden tag."
        if errors:
            raise serializers.ValidationError(errors)

    def _save_related_data(
        self, food_instance, groups_data=None, steps_data=None, urls_data=None
    ):
        if steps_data:
            for step in steps_data:
                Steps.objects.create(food=food_instance, **step)

        if urls_data:
            for url in urls_data:
                Url.objects.create(food=food_instance, **url)

        if groups_data:
            for group_data in groups_data:
                ingredients_data = group_data.pop("ingredients", [])
                group_obj = IngredientsGroup.objects.create(
                    food=food_instance, **group_data
                )
                for ing_data in ingredients_data:
                    Ingredients.objects.create(group=group_obj, **ing_data)


class FoodListSerializer(serializers.ModelSerializer):
    thumbnail_url = serializers.SerializerMethodField()

    foodTags = FoodTagSerializer(many=True, read_only=True)
    user = UsersSerializer(read_only=True)

    class Meta:
        model = Foods
        fields = [
            "id",
            "name",
            "date",
            "foodTags",
            "user",
            "thumbnail_url",
            "is_deleted",
        ]

    def get_thumbnail_url(self, obj):
        request = self.context.get("request")

        show_deleted = (
            request.query_params.get("is_deleted", "false").lower() == "true"
            if request
            else False
        )
        if show_deleted:
            first_image = (
                obj.images.model.objects.filter(food=obj).order_by("position").first()
            )
        else:
            first_image = (
                obj.images.filter(is_deleted=False).order_by("position").first()
            )

        if first_image and first_image.thumbnail:
            url = first_image.thumbnail.url
            request = self.context.get("request")

            if url.startswith("http"):
                return url
            return url

        return None


class LoginSerializer(serializers.Serializer):
    email = serializers.EmailField()
    password = serializers.CharField(style={"input_type": "password"}, write_only=True)


class DeletionLogSerializer(serializers.ModelSerializer):
    class Meta:
        model = DeletionLog
        fields = [
            "id",
            "date_executed",
            "is_successful",
            "foods_deleted",
            "images_deleted",
            "ingredients_groups_deleted",
            "ingredients_deleted",
            "steps_deleted",
            "urls_deleted",
            "total_freed_space",
            "details",
        ]
        read_only_fields = fields


class LoginHistorySerializer(serializers.ModelSerializer):
    class Meta:
        model = LoginLog
        fields = [
            "id",
            "email",
            "first_name",
            "last_name",
            "login_time",
            "action",
            "details",
            "is_successful",
            "ip_address",
            "user_agent",
            "browser",
            "os",
            "device",
            "target_email",
            "target_first_name",
            "target_last_name",
        ]
        read_only_fields = fields


class MessageSerializer(serializers.ModelSerializer):
    class Meta:
        model = Message
        fields = "__all__"


class TopicListSerializer(serializers.ModelSerializer):
    foodTags = FoodTagSerializer(many=True, read_only=True)
    author = UsersSerializer(read_only=True)

    class Meta:
        model = Topic
        fields = [
            "id",
            "topic",
            "author",
            "recipe",
            "recipe_name",
            "foodTags",
            "date",
        ]


class TopicReadSerializer(serializers.ModelSerializer):
    messages = MessageSerializer(many=True, read_only=True)
    foodTags = serializers.StringRelatedField(many=True)

    class Meta:
        model = Topic
        fields = [
            "id",
            "topic",
            "author",
            "recipe",
            "recipe_name",
            "messages",
            "foodTags",
            "date",
        ]

        read_only_fields = ["author"]


class TopicCreateSerializer(serializers.ModelSerializer):
    message = serializers.CharField(write_only=True, required=True)
    foodTags = serializers.PrimaryKeyRelatedField(
        many=True, queryset=FoodTags.objects.all(), required=False
    )

    class Meta:
        model = Topic
        fields = [
            "id",
            "topic",
            "author",
            "recipe",
            "recipe_name",
            "message",
            "foodTags",
            "date",
        ]

        read_only_fields = ["author"]

    @transaction.atomic
    def create(self, validated_data):
        messages_data = validated_data.pop("message")
        tags_data = validated_data.pop("foodTags", [])

        self._validate_required_fields(messages_data)
        user = self.context["request"].user
        topic = Topic.objects.create(author=user, **validated_data)
        topic.foodTags.set(tags_data)

        self._save_related_data(topic, messages_data)

        return topic

    def _validate_required_fields(self, messages):
        errors = {}
        if messages is None:
            errors["messages"] = "Téma musí obsahovať správu."

        if errors:
            raise serializers.ValidationError(errors)

    def _save_related_data(
        self,
        topic_instance,
        message_data=None,
    ):
        user = self.context["request"].user
        if message_data:
            Message.objects.create(
                topic=topic_instance, user=user, message=message_data
            )
