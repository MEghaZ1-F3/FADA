from django.urls import path
from .api_views import (
    UserListCreateAPIView,
    UserDetailAPIView,
    LoginAPIView,
    LogoutAPIView,
)

app_name = "accounts_api"

urlpatterns = [
    path("login/", LoginAPIView.as_view(), name="login"),
    path("logout/", LogoutAPIView.as_view(), name="logout"),
    path("users/", UserListCreateAPIView.as_view(), name="user-list-create"),
    path("users/<int:pk>/", UserDetailAPIView.as_view(), name="user-detail"),
]
