from rest_framework import generics
from rest_framework.permissions import IsAuthenticated
from rest_framework.exceptions import PermissionDenied
from django.db.models import Q

from .models import Grievance
from .serializers import GrievanceSerializer


class GrievanceListCreateAPIView(generics.ListCreateAPIView):
    serializer_class = GrievanceSerializer
    permission_classes = [IsAuthenticated]

    def get_queryset(self):
        user = self.request.user

        if user.is_superuser or user.role == "PRINCIPAL":
            return Grievance.objects.all()

        if user.role == "HOD":
            return Grievance.objects.filter(
                department=user.department
            )

        if user.role == "FACULTY":
            return Grievance.objects.filter(
                assigned_to=user
            )

        return Grievance.objects.filter(student=user)

    def perform_create(self, serializer):
        user = self.request.user

        if user.role != "STUDENT":
            raise PermissionDenied("Only students can submit grievances.")

        serializer.save(
            student=user,
            department=user.department
        )


class GrievanceDetailAPIView(generics.RetrieveUpdateAPIView):
    serializer_class = GrievanceSerializer
    permission_classes = [IsAuthenticated]
    http_method_names = ["get", "patch", "head", "options"]

    def get_queryset(self):
        user = self.request.user

        if user.is_superuser or user.role == "PRINCIPAL":
            return Grievance.objects.all()

        if user.role == "HOD":
            return Grievance.objects.filter(department=user.department)

        if user.role == "FACULTY":
            return Grievance.objects.filter(assigned_to=user)

        return Grievance.objects.filter(student=user)

    def perform_update(self, serializer):
        user = self.request.user

        if user.role not in ["PRINCIPAL", "HOD"] and not user.is_superuser:
            raise PermissionDenied("You cannot update this grievance.")

        serializer.save()
