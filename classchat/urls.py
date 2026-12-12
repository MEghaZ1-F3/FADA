from django.urls import path

from .views import ClassMessageListCreateView

urlpatterns = [
    path(
        "messages/",
        ClassMessageListCreateView.as_view(),
        name="class-messages"
    ),
]
