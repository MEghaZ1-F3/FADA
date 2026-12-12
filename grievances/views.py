from rest_framework import generics
from rest_framework.permissions import IsAuthenticated
from rest_framework.exceptions import PermissionDenied, ValidationError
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
                department=user.department,
                grievance_type=Grievance.GrievanceType.DEPARTMENT
            )

        if user.role == "FACULTY":
            return Grievance.objects.filter(
                assigned_to=user,
                grievance_type=Grievance.GrievanceType.DEPARTMENT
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
            return Grievance.objects.filter(
                department=user.department,
                grievance_type=Grievance.GrievanceType.DEPARTMENT
            )

        if user.role == "FACULTY":
            return Grievance.objects.filter(
                assigned_to=user,
                grievance_type=Grievance.GrievanceType.DEPARTMENT
            )

        return Grievance.objects.filter(student=user)

    def perform_update(self, serializer):
        user = self.request.user
        grievance = self.get_object()
        changes = set(serializer.validated_data.keys())

        if user.is_superuser:
            serializer.save()
            return

        if user.role == "PRINCIPAL":
            if grievance.grievance_type != Grievance.GrievanceType.COLLEGE:
                raise PermissionDenied(
                    "Principal can update College grievances only."
                )
            if not changes or not changes.issubset({"status"}):
                raise PermissionDenied("Only grievance status can be updated.")

            serializer.save()
            return

        if user.role == "HOD":
            if grievance.grievance_type != Grievance.GrievanceType.DEPARTMENT:
                raise PermissionDenied("Not allowed.")
            if changes != {"assigned_to"}:
                raise PermissionDenied(
                    "HOD can only assign faculty to grievances."
                )

            faculty = serializer.validated_data.get("assigned_to")
            if faculty is not None and (
                faculty.role != "FACULTY"
                or faculty.department != user.department
            ):
                raise ValidationError({
                    "assigned_to": "Select faculty from your department."
                })

            serializer.save()
            return

        if user.role == "FACULTY":
            if grievance.assigned_to != user:
                raise PermissionDenied("This grievance is not assigned to you.")
            if changes != {"status"}:
                raise PermissionDenied(
                    "Faculty can only update grievance status."
                )

            serializer.save()
            return

        raise PermissionDenied("You cannot update this grievance.")
