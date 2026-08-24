from django.conf import settings
from django.conf.urls.static import static
from django.db import router
from django.urls import include, path, re_path
from django.views.generic import TemplateView
from django.views.static import serve
from rest_framework import routers

from . import views
from .views import (
    ChangePassword,
    CookieTokenRefreshView,
    FoodListFiltersDataViewSet,
    FoodListViewSet,
    FoodTagsViewSet,
    FoodViewSet,
    ForgotPassword,
    GetCSRFToken,
    ImageFoodRestoreViewSet,
    ImageFoodViewSet,
    IngredientsGroupRestoreViewSet,
    IngredientsViewSet,
    IngredientViewSet,
    MessagesViewSet,
    RecipeEmailSubmit,
    RegisterNewAccount,
    ResetPassword,
    SocialMediaViewSet,
    StepsRestoreViewSet,
    StepsViewSet,
    TagGroupViewSet,
    TopicListViewSet,
    TopicViewSet,
    UnitViewSet,
    UrlRestoreViewSet,
    UrlViewSet,
    UserLogoutView,
    UsersCompleteViewSet,
    UsersExSuperuserViewSet,
    UsersInclSuperuserViewSet,
    trigger_cleanup,
)

router = routers.DefaultRouter()  # noqa: F811
router.register("foods", FoodViewSet, basename="foods")
router.register("foodsList", FoodListViewSet, basename="foodsList")
router.register(
    "foodsList-filters-data",
    FoodListFiltersDataViewSet,
    basename="foodsList-filters-data",
)

router.register("foodsList-deleted", FoodListViewSet, basename="foodsDeletedList")
router.register("foodTags", FoodTagsViewSet)
router.register("tagGroups", TagGroupViewSet)
router.register(
    "ingredients-group-restore",
    IngredientsGroupRestoreViewSet,
    basename="ingredients-group-restore",
)
router.register("steps", StepsViewSet)
router.register("steps-restore", StepsRestoreViewSet, basename="steps-restore")
router.register("url", UrlViewSet)
router.register("url-restore", UrlRestoreViewSet, basename="url-restore")
router.register("ingredients", IngredientsViewSet)
router.register("ingredient", IngredientViewSet)
router.register("unit", UnitViewSet)
router.register("soc-media", SocialMediaViewSet)
router.register("image", ImageFoodViewSet)
router.register("image-restore", ImageFoodRestoreViewSet, basename="image-restore")
router.register(
    "users-ex-superuser", UsersExSuperuserViewSet, basename="users-ex-superuser"
)
router.register("users-complete", UsersCompleteViewSet, basename="users-complete")
router.register("deletion-logs", views.DeletionLogViewSet, basename="deletion-log")
router.register("login-history", views.LoginHistoryViewSet, basename="login-history")
router.register(
    "users-incl-superuser",
    UsersInclSuperuserViewSet,
    basename="users-incl-superuser",
)
router.register("topicsList", TopicListViewSet, basename="topicsList")
router.register("topics", TopicViewSet)
router.register("messages", MessagesViewSet)

urlpatterns = [
    path("api/", include(router.urls)),
    path("api/login", views.loginView),
    path("api/register", RegisterNewAccount.as_view(), name="register"),
    path("api/logout", UserLogoutView.as_view(), name="logout"),
    path("api/token-refresh", CookieTokenRefreshView.as_view(), name="token-refresh"),
    path("api/forgot-password", ForgotPassword.as_view(), name="forgot-password"),
    path("api/reset-password", ResetPassword.as_view(), name="reset-password"),
    path("api/change-password", ChangePassword.as_view(), name="changePassword"),
    path("api/csrf-cookie", GetCSRFToken.as_view()),
    path(
        "api/recipe-submit/<int:pk>/", RecipeEmailSubmit.as_view(), name="recipe-submit"
    ),
    path("api/delete_old_recipes", trigger_cleanup, name="trigger_cleanup"),
]

if settings.DEBUG:
    urlpatterns += static(settings.MEDIA_URL, document_root=settings.MEDIA_ROOT)


urlpatterns += [
    re_path(r"^media/(?P<path>.*)$", serve, {"document_root": settings.MEDIA_ROOT}),
]


urlpatterns += [
    re_path(r"^.*$", TemplateView.as_view(template_name="index.html")),
]
