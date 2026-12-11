
from django.urls import path

from .views import (
    FacultyListAPIView,
    MessageListCreateAPIView,
    MessageDetailAPIView,
)

urlpatterns = [
    path("faculty/", FacultyListAPIView.as_view(), name="faculty-list"),
    path("messages/", MessageListCreateAPIView.as_view(), name="message-list-create"),
    path("messages/<int:pk>/", MessageDetailAPIView.as_view(), name="message-detail"),
]
