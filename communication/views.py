
from django.db.models import Q
from django.contrib.auth import get_user_model

from rest_framework import generics
from rest_framework.exceptions import ValidationError, PermissionDenied
from rest_framework.permissions import IsAuthenticated
from rest_framework.response import Response
from rest_framework.views import APIView

from .models import Message
from .serializers import MessageSerializer
from moderation.utils import check_message

User = get_user_model()


class FacultyListAPIView(APIView):
    permission_classes = [IsAuthenticated]

    def get(self, request):
        user = request.user

        if user.role != "STUDENT":
            raise PermissionDenied(
                "Only students can access this faculty list."
            )

        if not user.department:
            return Response([])

        faculty = User.objects.filter(
            role="FACULTY",
            department=user.department,
            is_active=True
        ).order_by("first_name", "username")

        data = [
            {
                "id": member.id,
                "username": member.username,
                "name": member.get_full_name() or member.username,
                "department": member.department,
            }
            for member in faculty
        ]

        return Response(data)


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
        department = serializer.validated_data.get(
            "department", ""
        ).strip()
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

        # Student can message only Faculty of their own department.
        if user.role == "STUDENT" and recipient:
            if (
                recipient.role != "FACULTY"
                or recipient.department != user.department
            ):
                raise ValidationError(
                    "You can message only Faculty of your own department."
                )

        if parent and not self.get_queryset().filter(
            pk=parent.pk
        ).exists():
            raise ValidationError(
                "You cannot reply to this message."
            )

        approved, reason = check_message(
            user,
            serializer.validated_data.get("body", "")
        )

        if not approved:
            raise ValidationError({"message": reason})

        user_department = getattr(user, "department", "")
        if hasattr(user_department, "name"):
            user_department = user_department.name

        serializer.save(
            sender=user,
            department=department or user_department or ""
        )


class MessageDetailAPIView(generics.RetrieveUpdateAPIView):
    serializer_class = MessageSerializer
    permission_classes = [IsAuthenticated]
    http_method_names = ["get", "patch", "head", "options"]

    def get_queryset(self):
        user = self.request.user

        return Message.objects.filter(
            Q(sender=user) |
            Q(recipient=user) |
            Q(department=user.department, department__gt="")
        ).distinct()

    def retrieve(self, request, *args, **kwargs):
        instance = self.get_object()

        if instance.recipient == request.user and not instance.is_read:
            instance.is_read = True
            instance.save(update_fields=["is_read"])

        serializer = self.get_serializer(instance)
        return Response(serializer.data)
