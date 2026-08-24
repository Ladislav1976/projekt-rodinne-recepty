import logging
import os
from collections import defaultdict
from typing import Any, Dict

from django.conf import settings
from django.contrib import auth
from django.contrib.auth import authenticate
from django.contrib.auth.models import AnonymousUser
from django.contrib.auth.signals import user_logged_in
from django.core.exceptions import ValidationError
from django.core.mail import EmailMessage
from django.core.management import call_command
from django.db import transaction
from django.db.models import Count, ProtectedError, Q
from django.db.models.functions import TruncMonth, TruncWeek
from django.http import HttpResponse, HttpResponseForbidden
from django.middleware import csrf
from django.utils import timezone
from django.utils.decorators import method_decorator
from django.views.decorators.csrf import csrf_exempt, csrf_protect, ensure_csrf_cookie
from django.views.decorators.http import require_GET
from django_filters import rest_framework as filters
from django_filters.rest_framework import DjangoFilterBackend
from rest_framework import decorators as rest_decorators
from rest_framework import exceptions as rest_exceptions
from rest_framework import permissions, response, status, viewsets
from rest_framework.decorators import action
from rest_framework.filters import OrderingFilter, SearchFilter
from rest_framework.permissions import AllowAny, IsAuthenticated
from rest_framework.response import Response
from rest_framework.views import APIView
from rest_framework_simplejwt import tokens
from rest_framework_simplejwt.exceptions import InvalidToken
from rest_framework_simplejwt.serializers import (
    TokenObtainPairSerializer,
    TokenRefreshSerializer,
)
from rest_framework_simplejwt.settings import api_settings
from rest_framework_simplejwt.tokens import RefreshToken
from rest_framework_simplejwt.views import TokenObtainPairView, TokenRefreshView
from user_agents import parse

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
    PasswordReset,
    SocialMedia,
    Steps,
    TagGroups,
    Topic,
    Unit,
    Url,
)
from FilkaRecepty.pagination import (
    BlogListCreatePagination,
    StandardResultsSetPagination,
)
from FilkaRecepty.serializers import (
    DeletionLogSerializer,
    FoodListSerializer,
    FoodSerializer,
    FoodTagSerializer,
    ImageFoodSerializer,
    IngredientSerializer,
    IngredientsGroupSerializer,
    IngredientsSerializer,
    LoginHistorySerializer,
    LoginSerializer,
    MessageSerializer,
    SocialMediaSerializer,
    StepSerializer,
    TagGroupSerializer,
    TopicCreateSerializer,
    TopicListSerializer,
    TopicReadSerializer,
    UnitSerializer,
    UrlSerializer,
    UsersSerializer,
)
from FilkaRecepty.utils import log_attempt, remove_accents

logger = logging.getLogger(__name__)


class ActionTypes:
    PRIHLASENIE = "Prihlásenie"
    ODHLASENIE = "Odhlásenie"
    REGISTRACIA = "Registrácia"
    VYZIADANIE_HESLA = "Vyžiadanie hesla"
    ZMENA_HESLA = "Zmena hesla"
    RESET_HESLA = "Reset hesla"


class NumberInFilter(filters.BaseInFilter, filters.NumberFilter):
    pass


class FoodsFilter(filters.FilterSet):
    foodTags = filters.CharFilter(method="filter_all_tags_by_id")
    is_deleted = filters.BooleanFilter(field_name="is_deleted")
    user__id = filters.NumberFilter(field_name="user__id")
    user__id__in = NumberInFilter(field_name="user__id", lookup_expr="in")

    class Meta:
        model = Foods

        fields = ["foodTags", "user__id", "user__id__in", "is_deleted"]

    def filter_all_tags_by_id(self, queryset, name, value):
        tag_ids_raw = self.request.GET.getlist("foodTags")
        if not tag_ids_raw and value:
            tag_ids_raw = [value]
        final_tag_ids = []
        for item in tag_ids_raw:
            if isinstance(item, str):
                final_tag_ids.extend(item.split(","))
            else:
                final_tag_ids.append(item)

        if not final_tag_ids:
            return queryset

        for t_id in final_tag_ids:
            try:
                if t_id:
                    queryset = queryset.filter(foodTags__id=int(t_id))
            except (ValueError, TypeError):
                continue

        return queryset.distinct()


# class TopicsFilter(filters.FilterSet):
#     class Meta:
#         model = Topic
#         fields = {
#             # "topic": ["icontains"],
#             # "is_deleted": ["exact"],
#         }


class TopicsFilter(filters.FilterSet):
    foodTags = filters.CharFilter(method="filter_all_tags_by_id")
    is_deleted = filters.BooleanFilter(field_name="is_deleted")
    user__id = filters.NumberFilter(field_name="user__id")
    user__id__in = NumberInFilter(field_name="user__id", lookup_expr="in")

    class Meta:
        model = Topic

        fields = ["foodTags", "user__id", "user__id__in", "is_deleted"]

    def filter_all_tags_by_id(self, queryset, name, value):
        tag_ids_raw = self.request.GET.getlist("foodTags")
        if not tag_ids_raw and value:
            tag_ids_raw = [value]
        final_tag_ids = []
        for item in tag_ids_raw:
            if isinstance(item, str):
                final_tag_ids.extend(item.split(","))
            else:
                final_tag_ids.append(item)

        if not final_tag_ids:
            return queryset

        for t_id in final_tag_ids:
            try:
                if t_id:
                    queryset = queryset.filter(foodTags__id=int(t_id))
            except (ValueError, TypeError):
                continue

        return queryset.distinct()


class FoodViewSet(viewsets.ModelViewSet):
    permission_classes = (IsAuthenticated,)
    serializer_class = FoodSerializer

    pagination_class = BlogListCreatePagination

    filterset_class = FoodsFilter
    filter_backends = [
        DjangoFilterBackend,
        OrderingFilter,
    ]
    search_fields = [
        "name",
    ]

    ordering_fields = ["name", "date"]
    ordering = ["-date"]

    def get_queryset(self):
        search_query = self.request.query_params.get("search", "").lower()
        deleted_param = self.request.query_params.get("is_deleted", "false").lower()
        if deleted_param == "true":
            queryset = Foods.objects.filter(is_deleted=True).order_by("-deleted_at")
        else:
            queryset = Foods.live_objects.all()

        queryset = queryset.prefetch_related(
            "foodTags",
            "user",
            "steps",
            "urls",
            "images",
            "ingredientsGroup",
            "ingredientsGroup__ingredients",
            "ingredientsGroup__ingredients__units",
            "ingredientsGroup__ingredients__ingredientName",
        ).distinct()
        if search_query:
            clean_query = remove_accents(search_query.lower())

            return queryset.filter(search_name__icontains=clean_query)

        return queryset

    @action(detail=True, methods=["post"])
    def restore(self, request, pk=None):
        try:
            food = Foods.objects.get(pk=pk)
            if not food.is_deleted:
                return Response(
                    {"detail": "Recept nie je v koši."},
                    status=status.HTTP_400_BAD_REQUEST,
                )
        except Foods.DoesNotExist:
            return Response(
                {"error": "Recept sa nenašiel."}, status=status.HTTP_404_NOT_FOUND
            )

        deletion_time = food.deleted_at

        if deletion_time:
            time_threshold_start = deletion_time - timezone.timedelta(seconds=5)
            time_threshold_end = deletion_time + timezone.timedelta(seconds=5)
        else:
            time_threshold_start = None
        try:
            with transaction.atomic():
                food.is_deleted = False
                food.deleted_at = None
                food.save()

                def restore_recent_components(queryset):
                    if time_threshold_start:
                        queryset.filter(
                            is_deleted=True,
                            deleted_at__range=(
                                time_threshold_start,
                                time_threshold_end,
                            ),
                        ).update(is_deleted=False, deleted_at=None)
                    else:
                        queryset.filter(is_deleted=True).update(
                            is_deleted=False, deleted_at=None
                        )

                restore_recent_components(food.steps)
                restore_recent_components(food.urls)
                restore_recent_components(food.images)

                if time_threshold_start:
                    groups_to_restore = food.ingredientsGroup.filter(
                        is_deleted=True,
                        deleted_at__range=(time_threshold_start, time_threshold_end),
                    )
                else:
                    groups_to_restore = food.ingredientsGroup.filter(is_deleted=True)

                group_ids = list(groups_to_restore.values_list("id", flat=True))

                groups_to_restore.update(is_deleted=False, deleted_at=None)

                if group_ids:
                    ing_queryset = Ingredients.objects.filter(
                        group_id__in=group_ids, is_deleted=True
                    )
                    if time_threshold_start:
                        ing_queryset.filter(
                            deleted_at__range=(time_threshold_start, time_threshold_end)
                        ).update(is_deleted=False, deleted_at=None)
                    else:
                        ing_queryset.update(is_deleted=False, deleted_at=None)
            serializer = self.get_serializer(food)
            return Response(
                {
                    "status": "Recept a jeho posledné komponenty boli úspešne obnovené.",
                    "data": serializer.data,
                },
                status=status.HTTP_200_OK,
            )
        except Exception as e:
            logger.error(f"Kritická chyba pri obnove receptu {pk}: {e}")
            return Response(
                {"error": "Nastala neočakávaná chyba pri obnove receptu."},
                status=status.HTTP_500_INTERNAL_SERVER_ERROR,
            )

    def _get_extra_filters_data(self):
        return {
            "unitsQf": UnitSerializer(
                Unit.objects.all().order_by("position"), many=True
            ).data,
            "tagGroupQf": TagGroupSerializer(TagGroups.objects.all(), many=True).data,
        }

    def list(self, request, *args, **kwargs):
        response = super().list(request, *args, **kwargs)
        response.data.update(self._get_extra_filters_data())
        return response

    def retrieve(self, request, *args, **kwargs):
        instance = self.get_object()
        serializer = self.get_serializer(instance)

        data = serializer.data

        data.update(self._get_extra_filters_data())

        return Response(data)

    def perform_create(self, serializer):
        instance = serializer.save()

        return Foods.live_objects.prefetch_related(
            "ingredientsGroup__ingredients", "foodTags"
        ).get(pk=instance.pk)


class FoodListViewSet(viewsets.ReadOnlyModelViewSet):
    permission_classes = (IsAuthenticated,)

    serializer_class = FoodListSerializer

    pagination_class = BlogListCreatePagination

    filter_backends = [
        DjangoFilterBackend,
        OrderingFilter,
    ]
    filterset_class = FoodsFilter

    search_fields = ["name", "is_deleted"]

    ordering_fields = [
        "name",
        "date",
    ]
    ordering = ["-date"]

    def get_queryset(self):
        search_query = self.request.query_params.get("search", "").lower()
        deleted_param = self.request.query_params.get("is_deleted", "false").lower()
        if deleted_param == "true":
            queryset = Foods.objects.filter(is_deleted=True).order_by("-deleted_at")
        else:
            queryset = Foods.live_objects.all()

        queryset = queryset.prefetch_related(
            "foodTags", "user", "steps", "urls", "images"
        )
        if search_query:
            try:
                clean_query = remove_accents(search_query.lower())

                queryset = queryset.filter(search_name__icontains=clean_query)
            except Exception as e:
                logger.error(f"Chyba pri spracovaní vyhľadávania receptov: {e}")

        return queryset

    def list(self, request, *args, **kwargs):
        queryset = self.filter_queryset(self.get_queryset())
        page = self.paginate_queryset(queryset)

        if page is not None:
            serializer = self.get_serializer(page, many=True)
            response = self.get_paginated_response(serializer.data)
        else:
            serializer = self.get_serializer(queryset, many=True)
            response = Response(serializer.data)

        return response


class FoodListFiltersDataViewSet(viewsets.ReadOnlyModelViewSet):
    permission_classes = (IsAuthenticated,)

    def list(self, request, *args, **kwargs):
        users = CustomUser.objects.all()
        tags = FoodTags.objects.all()
        tag_groups = TagGroups.objects.all()
        total_foods = Foods.live_objects.count()

        data = {
            "usersQf": UsersSerializer(users, many=True).data,
            "tagsQf": FoodTagSerializer(tags, many=True).data,
            "tagGroupQf": TagGroupSerializer(tag_groups, many=True).data,
            "total_foods_count": total_foods,
        }

        return Response(data)


class LoginHistoryFiltersDataViewSet(viewsets.ReadOnlyModelViewSet):
    permission_classes = (IsAuthenticated,)

    def list(self, request, *args, **kwargs):
        try:
            users = CustomUser.objects.all()
            try:
                activities = [
                    {"value": val, "label": val}
                    for key, val in ActionTypes.__dict__.items()
                    if isinstance(val, str) and not key.startswith("__")
                ]
            except Exception:
                activities = []
                logger.warning(
                    "Nepodarilo sa načítať ActionTypes, vraciam prázdny zoznam."
                )

            data = {
                "usersQf": UsersSerializer(users, many=True).data,
                "activities": activities,
            }

            return Response(data)
        except Exception as e:
            logger.error(
                f"Chyba pri získavaní dát pre (LoginHistory) históriu aktivit: {e}"
            )
            return Response(
                {"error": "Nepodarilo sa načítať dáta pre filtre."},
                status=status.HTTP_503_SERVICE_UNAVAILABLE,
            )


class FoodTagsViewSet(viewsets.ModelViewSet):
    permission_classes = (IsAuthenticated,)
    serializer_class = FoodTagSerializer
    queryset = FoodTags.objects.all()

    filter_backends = [
        DjangoFilterBackend,
        SearchFilter,
        OrderingFilter,
    ]
    filterset_fields = ["foodTags"]

    search_fields = ["foodTags"]
    ordering_fields = ["foodTags"]
    ordering = ["foodTags"]

    def destroy(self, request, *args, **kwargs):
        instance = self.get_object()
        try:
            self.perform_destroy(instance)
            return Response(status=status.HTTP_204_NO_CONTENT)

        except ValidationError as e:
            error_message = e.message if hasattr(e, "message") else str(e)
            logger.warning(
                f"Validácia zlyhala pri úprave/mazaní tagu užívateľom {request.user.email}: {error_message}"
            )
            return Response(
                {"detail": error_message},
                status=status.HTTP_400_BAD_REQUEST,
            )

        except ProtectedError:
            logger.warning(
                f"Pokus o zmazanie tagu ID={instance.id} , ktorý je naviazaný na ine položky a to užívateľom {request.user.email}"
            )
            return Response(
                {"detail": "Tento tag je naviazaný na ine položky."},
                status=status.HTTP_400_BAD_REQUEST,
            )

        except Exception as e:
            logger.error(
                f"Chyba pri mazaní tagu ID={instance.id} používateľom {request.user.email}: {str(e)}",
                exc_info=True,
            )
            return Response(
                {"detail": "Chyba na serveri."},
                status=status.HTTP_500_INTERNAL_SERVER_ERROR,
            )

    def get_queryset(self):
        queryset = FoodTags.objects.all()
        search_query = self.request.query_params.get("search", None)

        if search_query:
            clean_query = remove_accents(search_query.lower())
            return queryset.filter(search_ingredient__contains=clean_query)

        return queryset

    def perform_create(self, serializer):
        with transaction.atomic():
            serializer.save()

    def perform_update(self, serializer):
        with transaction.atomic():
            serializer.save()

    def perform_destroy(self, instance):
        with transaction.atomic():
            instance.delete()


class TagGroupViewSet(viewsets.ModelViewSet):
    permission_classes = (IsAuthenticated,)
    serializer_class = TagGroupSerializer
    queryset = TagGroups.objects.all()

    def perform_update(self, serializer):
        is_deleted = self.request.data.get("is_deleted")
        instance = serializer.save()

        if is_deleted is False:
            instance.ingredients.filter(is_deleted=True).update(
                is_deleted=False, deleted_at=None
            )

    def destroy(self, request, *args, **kwargs):
        instance = self.get_object()
        try:
            instance.delete()
            return Response(status=status.HTTP_204_NO_CONTENT)

        except ProtectedError:
            logger.info(
                f"Užívateľ {request.user.email} sa pokúsil vymazať skupinu ID={instance.id}, ktora obsahuje tagy."
            )
            return Response(
                {"detail": "Túto skupinu nie je možné vymazať, pokiaľ obsahuje tagy."},
                status=status.HTTP_400_BAD_REQUEST,
            )

        except ValidationError as e:
            error_msg = e.message if hasattr(e, "message") else str(e)
            logger.warning(
                f"Validácia zlyhala pri mazaní skupiny ID={instance.id} užívateľom {request.user.email}: {error_msg}"
            )
            return Response({"detail": e.message}, status=status.HTTP_400_BAD_REQUEST)

        except Exception as e:
            logger.error(
                f"Kritická chyba pri mazaní skupiny tagov ID={instance.id} užívateľom {request.user.email}: {str(e)}",
                exc_info=True,
            )
            return Response(
                {"detail": "Chyba na serveri."},
                status=status.HTTP_500_INTERNAL_SERVER_ERROR,
            )


class UsersCompleteViewSet(viewsets.ModelViewSet):
    permission_classes = (IsAuthenticated,)
    serializer_class = UsersSerializer
    pagination_class = StandardResultsSetPagination
    queryset = CustomUser.objects.all()

    filter_backends = [
        DjangoFilterBackend,
        OrderingFilter,
    ]

    def get_queryset(self):
        return CustomUser.objects.annotate(foods_count=Count("foods")).order_by("id")

    def list(self, request, *args, **kwargs):
        response = super().list(request, *args, **kwargs)

        return response


class UsersExSuperuserViewSet(viewsets.ModelViewSet):
    permission_classes = (IsAuthenticated,)
    serializer_class = UsersSerializer
    pagination_class = StandardResultsSetPagination

    ordering = ["id"]

    filter_backends = [
        DjangoFilterBackend,
        OrderingFilter,
    ]

    def get_queryset(self):
        userSearch_query = self.request.query_params.get("userSearch", "").lower()
        queryset = CustomUser.objects.annotate(foods_count=Count("foods")).exclude(
            is_superuser=True
        )

        users_param = self.request.query_params.get("user", None)

        if users_param:
            try:
                user_ids = [
                    int(uid) for uid in users_param.split(",") if uid.strip().isdigit()
                ]
                queryset = queryset.filter(id__in=user_ids)
            except Exception as e:
                logger.error(f"Chyba pri spracovaní vyhľadávania užívateľa: {e}")

        if userSearch_query:
            try:
                clean_query = remove_accents(userSearch_query.lower())

                queryset = queryset.filter(
                    Q(first_name__icontains=clean_query)
                    | Q(last_name__icontains=clean_query)
                )

            except Exception as e:
                logger.error(f"Chyba pri vyhľadávaní užívateľa: {e}")

        return queryset

    def list(self, request, *args, **kwargs):
        response = super().list(request, *args, **kwargs)

        return response


class UsersInclSuperuserViewSet(viewsets.ModelViewSet):
    permission_classes = (IsAuthenticated,)
    serializer_class = UsersSerializer
    pagination_class = StandardResultsSetPagination

    ordering = ["id"]

    filter_backends = [
        DjangoFilterBackend,
        OrderingFilter,
    ]

    def get_queryset(self):
        userSearch_query = self.request.query_params.get("userSearch", "").lower()
        queryset = CustomUser.objects.annotate(foods_count=Count("foods"))

        users_param = self.request.query_params.get("user", None)

        if users_param:
            try:
                user_ids = [
                    int(uid) for uid in users_param.split(",") if uid.strip().isdigit()
                ]
                queryset = queryset.filter(id__in=user_ids)
            except Exception as e:
                logger.error(f"Chyba pri spracovaní vyhľadávania užívateľa: {e}")

        if userSearch_query:
            try:
                clean_query = remove_accents(userSearch_query.lower())

                queryset = queryset.filter(
                    Q(first_name__icontains=clean_query)
                    | Q(last_name__icontains=clean_query)
                )

            except Exception as e:
                logger.error(f"Chyba pri vyhľadávaní užívateľa: {e}")
        return queryset

    def list(self, request, *args, **kwargs):
        response = super().list(request, *args, **kwargs)
        try:
            activities = [
                {"value": val, "label": val}
                for key, val in ActionTypes.__dict__.items()
                if isinstance(val, str) and not key.startswith("__")
            ]
        except Exception:
            activities = []
            logger.warning("Nepodarilo sa načítať ActionTypes, vraciam prázdny zoznam.")

        response.data["activities"] = activities

        return response


class StepsViewSet(viewsets.ModelViewSet):
    permission_classes = (IsAuthenticated,)
    serializer_class = StepSerializer
    queryset = Steps.live_objects.all()

    def get_queryset(self):
        queryset = super().get_queryset()
        food_id = self.request.query_params.get("food")
        if food_id:
            try:
                clean_food_id = int(food_id)
                queryset = queryset.filter(food__id=clean_food_id)
            except (ValueError, TypeError):
                logger.warning(f"Neplatné ID receptu vo filtri steps: {food_id}")
                return queryset.none()

        return queryset


class StepsRestoreViewSet(viewsets.ModelViewSet):
    permission_classes = (IsAuthenticated,)
    serializer_class = StepSerializer
    queryset = Steps.objects.all()

    def get_queryset(self):
        queryset = super().get_queryset()
        food_id = self.request.query_params.get("food")
        if food_id:
            try:
                clean_food_id = int(food_id)
                queryset = queryset.filter(food__id=clean_food_id)
            except (ValueError, TypeError):
                logger.warning(
                    f"Neplatné food_id pri pokuse o obnovu krokov: {food_id}"
                )
                return queryset.none()

        return queryset


class UrlViewSet(viewsets.ModelViewSet):
    permission_classes = (IsAuthenticated,)
    serializer_class = UrlSerializer
    queryset = Url.live_objects.all()

    def get_queryset(self):
        queryset = super().get_queryset()
        food_id = self.request.query_params.get("food")
        if food_id:
            try:
                clean_food_id = int(food_id)
                queryset = queryset.filter(food__id=clean_food_id)
            except (ValueError, TypeError):
                logger.warning(
                    f"Neplatné food_id pri URL filtri: {food_id} | Užívateľ: {self.request.user.email}"
                )
                return queryset.none()

        return queryset


class UrlRestoreViewSet(viewsets.ModelViewSet):
    permission_classes = (IsAuthenticated,)
    serializer_class = UrlSerializer
    queryset = Url.objects.all()

    def get_queryset(self):
        queryset = super().get_queryset()
        food_id = self.request.query_params.get("food")
        if food_id:
            try:
                clean_food_id = int(food_id)
                queryset = queryset.filter(food__id=clean_food_id)
            except (ValueError, TypeError):
                logger.warning(
                    f"Neplatné food_id pri pokuse o obnovu URL: {food_id} | Užívateľ: {self.request.user.email}"
                )
                return queryset.none()
        return queryset


class IngredientsViewSet(viewsets.ModelViewSet):
    permission_classes = (IsAuthenticated,)
    serializer_class = IngredientsSerializer
    queryset = Ingredients.live_objects.all()

    def perform_create(self, serializer):
        with transaction.atomic():
            serializer.save()

    def perform_update(self, serializer):
        with transaction.atomic():
            serializer.save()

    def perform_destroy(self, instance):
        try:
            with transaction.atomic():
                instance.delete()
        except ProtectedError:
            logger.info(
                f"Užívateľ {self.request.user.email} sa pokúsil vymazať ingredienciu ID={instance.id} ktora sa používa."
            )
            raise ValidationError(
                {
                    "detail": "Túto ingredienciu nie je možné vymazať, je naviazaná na recepty."
                }
            )
        except Exception as e:
            logger.error(
                f"Kritická chyba pri mazaní ingrediencie ID={instance.id}: {str(e)}",
                exc_info=True,
            )
            raise ValidationError({"detail": "Chyba na serveri pri mazaní."})


class IngredientViewSet(viewsets.ModelViewSet):
    permission_classes = (IsAuthenticated,)
    serializer_class = IngredientSerializer
    queryset = Ingredient.objects.all()
    filter_backends = [
        DjangoFilterBackend,
        SearchFilter,
        OrderingFilter,
    ]
    filterset_fields = ["ingredient"]

    search_fields = ["ingredient"]
    ordering_fields = ["ingredient"]
    ordering = ["ingredient"]

    def get_queryset(self):
        queryset = Ingredient.objects.all()
        search_query = self.request.query_params.get("search", None)

        if search_query:
            clean_query = remove_accents(search_query.lower())

            return queryset.filter(ingredient__icontains=clean_query)

        return queryset

    def perform_create(self, serializer):
        with transaction.atomic():
            serializer.save()

    def perform_update(self, serializer):
        with transaction.atomic():
            serializer.save()

    def perform_destroy(self, instance):
        with transaction.atomic():
            instance.delete()


class UnitViewSet(viewsets.ModelViewSet):
    permission_classes = (IsAuthenticated,)
    serializer_class = UnitSerializer
    queryset = Unit.objects.all().order_by("position")

    @action(detail=False, methods=["put"])
    def update_positions(self, request):
        data = request.data

        if not isinstance(data, list):
            return Response(
                {"detail": "Očakáva sa zoznam jednotiek."},
                status=status.HTTP_400_BAD_REQUEST,
            )
        try:
            with transaction.atomic():
                for item in data:
                    unit_id = int(item["id"])
                    updated = Unit.objects.filter(id=unit_id).update(
                        position=item.get("position"),
                        zeroAllowed=item.get("zeroAllowed", False),
                    )
                    if updated == 0:
                        raise ValueError(f"Jednotka s ID {unit_id} neexistuje.")

        except (ValueError, TypeError, KeyError) as e:
            logger.warning(
                f"Neplatné dáta pri update_positions od užívateľa {request.user.email}: {str(e)}"
            )
            return Response(
                {"detail": "Neplatný formát dát alebo neexistujúce ID."},
                status=status.HTTP_400_BAD_REQUEST,
            )
        except Exception as e:
            logger.error(
                f"Kritická chyba pri update_positions: {str(e)}", exc_info=True
            )
            return Response(
                {"detail": "Chyba na serveri."},
                status=status.HTTP_500_INTERNAL_SERVER_ERROR,
            )

        serializer = self.get_serializer(self.get_queryset(), many=True)
        return Response(serializer.data, status=status.HTTP_200_OK)

    def put(self, request, *args, **kwargs):
        return self.update_positions(request)


class SocialMediaViewSet(viewsets.ModelViewSet):
    permission_classes = (IsAuthenticated,)
    serializer_class = SocialMediaSerializer
    queryset = SocialMedia.objects.all().order_by("position")

    def destroy(self, request, *args, **kwargs):
        try:
            return super().destroy(request, *args, **kwargs)
        except ProtectedError:
            return Response(
                {
                    "detail": "Túto sociálnu sieť nie je možné vymazať, pretože je priradená niektorému z používateľov."
                },
                status=status.HTTP_409_CONFLICT,
            )

    @action(detail=False, methods=["put"])
    def update_positions(self, request):
        data = request.data

        if not isinstance(data, list):
            return Response(
                {"detail": "Očakáva sa zoznam sociálnych sietí."},
                status=status.HTTP_400_BAD_REQUEST,
            )
        try:
            with transaction.atomic():
                for item in data:
                    unit_id = int(item["id"])
                    updated = SocialMedia.objects.filter(id=unit_id).update(
                        position=item.get("position"),
                    )
                    if updated == 0:
                        raise ValueError(f"Sociálna sieť s ID {unit_id} neexistuje.")

        except (ValueError, TypeError, KeyError) as e:
            logger.warning(
                f"Neplatné dáta pri update_positions od užívateľa {request.user.email}: {str(e)}"
            )
            return Response(
                {"detail": "Neplatný formát dát alebo neexistujúce ID."},
                status=status.HTTP_400_BAD_REQUEST,
            )
        except Exception as e:
            logger.error(
                f"Kritická chyba pri update_positions: {str(e)}", exc_info=True
            )
            return Response(
                {"detail": "Chyba na serveri."},
                status=status.HTTP_500_INTERNAL_SERVER_ERROR,
            )

        serializer = self.get_serializer(self.get_queryset(), many=True)
        return Response(serializer.data, status=status.HTTP_200_OK)

    def put(self, request, *args, **kwargs):
        return self.update_positions(request)


class ImageFoodViewSet(viewsets.ModelViewSet):
    permission_classes = (IsAuthenticated,)
    serializer_class = ImageFoodSerializer
    queryset = ImageFood.live_objects.all()

    def get_queryset(self):
        qs = ImageFood.live_objects.all()

        food_id = self.request.query_params.get("food")
        if food_id:
            try:
                qs = qs.filter(food__id=food_id)
            except (ValueError, TypeError):
                logger.warning(f"Neplatné food_id pri filtri obrázkov: {food_id}")
                return qs.none()

        return qs

    def perform_create(self, serializer):
        food_id = self.request.data.get("food")
        image_obj = self.request.data.get("image")

        if not food_id or not image_obj:
            serializer.save()
            return

        if ImageFood.live_objects.filter(
            food_id=food_id, image__icontains=image_obj.name
        ).exists():
            return

        with transaction.atomic():
            serializer.save()


class ImageFoodRestoreViewSet(viewsets.ModelViewSet):
    permission_classes = (IsAuthenticated,)
    serializer_class = ImageFoodSerializer
    queryset = ImageFood.objects.all()

    def get_queryset(self):
        queryset = super().get_queryset()
        food_id = self.request.query_params.get("food")
        if food_id:
            try:
                queryset = queryset.filter(food__id=food_id)
            except (ValueError, TypeError):
                logger.warning(
                    f"Neplatné food_id pri obnove obrázkov: {food_id} | Užívateľ: {self.request.user.email}"
                )
                return queryset.none()

        return queryset

    def perform_update(self, serializer):
        with transaction.atomic():
            new_date = self.request.data.get("deleted_at")
            if new_date:
                serializer.instance.deleted_at = new_date
                serializer.instance.save()
            else:
                serializer.save()


class IngredientsGroupRestoreViewSet(viewsets.ModelViewSet):
    permission_classes = (IsAuthenticated,)
    serializer_class = IngredientsGroupSerializer
    queryset = IngredientsGroup.objects.all()

    def get_queryset(self):
        queryset = super().get_queryset()
        food_id = self.request.query_params.get("food")
        if food_id:
            try:
                queryset = queryset.filter(food__id=food_id)
            except (ValueError, TypeError):
                logger.warning(f"Neplatné food_id pri obnove skupiny: {food_id}")
                return queryset.none()
        return queryset

    def perform_update(self, serializer):
        with transaction.atomic():
            instance = serializer.save()
            is_deleted = self.request.data.get("is_deleted")
            new_deleted_at = self.request.data.get("deleted_at")

            if is_deleted is False:
                instance.ingredients.all().update(is_deleted=False, deleted_at=None)
            elif new_deleted_at is not None:
                instance.ingredients.all().update(deleted_at=new_deleted_at)


class EmailTokenObtainPairView(TokenObtainPairView):
    serializer_class = TokenObtainPairSerializer


class UserLogoutView(APIView):
    permission_classes = [
        IsAuthenticated,
    ]

    def post(self, request):
        if not request.user.is_authenticated:
            return Response(
                {"detail": "Nie je overená právoplatnosť používateľa."},
                status=status.HTTP_401_UNAUTHORIZED,
            )
        email = request.data.get("email")
        if not email or request.user.email != email:
            return Response(
                {"detail": "Neplatný e-mail alebo relácia."},
                status=status.HTTP_400_BAD_REQUEST,
            )
        try:
            user_obj = CustomUser.objects.get(email=email)
        except CustomUser.DoesNotExist:
            return Response(
                {"detail": "Používateľ neexistuje."}, status=status.HTTP_404_NOT_FOUND
            )

        try:
            auth.logout(request)
            user_agent = request.META.get("HTTP_USER_AGENT", "")
            ua = parse(user_agent)
            if isinstance(request.user, AnonymousUser):
                log_attempt(
                    user=user_obj,
                    email=user_obj.email,
                    first_name=user_obj.first_name,
                    last_name=user_obj.last_name,
                    target_first_name="",
                    target_last_name="",
                    target_email="",
                    action=ActionTypes.ODHLASENIE,
                    is_successful=True,
                    details="",
                    ip_address=get_client_ip(request),
                    user_agent=user_agent,
                    browser=f"{ua.browser.family} {ua.browser.version_string}",
                    os=f"{ua.os.family} {ua.os.version_string}",
                    device=ua.device.family,
                )

                return Response(
                    {"detail": "Úspešne odhlásený."}, status=status.HTTP_200_OK
                )
            else:
                return Response(
                    {"detail": "Odhlásenie sa nepodarilo."},
                    status=status.HTTP_400_BAD_REQUEST,
                )
        except Exception as e:
            logging.error(f"Chyba pri odhlasovaní: {str(e)}")
            return Response(
                {"success": False, "detail": "Nastala chyba pri odhlasovaní."},
                status=status.HTTP_500_INTERNAL_SERVER_ERROR,
            )


# class CookieTokenObtainPairView(TokenObtainPairView):
#     def finalize_response(self, request, response, *args, **kwargs):
#         email = request.data["email"]
#         if email:
#             user = CustomUser.objects.get(email=email)
#             user_serializer = UsersSerializer(user)
#             response.data["user"] = user_serializer.data
#         if response.data.get("refresh"):
#             cookie_max_age = 3600 * 24 * 14
#             response.set_cookie(
#                 "refresh_token",
#                 response.data["refresh"],
#                 max_age=cookie_max_age,
#                 httponly=True,
#             )
#             del response.data["refresh"]
#         return super().finalize_response(request, response, *args, **kwargs)


class GetUser(TokenRefreshSerializer):
    token_class = RefreshToken

    def validates_user(self, attrs: Dict[str, Any]) -> Dict[str, str]:
        refresh = self.token_class(attrs["refresh"])
        user_id = refresh.payload.get(api_settings.USER_ID_CLAIM, None)
        email = CustomUser.objects.get(id=user_id)
        request = self.context.get("request")
        user_serializer = UsersSerializer(email, context={"request": request})
        return {"access": super().validate(attrs), "user": user_serializer.data}


class CookieTokenRefreshSerializer(GetUser):
    refresh = None

    def validate(self, attrs):
        attrs["refresh"] = self.context["request"].COOKIES.get("refresh")
        if attrs["refresh"]:
            return super().validates_user(attrs)
        else:
            raise InvalidToken("No valid token found in cookie 'refresh'")


class CookieTokenRefreshView(TokenRefreshView):
    serializer_class = CookieTokenRefreshSerializer

    def finalize_response(self, request, response, *args, **kwargs):
        if response.data.get("refresh"):
            response.set_cookie(
                key=settings.SIMPLE_JWT["AUTH_COOKIE_REFRESH"],
                value=response.data["refresh"],
                expires=settings.SIMPLE_JWT["REFRESH_TOKEN_LIFETIME"],
                secure=settings.SIMPLE_JWT["AUTH_COOKIE_SECURE"],
                httponly=settings.SIMPLE_JWT["AUTH_COOKIE_HTTP_ONLY"],
                samesite=settings.SIMPLE_JWT["AUTH_COOKIE_SAMESITE"],
            )
            del response.data["refresh"]

        response["X-CSRFToken"] = request.COOKIES.get("csrftoken")
        return super().finalize_response(request, response, *args, **kwargs)


def get_user_tokens(user):
    refresh = tokens.RefreshToken.for_user(user)
    return {"refresh_token": str(refresh), "access_token": str(refresh.access_token)}


@rest_decorators.api_view(["POST"])
@rest_decorators.permission_classes([])
def loginView(request):
    ip = get_client_ip(request)
    user_agent = request.META.get("HTTP_USER_AGENT", "")
    ua = parse(user_agent)

    serializer = LoginSerializer(data=request.data)
    if not serializer.is_valid():
        log_attempt(
            user="",
            email=request.data.get("email", "Neznámy"),
            first_name="",
            last_name="",
            target_first_name="",
            target_last_name="",
            target_email="",
            action=ActionTypes.PRIHLASENIE,
            is_successful=False,
            details=f"Invalid format: {serializer.errors}",
            ip_address=ip,
            user_agent=user_agent,
            browser=f"{ua.browser.family} {ua.browser.version_string}",
            os=f"{ua.os.family} {ua.os.version_string}",
            device=ua.device.family,
        )

        return response.Response(
            {
                "message": "Chýbajúce údaje alebo nesprávny formát.",
                "errors": serializer.errors,
            },
            status=status.HTTP_400_BAD_REQUEST,
        )

    email = serializer.validated_data["email"]
    password = serializer.validated_data["password"]
    try:
        user_obj = CustomUser.objects.filter(email=email).first()
    except CustomUser.DoesNotExist:
        return Response(
            {"detail": "Používateľ neexistuje."}, status=status.HTTP_404_NOT_FOUND
        )

    user_exists = user_obj is not None
    first_name = user_obj.first_name if user_obj else ""
    last_name = user_obj.last_name if user_obj else ""

    user = authenticate(email=email, password=password)
    if user is not None:
        user_logged_in.send(sender=user.__class__, request=request, user=user)
        if not user.is_active:
            log_attempt(
                user=user,
                email=email,
                first_name=first_name,
                last_name=last_name,
                target_first_name="",
                target_last_name="",
                target_email="",
                action=ActionTypes.PRIHLASENIE,
                is_successful=False,
                details="Účet deaktivovaný",
                ip_address=ip,
                user_agent=user_agent,
                browser=f"{ua.browser.family} {ua.browser.version_string}",
                os=f"{ua.os.family} {ua.os.version_string}",
                device=ua.device.family,
            )

            return response.Response(
                {"message": "Účet je deaktivovaný."},
                status=status.HTTP_401_UNAUTHORIZED,
            )
        log_attempt(
            user=user,
            email=email,
            first_name=first_name,
            last_name=last_name,
            target_first_name="",
            target_last_name="",
            target_email="",
            action=ActionTypes.PRIHLASENIE,
            is_successful=True,
            details="",
            ip_address=ip,
            user_agent=user_agent,
            browser=f"{ua.browser.family} {ua.browser.version_string}",
            os=f"{ua.os.family} {ua.os.version_string}",
            device=ua.device.family,
        )

        user_with_counts = get_annotated_user(user.id)

        tokens = get_user_tokens(user_with_counts)
        res = response.Response(
            {
                "success": True,
            },
            status=status.HTTP_200_OK,
        )
        res.set_cookie(
            key=settings.SIMPLE_JWT["AUTH_COOKIE"],
            value=tokens["access_token"],
            expires=settings.SIMPLE_JWT["ACCESS_TOKEN_LIFETIME"],
            secure=settings.SIMPLE_JWT["AUTH_COOKIE_SECURE"],
            httponly=settings.SIMPLE_JWT["AUTH_COOKIE_HTTP_ONLY"],
            samesite=settings.SIMPLE_JWT["AUTH_COOKIE_SAMESITE"],
        )

        res.set_cookie(
            key=settings.SIMPLE_JWT["AUTH_COOKIE_REFRESH"],
            value=tokens["refresh_token"],
            expires=settings.SIMPLE_JWT["REFRESH_TOKEN_LIFETIME"],
            secure=settings.SIMPLE_JWT["AUTH_COOKIE_SECURE"],
            httponly=settings.SIMPLE_JWT["AUTH_COOKIE_HTTP_ONLY"],
            samesite=settings.SIMPLE_JWT["AUTH_COOKIE_SAMESITE"],
        )

        res.data = {"access_token": tokens.get("access_token")}

        user_serializer = UsersSerializer(
            user_with_counts, context={"request": request}
        )

        res.data["user"] = user_serializer.data

        res["X-CSRFToken"] = csrf.get_token(request)
        return res
    else:
        if user_exists:
            details = "Nesprávne heslo"
        else:
            details = "Neexistujúci používateľ"
        log_attempt(
            user=user_obj if user_obj else None,
            email=email,
            first_name=first_name,
            last_name=last_name,
            target_first_name="",
            target_last_name="",
            target_email="",
            action=ActionTypes.PRIHLASENIE,
            is_successful=False,
            details=details,
            ip_address=ip,
            user_agent=user_agent,
            browser=f"{ua.browser.family} {ua.browser.version_string}",
            os=f"{ua.os.family} {ua.os.version_string}",
            device=ua.device.family,
        )

    raise rest_exceptions.AuthenticationFailed("Zadaný email alebo heslo je neplatné!")


def get_client_ip(request):
    x_forwarded_for = request.META.get("HTTP_X_FORWARDED_FOR")
    if x_forwarded_for:
        return x_forwarded_for.split(",")[0]
    return request.META.get("REMOTE_ADDR")


@method_decorator(csrf_protect, name="dispatch")
class ForgotPassword(APIView):
    permission_classes = (AllowAny,)

    def post(self, request, *args, **kwargs):
        email = request.data.get("email")

        ip_address = get_client_ip(request)
        user_agent = request.META.get("HTTP_USER_AGENT", "")
        ua = parse(user_agent)
        try:
            user = CustomUser.objects.filter(email=email).first()
        except CustomUser.DoesNotExist:
            return Response(
                {"detail": "Používateľ neexistuje."}, status=status.HTTP_404_NOT_FOUND
            )

        if not email:
            return Response(
                {"message": "E-mail chýba v požiadavke."},
                status=status.HTTP_400_BAD_REQUEST,
            )
        if user is None:
            log_attempt(
                user=None,
                email=email,
                first_name="",
                last_name="",
                target_first_name="",
                target_last_name="",
                target_email="",
                action=ActionTypes.VYZIADANIE_HESLA,
                is_successful=False,
                details="Pokus o obnovu pre neexistujúci e-mail",
                ip_address=ip_address,
                user_agent=user_agent,
                browser=f"{ua.browser.family} {ua.browser.version_string}",
                os=f"{ua.os.family} {ua.os.version_string}",
                device=ua.device.family,
            )
            return Response(
                {"message": "Zadaný email nie je registrovaný."},
                status=status.HTTP_400_BAD_REQUEST,
            )

        log_attempt(
            user=user,
            email=email,
            first_name=user.first_name,
            last_name=user.last_name,
            target_first_name="",
            target_last_name="",
            target_email="",
            action=ActionTypes.VYZIADANIE_HESLA,
            is_successful=True,
            details="Obnova hesla",
            ip_address=ip_address,
            user_agent=user_agent,
            browser=f"{ua.browser.family} {ua.browser.version_string}",
            os=f"{ua.os.family} {ua.os.version_string}",
            device=ua.device.family,
        )
        new_password_reset = PasswordReset(user=user)
        new_password_reset.save()
        frontend_base = getattr(
            settings, "FRONTEND_URL", "http://localhost:3000"
        ).rstrip("/")
        reset_password = "reset-password"
        full_password_reset_url = (
            f"{frontend_base}/{reset_password}?token={new_password_reset.reset_id}"
        )
        subject = "Obnova hesla - RodinnéRecepty.sk"

        email_body = f"""
Dobrý deň,

dostali sme požiadavku na zmenu hesla k vášmu účtu na portáli RodinnéRecepty.sk.

Ak si prajete vytvoriť nové heslo, kliknite na nasledujúci odkaz:

{full_password_reset_url}

Tento odkaz je platný nasledujúcich 60 minút. Ak si heslo v tomto čase neresetujete, odkaz vyprší a budete musieť požiadať o nový.

Pokiaľ ste o zmenu hesla nežiadali, môžete tento e-mail pokojne ignorovať. Vaše heslo zostane nezmenené a váš účet je v bezpečí.

S pozdravom,
Tím Rodinné Recepty
--------------------------------------------------
Toto je automaticky generovaný e-mail, neodpovedajte naň.
"""

        email_message = EmailMessage(
            subject, email_body, settings.EMAIL_HOST_USER, [email]
        )
        email_message.send(fail_silently=False)

        return Response(
            status=status.HTTP_200_OK,
            data={
                "message": "Zaslali sme vám pokyny na obnovu hesla. Prosím skontrolujte si svoju emailovú schránku.",
            },
        )


@method_decorator(ensure_csrf_cookie, name="dispatch")
class GetCSRFToken(APIView):
    permission_classes = (permissions.AllowAny,)

    def get(self, request, format=None):
        return Response({"success": "CSRF cookie set"})


@method_decorator(csrf_protect, name="dispatch")
class ResetPassword(APIView):
    permission_classes = (AllowAny,)

    def _perform_log(self, request, user, is_success, details):
        user_agent = request.META.get("HTTP_USER_AGENT", "")
        ua = parse(user_agent)

        # TU voláš tú svoju funkciu z utils.py
        log_attempt(
            user=user,
            email=user.email,
            first_name=user.first_name,
            last_name=user.last_name,
            target_first_name="",
            target_last_name="",
            target_email="",
            action=ActionTypes.RESET_HESLA,
            is_successful=is_success,
            details=details,
            ip_address=get_client_ip(request),
            user_agent=user_agent,
            browser=f"{ua.browser.family} {ua.browser.version_string}",
            os=f"{ua.os.family} {ua.os.version_string}",
            device=ua.device.family,
        )

    def post(self, request):
        data = request.data

        password = data["password"]
        confirm_password = data["confirm_password"]
        reset_id = data["reset_id"]

        if not reset_id or not password or not confirm_password:
            return Response(
                {"success": False, "message": "Chýbajú povinné údaje."},
                status=status.HTTP_400_BAD_REQUEST,
            )
        try:
            password_reset_id = PasswordReset.objects.get(reset_id=reset_id)
            user = password_reset_id.user

            user_agent = request.META.get("HTTP_USER_AGENT", "")
            ua = parse(user_agent)
            if password != confirm_password:
                self._perform_log(request, user, False, "Hesla sa nezhodujú")
                # log_attempt(
                #     user=user,
                #     email=user.email,
                #     first_name=user.first_name,
                #     last_name=user.last_name,
                #     target_first_name="",
                #     target_last_name="",
                #     target_email="",
                #     action=ActionTypes.RESET_HESLA,
                #     is_successful=False,
                #     details="Hesla sa nezhodujú",
                #     ip_address=get_client_ip(request),
                #     user_agent=user_agent,
                #     browser=f"{ua.browser.family} {ua.browser.version_string}",
                #     os=f"{ua.os.family} {ua.os.version_string}",
                #     device=ua.device.family,
                # )
                return Response(
                    data={"success": False, "message": "Hesla sa nezhodujú"},
                    status=status.HTTP_409_CONFLICT,
                )
            if len(password) < 8:
                self._perform_log(request, user, False, "Heslo musi mat aspon 8 znakov")
                # log_attempt(
                #     user=user,
                #     email=user.email,
                #     first_name=user.first_name,
                #     last_name=user.last_name,
                #     target_first_name="",
                #     target_last_name="",
                #     target_email="",
                #     action=ActionTypes.RESET_HESLA,
                #     is_successful=False,
                #     details="Heslo musi mat aspon 8 znakov",
                #     ip_address=get_client_ip(request),
                #     user_agent=user_agent,
                #     browser=f"{ua.browser.family} {ua.browser.version_string}",
                #     os=f"{ua.os.family} {ua.os.version_string}",
                #     device=ua.device.family,
                # )
                return Response(
                    data={
                        "success": False,
                        "message": "Heslo musi mat aspon 8 znakov",
                    },
                    status=status.HTTP_409_CONFLICT,
                )
            expiration_time = password_reset_id.created_when + timezone.timedelta(
                hours=1
            )
            if timezone.now() > expiration_time:
                password_reset_id.delete()
                self._perform_log(request, user, False, "Čas na zmenu hesla vypršal")
                # log_attempt(
                #     user=user,
                #     email=user.email,
                #     first_name=user.first_name,
                #     last_name=user.last_name,
                #     target_first_name="",
                #     target_last_name="",
                #     target_email="",
                #     action=ActionTypes.RESET_HESLA,
                #     is_successful=False,
                #     details="Čas na zmenu hesla vypršal",
                #     ip_address=get_client_ip(request),
                #     user_agent=user_agent,
                #     browser=f"{ua.browser.family} {ua.browser.version_string}",
                #     os=f"{ua.os.family} {ua.os.version_string}",
                #     device=ua.device.family,
                # )
                return Response(
                    data={"success": False, "message": "Čas na zmenu hesla vypršal"},
                    status=status.HTTP_408_REQUEST_TIMEOUT,
                )

            user.set_password(password)
            user.save()
            password_reset_id.delete()
            self._perform_log(request, user, True, "Heslo úspešne zmenené")
            # log_attempt(
            #     user=user,
            #     email=user.email,
            #     first_name=user.first_name,
            #     last_name=user.last_name,
            #     target_first_name="",
            #     target_last_name="",
            #     target_email="",
            #     action=ActionTypes.RESET_HESLA,
            #     is_successful=True,
            #     details="Heslo úspešne zmenené",
            #     ip_address=get_client_ip(request),
            #     user_agent=user_agent,
            #     browser=f"{ua.browser.family} {ua.browser.version_string}",
            #     os=f"{ua.os.family} {ua.os.version_string}",
            #     device=ua.device.family,
            # )
            return Response(
                data={
                    "success": True,
                    "message": "Nové heslo bol uložené. Môžte sa prihlásiť",
                },
                status=status.HTTP_200_OK,
            )

        except PasswordReset.DoesNotExist:
            return Response(
                {"success": False, "message": "Neplatný alebo expirovaný token."},
                status=status.HTTP_404_NOT_FOUND,
            )


@method_decorator(csrf_protect, name="dispatch")
class ChangePassword(APIView):
    permission_classes = (IsAuthenticated,)

    def _perform_log(self, request, user, is_success, details):
        user_agent = request.META.get("HTTP_USER_AGENT", "")
        ua = parse(user_agent)

        log_attempt(
            user=user,
            email=user.email,
            first_name=user.first_name,
            last_name=user.last_name,
            target_first_name="",
            target_last_name="",
            target_email="",
            action=ActionTypes.ZMENA_HESLA,
            is_successful=is_success,
            details=details,
            ip_address=get_client_ip(request),
            user_agent=user_agent,
            browser=f"{ua.browser.family} {ua.browser.version_string}",
            os=f"{ua.os.family} {ua.os.version_string}",
            device=ua.device.family,
        )

    def post(self, request):
        user = request.user
        data = request.data
        old_password = data["old_password"]
        password = data["password"]
        confirm_password = data["confirm_password"]

        try:
            is_valid_password = user.check_password(old_password)

            if not is_valid_password:
                self._perform_log(request, user, False, "Pôvodné heslo je nesprávne")
                # log_attempt(
                #     user=user,
                #     email=user.email,
                #     first_name=user.first_name,
                #     last_name=user.last_name,
                #     target_first_name="",
                #     target_last_name="",
                #     target_email="",
                #     action=ActionTypes.ZMENA_HESLA,
                #     is_successful=False,
                #     details="Hesla sa nezhodujú",
                #     ip_address=get_client_ip(request),
                #     user_agent=user_agent,
                #     browser=f"{ua.browser.family} {ua.browser.version_string}",
                #     os=f"{ua.os.family} {ua.os.version_string}",
                #     device=ua.device.family,
                # )
                return Response(
                    data={"success": False, "message": "Pôvodné heslo je nesprávne"},
                    status=status.HTTP_409_CONFLICT,
                )
            if password != confirm_password:
                self._perform_log(request, user, False, "Požadované hesla sa nezhodujú")
                # log_attempt(
                #     user=user,
                #     email=user.email,
                #     first_name=user.first_name,
                #     last_name=user.last_name,
                #     target_first_name="",
                #     target_last_name="",
                #     target_email="",
                #     action=ActionTypes.ZMENA_HESLA,
                #     is_successful=False,
                #     details="Hesla sa nezhodujú",
                #     ip_address=get_client_ip(request),
                #     user_agent=user_agent,
                #     browser=f"{ua.browser.family} {ua.browser.version_string}",
                #     os=f"{ua.os.family} {ua.os.version_string}",
                #     device=ua.device.family,
                # )
                return Response(
                    data={"success": False, "message": "Požadované hesla sa nezhodujú"},
                    status=status.HTTP_409_CONFLICT,
                )
            if len(password) < 8:
                self._perform_log(request, user, False, "Heslo musi mat aspon 8 znakov")
                # log_attempt(
                #     user=user,
                #     email=user.email,
                #     first_name=user.first_name,
                #     last_name=user.last_name,
                #     target_first_name="",
                #     target_last_name="",
                #     target_email="",
                #     action=ActionTypes.ZMENA_HESLA,
                #     is_successful=False,
                #     details="Heslo musi mat aspon 8 znakov",
                #     ip_address=get_client_ip(request),
                #     user_agent=user_agent,
                #     browser=f"{ua.browser.family} {ua.browser.version_string}",
                #     os=f"{ua.os.family} {ua.os.version_string}",
                #     device=ua.device.family,
                # )
                return Response(
                    data={
                        "success": False,
                        "message": "Heslo musi mat aspon 8 znakov",
                    },
                    status=status.HTTP_409_CONFLICT,
                )

            user.set_password(password)
            user.save()
            self._perform_log(request, user, True, "Heslo úspešne zmenené")
            # log_attempt(
            #     user=user,
            #     email=user.email,
            #     first_name=user.first_name,
            #     last_name=user.last_name,
            #     target_first_name="",
            #     target_last_name="",
            #     target_email="",
            #     action=ActionTypes.ZMENA_HESLA,
            #     is_successful=True,
            #     details="Heslo úspešne zmenené",
            #     ip_address=get_client_ip(request),
            #     user_agent=user_agent,
            #     browser=f"{ua.browser.family} {ua.browser.version_string}",
            #     os=f"{ua.os.family} {ua.os.version_string}",
            #     device=ua.device.family,
            # )
            return Response(
                data={
                    "success": True,
                    "message": "Nové heslo bolo uložené.",
                },
                status=status.HTTP_200_OK,
            )

        except PasswordReset.DoesNotExist:
            return Response(
                {"success": False, "message": "Neplatný alebo expirovaný token."},
                status=status.HTTP_404_NOT_FOUND,
            )


@method_decorator(csrf_protect, name="dispatch")
class RegisterNewAccount(APIView):
    permission_classes = (IsAuthenticated,)

    def post(self, request):
        try:
            admin_user = CustomUser.objects.get(pk=request.user.pk)
        except CustomUser.DoesNotExist:
            return Response(
                {"success": False, "message": "Vaša relácia nie je platná."},
                status=status.HTTP_401_UNAUTHORIZED,
            )
        data = self.request.data
        target_first_name = data.get("target_first_name")
        target_last_name = data.get("target_last_name")
        target_email = data.get("target_email")

        user_agent = request.META.get("HTTP_USER_AGENT", "")
        ua = parse(user_agent)

        requested_user = CustomUser.objects.filter(email=target_email).first()
        if requested_user:
            log_attempt(
                user=admin_user,
                email=admin_user.email,
                first_name=admin_user.first_name,
                last_name=admin_user.last_name,
                target_first_name=requested_user.first_name,
                target_last_name=requested_user.last_name,
                target_email=requested_user.email,
                action=ActionTypes.REGISTRACIA,
                is_successful=False,
                details=f"Účet s emailom: '{target_email} ' je už registrovaný",
                ip_address=get_client_ip(request),
                user_agent=user_agent,
                browser=f"{ua.browser.family} {ua.browser.version_string}",
                os=f"{ua.os.family} {ua.os.version_string}",
                device=ua.device.family,
            )
            return Response(
                data={
                    "success": False,
                    "message": f"Účet s emailom: '{target_email} ' je už registrovaný!",
                },
                status=status.HTTP_409_CONFLICT,
            )
        else:
            try:
                with transaction.atomic():
                    password = CustomUser.objects.make_random_password(12)
                    new_user = CustomUser.objects.create_user(
                        first_name=target_first_name,
                        last_name=target_last_name,
                        email=target_email,
                        password=password,
                    )

            except Exception as e:
                logger.error(f"Chyba pri registrácii nového užívateľa: {str(e)}")
                log_attempt(
                    user=admin_user,
                    email=admin_user.email,
                    first_name=admin_user.first_name,
                    last_name=admin_user.last_name,
                    target_first_name=new_user.first_name,
                    target_last_name=new_user.last_name,
                    target_email=new_user.email,
                    action=ActionTypes.REGISTRACIA,
                    is_successful=False,
                    details=f"Chyba pri registrácii nového užívateľa: {str(e)}",
                    ip_address=get_client_ip(request),
                    user_agent=user_agent,
                    browser=f"{ua.browser.family} {ua.browser.version_string}",
                    os=f"{ua.os.family} {ua.os.version_string}",
                    device=ua.device.family,
                )
                return Response(
                    data={"success": False, "message": "Chyba databázy"},
                    status=status.HTTP_500_INTERNAL_SERVER_ERROR,
                )

            frontend_base = getattr(
                settings, "FRONTEND_URL", "http://localhost:3000"
            ).rstrip("/")
            reset_password = "login"
            full_password_reset_url = f"{frontend_base}/{reset_password}/"
            subject = "Vytvorenie používateľského konta – RodinnéRecepty.sk"
            email_body = f"""
    Vážený/á {new_user.first_name} {new_user.last_name},

    týmto Vám oznamujeme, že Vám bol vytvorený prístup do systému na portáli RodinnéRecepty.sk. Vaše používateľské konto je od tohto momentu aktívne a pripravené na používanie.

    Vaše prihlasovacie údaje:
    --------------------------------------------------
    Meno a priezvisko: {new_user.first_name} {new_user.last_name}
    Prihlasovací e-mail: {new_user.email}
    Dočasné prístupové heslo: {password}
    --------------------------------------------------

    Z bezpečnostných dôvodov Vás žiadame, aby ste si toto dočasné heslo zmenili pri prvom prihlásení. Nové heslo si môžete nastaviť po kliknutí na nasledujúci odkaz:

    {full_password_reset_url}

    Po zmene hesla budete môcť plne využívať všetky funkcie portálu, pridávať vlastné recepty a spravovať históriu Vašich rodinných receptov.

    V prípade technických otázok môžete kontaktovať administrátora odpoveďou na tento e-mail.

    S pozdravom,
    Admin 
    RodinnéRecepty.sk
    """

            email_message = EmailMessage(
                subject,
                email_body,
                settings.EMAIL_HOST_USER,
                [target_email],
            )
            try:
                email_message.send(fail_silently=False)

            except Exception as e:
                error_report = str(e)
                logger.error(
                    f"Účet nebol vytvorený, e-mail novému užívateľovi na {target_email} nebol doručený. Chyba: {error_report}"
                )

                log_attempt(
                    user=admin_user,
                    email=admin_user.email,
                    first_name=admin_user.first_name,
                    last_name=admin_user.last_name,
                    target_first_name=target_first_name,
                    target_last_name=target_last_name,
                    target_email=target_email,
                    action=ActionTypes.REGISTRACIA,
                    is_successful=False,
                    details=f"Účet nebol vytvorený, e-mail novému užívateľovi nebol doručený. Chyba: {error_report}",
                    ip_address=get_client_ip(request),
                    user_agent=user_agent,
                    browser=f"{ua.browser.family} {ua.browser.version_string}",
                    os=f"{ua.os.family} {ua.os.version_string}",
                    device=ua.device.family,
                )
                return Response(
                    data={
                        "success": False,
                        "message": f"Účet nebol vytvorený, e-mail novému užívateľovi nebol doručený. Chyba: {error_report}",
                    },
                    status=status.HTTP_500_INTERNAL_SERVER_ERROR,
                )
            log_attempt(
                user=admin_user,
                email=admin_user.email,
                first_name=admin_user.first_name,
                last_name=admin_user.last_name,
                target_first_name=new_user.first_name,
                target_last_name=new_user.last_name,
                target_email=new_user.email,
                action=ActionTypes.REGISTRACIA,
                is_successful=True,
                details="Nový účet bol vytvorený , e-mail bol odoslaný.",
                ip_address=get_client_ip(request),
                user_agent=user_agent,
                browser=f"{ua.browser.family} {ua.browser.version_string}",
                os=f"{ua.os.family} {ua.os.version_string}",
                device=ua.device.family,
            )

            return Response(
                data={
                    "success": True,
                    "message": "Nový účet pre bol vytvorený, email novému užívateľovi bol doručený",
                },
                status=status.HTTP_201_CREATED,
            )


class RecipeEmailSubmit(APIView):
    permission_classes = (IsAuthenticated,)

    def post(self, request, pk=None):
        try:
            food = (
                Foods.objects.prefetch_related(
                    "ingredientsGroup__ingredients__ingredientName",
                    "ingredientsGroup__ingredients__units",
                    "steps",
                )
                .distinct()
                .get(pk=pk)
            )
        except Foods.DoesNotExist:
            return Response(
                {"error": "Recept sa nenašiel."}, status=status.HTTP_404_NOT_FOUND
            )

        email_recipient = request.data.get("to_email")
        custom_message = request.data.get("message", "")
        user_email = request.data.get("from_email")

        if not email_recipient:
            return Response(
                {"error": "Email príjemcu je povinný."},
                status=status.HTTP_400_BAD_REQUEST,
            )

        lines = []

        if custom_message:
            lines.append(f"{custom_message}\n")

        lines.append("=" * 17)
        lines.append(f"NÁZOV: {food.name.upper()}")

        lines.append("-" * 30)
        lines.append("SUROVINY:")
        seen_ingredients = set()

        for group in food.ingredientsGroup.all():
            if group.is_deleted:
                continue

            if group.groupName:
                lines.append(f"\n{group.groupName}:")
            for item in group.ingredients.all():
                if item.id not in seen_ingredients and not item.is_deleted:
                    seen_ingredients.add(item.id)
                    unit = (
                        item.units.unit if item.units and item.units.unit != "-" else ""
                    )
                    name = item.ingredientName.ingredient if item.ingredientName else ""

                    raw_qty = item.quantity if item.quantity is not None else 0

                    if raw_qty == 0:
                        qty_display = ""
                    elif float(raw_qty).is_integer():
                        qty_display = str(int(raw_qty))
                    else:
                        qty_display = str(float(raw_qty)).rstrip("0").rstrip(".")

                    lines.append(f" • {qty_display} {unit} {name}".strip())

        lines.append("-" * 30)
        lines.append("POSTUP PRÍPRAVY:")
        seen_steps = set()

        steps = food.steps.filter(is_deleted=False).order_by("id")

        for i, step in enumerate(steps, 1):
            if step.id not in seen_steps:
                seen_steps.add(step.id)
                lines.append(f"{i}. {step.step}")

        urls = food.urls.filter(is_deleted=False).order_by("id")
        if urls.exists():
            lines.append("\n" + "-" * 30)
            lines.append("ODKAZY:")
            for i, url_obj in enumerate(urls, 1):
                lines.append(f"{i}. {url_obj.url}")

        lines.append("=" * 17)
        lines.append("\n\n---\nOdoslané z portálu RodinnéRecepty.sk")
        full_body = "\n".join(lines)

        try:
            cc_list = [user_email] if user_email else []

            email_message = EmailMessage(
                subject=f"Recept: {food.name} - RodinnéRecepty.sk",
                body=full_body,
                from_email=settings.EMAIL_HOST_USER,
                to=[settings.EMAIL_HOST_USER, email_recipient],
                cc=cc_list,
                reply_to=cc_list if user_email else None,
            )

            email_message.send(fail_silently=False)

            return Response(
                {"status": "Recept bol úspešne odoslaný na zadaný e-mail."},
                status=status.HTTP_200_OK,
            )
        except Exception as e:
            return Response(
                {"error": f"Nepodarilo sa odoslať e-mail: {str(e)}"},
                status=status.HTTP_500_INTERNAL_SERVER_ERROR,
            )


def get_annotated_user(user_id):
    return CustomUser.objects.annotate(foods_count=Count("foods")).get(id=user_id)


class DeletionLogViewSet(viewsets.ReadOnlyModelViewSet):
    permission_classes = (IsAuthenticated,)
    serializer_class = DeletionLogSerializer
    pagination_class = StandardResultsSetPagination
    filter_backends = [OrderingFilter]
    ordering_fields = ["date_executed"]
    ordering = ["-date_executed"]

    def get_queryset(self):
        queryset = DeletionLog.objects.all()

        months_param = self.request.query_params.get("months", None)

        if months_param:
            months_list = months_param.split(",")

            month_filter = Q()
            for item in months_list:
                try:
                    parts = item.split("-")
                    if len(parts) != 2:
                        continue
                    year, month = parts
                    if not (year.isdigit() and month.isdigit()):
                        continue
                    if not (1 <= int(month) <= 12):
                        continue

                    month_filter |= Q(
                        date_executed__year=year, date_executed__month=month
                    )
                except ValueError:
                    continue

            if month_filter:
                queryset = queryset.filter(month_filter)

        return queryset

    def list(self, request, *args, **kwargs):
        queryset = self.filter_queryset(self.get_queryset())

        page = self.paginate_queryset(queryset)

        if page is not None:
            serializer = self.get_serializer(page, many=True)
            response = self.get_paginated_response(serializer.data)
        else:
            serializer = self.get_serializer(queryset, many=True)
            response = Response(serializer.data)

        try:
            db_dates = (
                DeletionLog.objects.annotate(month_date=TruncMonth("date_executed"))
                .values("month_date")
                .annotate(count=Count("id"))
                .order_by("-month_date")
            )

            available_dates = [
                {
                    "year": date["month_date"].year,
                    "month": date["month_date"].month,
                }
                for date in db_dates
                if date["month_date"] is not None
            ]
        except Exception as e:
            available_dates = []
            print(f"Chyba pri agregácii dát: {e}")

        if page is not None:
            response.data["available_dates"] = available_dates
        else:
            if isinstance(response.data, dict):
                response.data["available_dates"] = available_dates
            else:
                response.data = {
                    "results": response.data,
                    "available_dates": available_dates,
                }

        return response


class LoginHistoryViewSet(viewsets.ReadOnlyModelViewSet):
    permission_classes = (IsAuthenticated,)
    serializer_class = LoginHistorySerializer
    pagination_class = StandardResultsSetPagination
    filter_backends = [OrderingFilter]
    ordering_fields = ["login_time"]
    ordering = ["-login_time"]

    def get_queryset(self):
        queryset = LoginLog.objects.all()

        weeks_param = self.request.query_params.get("weeks", None)

        if weeks_param:
            weeks_list = weeks_param.split(",")
            week_filter = Q()

            for item in weeks_list:
                try:
                    parts = item.split("-")
                    if len(parts) != 2:
                        continue
                    year, week = parts

                    if year.isdigit() and week.isdigit():
                        week_filter |= Q(
                            login_time__iso_year=year, login_time__week=week
                        )
                except ValueError:
                    continue

            if week_filter:
                queryset = queryset.filter(week_filter)

        users_param = self.request.query_params.get("user", None)
        if users_param:
            try:
                user_ids = users_param.split(",")
                queryset = queryset.filter(user_id__in=user_ids)
            except Exception as e:
                logger.error(f"Chyba pri spracovaní vyhľadávania užívateľa: {e}")

        activities_param = self.request.query_params.get("action", None)
        if activities_param:
            try:
                activity_ids = activities_param.split(",")
                queryset = queryset.filter(action__in=activity_ids)
            except Exception as e:
                logger.error(f"Chyba pri spracovaní vyhľadávania aktivít: {e}")

        is_successful_param = self.request.query_params.get("is_successful")

        if is_successful_param:
            try:
                raw_values = is_successful_param.split(",")
                bool_values = []
                for val in raw_values:
                    if val.lower() == "true":
                        bool_values.append(True)
                    elif val.lower() == "false":
                        bool_values.append(False)

                queryset = queryset.filter(is_successful__in=bool_values)
            except Exception as e:
                logger.error(f"Chyba pri spracovaní vyhľadávania is_successful: {e}")

        return queryset

    def list(self, request, *args, **kwargs):
        queryset = self.filter_queryset(self.get_queryset())

        page = self.paginate_queryset(queryset)

        if page is not None:
            serializer = self.get_serializer(page, many=True)
            response = self.get_paginated_response(serializer.data)
        else:
            serializer = self.get_serializer(queryset, many=True)
            response = Response(serializer.data)

        try:
            data = (
                LoginLog.objects.annotate(
                    month=TruncMonth("login_time"), week=TruncWeek("login_time")
                )
                .values("month", "week")
                .distinct()
                .order_by("-month", "-week")
            )
            hierarchy = defaultdict(lambda: defaultdict(list))
            for entry in data:
                if entry["month"] and entry["week"]:
                    year = entry["month"].year
                    month = entry["month"].month
                    week_num = entry["week"].isocalendar()[1]
                    if week_num not in hierarchy[year][month]:
                        hierarchy[year][month].append(week_num)

            available_dates = []
            for year in sorted(hierarchy.keys(), reverse=True):
                months_list = []
                for month in sorted(hierarchy[year].keys(), reverse=True):
                    months_list.append(
                        {
                            "month": month,
                            "weeks": sorted(hierarchy[year][month], reverse=True),
                        }
                    )
                available_dates.append({"year": year, "months": months_list})

        except Exception as e:
            available_dates = []
            print(f"Chyba pri agregácii dát: {e}")

        if page is not None:
            response.data["available_dates"] = available_dates

        else:
            if isinstance(response.data, dict):
                response.data["available_dates"] = available_dates

            else:
                response.data = {
                    "results": response.data,
                    "available_dates": available_dates,
                }

        return response


class MessagesViewSet(viewsets.ModelViewSet):
    permission_classes = (IsAuthenticated,)
    serializer_class = MessageSerializer
    queryset = Message.live_objects.all()

    def get_queryset(self):
        queryset = super().get_queryset()
        topic_id = self.request.query_params.get("topic")
        if topic_id:
            try:
                clean_topic_id = int(topic_id)
                queryset = queryset.filter(food__id=clean_topic_id)
            except (ValueError, TypeError):
                logger.warning(f"Neplatné ID témy vo filtri správ: {topic_id}")
                return queryset.none()

        return queryset


class TopicListViewSet(viewsets.ReadOnlyModelViewSet):
    permission_classes = (IsAuthenticated,)

    serializer_class = TopicListSerializer

    pagination_class = StandardResultsSetPagination

    filter_backends = [
        DjangoFilterBackend,
        OrderingFilter,
    ]
    filterset_class = TopicsFilter

    search_fields = ["topic", "is_deleted"]

    ordering_fields = [
        "topic",
        "date",
    ]
    ordering = ["-date"]

    def get_queryset(self):
        search_query = self.request.query_params.get("search", "").lower()
        deleted_param = self.request.query_params.get("is_deleted", "false").lower()

        if deleted_param == "true":
            queryset = Topic.objects.filter(is_deleted=True).order_by("-deleted_at")
        else:
            queryset = Topic.live_objects.all()

        queryset = queryset.prefetch_related("messages")
        if search_query:
            try:
                clean_query = remove_accents(search_query.lower())

                queryset = queryset.filter(search_topic__icontains=clean_query)
            except Exception as e:
                logger.error(f"Chyba pri spracovaní vyhľadávania témy: {e}")

        return queryset

    def list(self, request, *args, **kwargs):
        queryset = self.filter_queryset(self.get_queryset())
        page = self.paginate_queryset(queryset)

        if page is not None:
            serializer = self.get_serializer(page, many=True)
            response = self.get_paginated_response(serializer.data)
        else:
            serializer = self.get_serializer(queryset, many=True)
            response = Response(serializer.data)

        return response


class TopicViewSet(viewsets.ModelViewSet):
    permission_classes = (IsAuthenticated,)

    queryset = Topic.objects.all()

    def get_serializer_class(self):
        if self.action == "create":
            return TopicCreateSerializer
        return TopicReadSerializer

    def perform_update(self, serializer):
        is_deleted = self.request.data.get("is_deleted")
        instance = serializer.save()

        if is_deleted is False:
            instance.ingredients.filter(is_deleted=True).update(
                is_deleted=False, deleted_at=None
            )

    def destroy(self, request, *args, **kwargs):
        instance = self.get_object()
        try:
            instance.delete()
            return Response(status=status.HTTP_204_NO_CONTENT)

        # except ProtectedError:
        #     logger.info(
        #         f"Užívateľ {request.user.email} sa pokúsil vymazať tému ID={instance.id}, ktora obsahuje správy."
        #     )
        #     return Response(
        #         {
        #             "detail": "Túto tému nie je možné vymazať, pretoye obsahuje sprpokiaľ obsahuje tagy."
        #         },
        #         status=status.HTTP_400_BAD_REQUEST,
        #     )

        except ValidationError as e:
            error_msg = e.message if hasattr(e, "message") else str(e)
            logger.warning(
                f"Validácia zlyhala pri mazaní témy ID={instance.id} užívateľom {request.user.email}: {error_msg}"
            )
            return Response({"detail": e.message}, status=status.HTTP_400_BAD_REQUEST)

        except Exception as e:
            logger.error(
                f"Kritická chyba pri mazaní témy  ID={instance.id} užívateľom {request.user.email}: {str(e)}",
                exc_info=True,
            )
            return Response(
                {"detail": "Chyba na serveri."},
                status=status.HTTP_500_INTERNAL_SERVER_ERROR,
            )


@csrf_exempt
@require_GET
def trigger_cleanup(request):
    secret_token = os.environ.get("CRON_SECRET_TOKEN")

    if request.GET.get("token") != secret_token:
        return HttpResponseForbidden("Neautorizovaný prístup.")

    try:
        call_command("delete_old_recipes")
        return HttpResponse("Čistenie úspešne dokončené.", status=200)
    except Exception as e:
        return HttpResponse(f"Chyba pri čistení: {str(e)}", status=500)
