from django.utils import timezone
from rest_framework import generics
from rest_framework.permissions import IsAuthenticated
from rest_framework.exceptions import PermissionDenied, ValidationError

from .models import Broadcast
from .serializers import BroadcastSerializer



class BroadcastListCreateAPIView(generics.ListCreateAPIView):
    serializer_class = BroadcastSerializer
    permission_classes = [IsAuthenticated]

    def get_queryset(self):
        user = self.request.user

        if user.is_superuser or user.role == "PRINCIPAL":
            return Broadcast.objects.all()

        if user.role == "HOD":
            return Broadcast.objects.filter(
                target_department__in=["", user.department]
            )

        if user.department:
            return Broadcast.objects.filter(
                target_department__in=["", user.department],
                status="SENT"
            )

        return Broadcast.objects.filter(
            target_department="",
            status="SENT"
        )


    def perform_create(self, serializer):
        user = self.request.user
        scheduled_at = serializer.validated_data.get("scheduled_at")

        extra_fields = {}

        if user.role == "HOD":
            extra_fields["target_department"] = user.department

        if scheduled_at and scheduled_at > timezone.now():
            serializer.save(
                created_by=user,
                status="SCHEDULED",
                sent_at=None,
                **extra_fields
            )
        else:
            serializer.save(
                created_by=user,
                status="SENT",
                sent_at=timezone.now(),
                **extra_fields
            )



class BroadcastDetailAPIView(generics.RetrieveUpdateDestroyAPIView):
    serializer_class = BroadcastSerializer
    permission_classes = [IsAuthenticated]

    def get_queryset(self):
        user = self.request.user

        if user.is_superuser or user.role == "PRINCIPAL":
            return Broadcast.objects.all()

        if user.role == "HOD":
            return Broadcast.objects.filter(
                created_by=user
            )

        return Broadcast.objects.none()

    def perform_update(self, serializer):
        if serializer.instance.status == Broadcast.Status.SENT:
            raise ValidationError("Sent broadcasts cannot be edited.")

        serializer.save()
