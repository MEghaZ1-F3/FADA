
from rest_framework.permissions import BasePermission


class IsPrincipal(BasePermission):
    def has_permission(self, request, view):
        user = request.user
        return (
            user.is_authenticated
            and (
                user.is_superuser
                or user.role == "PRINCIPAL"
            )
        )


class IsHOD(BasePermission):
    def has_permission(self, request, view):
        user = request.user
        return (
            user.is_authenticated
            and user.role == "HOD"
        )


class IsPrincipalOrHOD(BasePermission):
    def has_permission(self, request, view):
        user = request.user
        return (
            user.is_authenticated
            and (
                user.is_superuser
                or user.role in ["PRINCIPAL", "HOD"]
            )
        )
