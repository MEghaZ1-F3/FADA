from rest_framework import generics
from rest_framework.exceptions import PermissionDenied
from rest_framework.permissions import IsAuthenticated

from .models import ClassMessage
from .serializers import ClassMessageSerializer


class ClassMessageListCreateView(generics.ListCreateAPIView):
    serializer_class = ClassMessageSerializer
    permission_classes = [IsAuthenticated]

    def get_queryset(self):
        user = self.request.user
        if user.role != "STUDENT" or not user.semester:
            raise PermissionDenied(
                "Only students with an assigned semester can access class chat."
            )

        return ClassMessage.objects.filter(
            department=user.department,
            semester=user.semester
        ).select_related("sender")

    def perform_create(self, serializer):
        user = self.request.user
        if user.role != "STUDENT" or not user.semester:
            raise PermissionDenied(
                "Only students with an assigned semester can send messages."
            )

        serializer.save(
            sender=user,
            department=user.department,
            semester=user.semester
        )
