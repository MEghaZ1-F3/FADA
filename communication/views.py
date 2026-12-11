
from django.db.models import Q
from rest_framework import generics
from rest_framework.exceptions import ValidationError
from rest_framework.permissions import IsAuthenticated

from .models import Message
from .serializers import MessageSerializer

from rest_framework.response import Response

from moderation.utils import check_message


class MessageListCreateAPIView(generics.ListCreateAPIView):
    serializer_class = MessageSerializer
    permission_classes = [IsAuthenticated]

    def get_queryset(self):
        user = self.request.user

        queryset = Message.objects.filter(
            Q(sender=user) |
            Q(recipient=user)
        )

        if user.department:
            queryset = queryset | Message.objects.filter(
                department=user.department
            ).exclude(department="")

        return queryset.distinct().select_related(
            "sender", "recipient", "parent"
        )

    def perform_create(self, serializer):
        user = self.request.user
        recipient = serializer.validated_data.get("recipient")
        department = serializer.validated_data.get("department", "").strip()
        parent = serializer.validated_data.get("parent")

        if not recipient and not department:
            raise ValidationError(
                "Recipient or department is required."
            )

        if recipient and department:
            raise ValidationError(
                "Choose either a recipient or a department."
            )

        if department:
            if user.role not in ["PRINCIPAL", "HOD"]:
                raise ValidationError(
                    "Only Principal or HOD can send department broadcasts."
                )

            if user.role == "HOD" and department != user.department:
                raise ValidationError(
                    "HOD can broadcast only to their own department."
                )

        if recipient and recipient == user:
            raise ValidationError(
                "You cannot send a message to yourself."
            )

        if parent and not self.get_queryset().filter(pk=parent.pk).exists():
            raise ValidationError(
                "You cannot reply to this message."
            )

        approved, reason = check_message(
            user,
            serializer.validated_data.get("body", "")
        )

        if not approved:
            raise ValidationError({"message": reason})

        serializer.save(
            sender=user,
            department=department if department else ""
        )


class MessageDetailAPIView(generics.RetrieveUpdateAPIView):
    serializer_class = MessageSerializer
    permission_classes = [IsAuthenticated]
    http_method_names = ["get", "patch", "head", "options"]

    def get_queryset(self):
        user = self.request.user

        return Message.objects.filter(
            Q(sender=user) | Q(recipient=user) |
            Q(department=user.department, department__gt="")
        ).distinct()

    def retrieve(self, request, *args, **kwargs):
        instance = self.get_object()

        if instance.recipient == request.user and not instance.is_read:
            instance.is_read = True
            instance.save(update_fields=["is_read"])

        serializer = self.get_serializer(instance)
        return Response(serializer.data)
