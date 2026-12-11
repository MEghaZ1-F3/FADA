from django.urls import path
from .views import (
    GrievanceListCreateAPIView,
    GrievanceDetailAPIView,
)

urlpatterns = [
    path("", GrievanceListCreateAPIView.as_view()),
    path("<int:pk>/", GrievanceDetailAPIView.as_view()),
]
