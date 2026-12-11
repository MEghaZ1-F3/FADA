from django.urls import path
from .views import (
    BroadcastListCreateAPIView,
    BroadcastDetailAPIView,
)

urlpatterns = [
    path("", BroadcastListCreateAPIView.as_view()),
    path("<int:pk>/", BroadcastDetailAPIView.as_view()),
]
