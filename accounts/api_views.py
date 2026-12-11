
from rest_framework import generics
from rest_framework.exceptions import ValidationError
from rest_framework.permissions import IsAuthenticated

from .models import User
from .serializers import UserSerializer, UserCreateSerializer
from .permissions import IsPrincipalOrHOD


from django.contrib.auth import authenticate
from rest_framework.authtoken.models import Token
from rest_framework.views import APIView
from rest_framework.response import Response
from rest_framework import status
from rest_framework.permissions import AllowAny

from django.contrib.auth import login as django_login


class UserListCreateAPIView(generics.ListCreateAPIView):
    permission_classes = [IsAuthenticated, IsPrincipalOrHOD]

    def get_queryset(self):
        user = self.request.user

        if user.is_superuser or user.role == User.Role.PRINCIPAL:
            return User.objects.all().order_by("id")

        return User.objects.filter(
            department=user.department
        ).order_by("id")

    def get_serializer_class(self):
        if self.request.method == "POST":
            return UserCreateSerializer
        return UserSerializer

    def perform_create(self, serializer):
        current_user = self.request.user
        role = serializer.validated_data.get("role")
        department = serializer.validated_data.get("department", "")

        # Principal can create HOD accounts only
        if current_user.is_superuser or current_user.role == User.Role.PRINCIPAL:

            if role != User.Role.HOD:
                raise ValidationError(
                    "Principal can create HOD accounts only."
                )

            if not department.strip():
                raise ValidationError(
                    "Department is required for HOD."
                )

            serializer.save(department=department.strip())

        # HOD can create Faculty and Student accounts
        elif current_user.role == User.Role.HOD:

            if role not in [User.Role.FACULTY, User.Role.STUDENT]:
                raise ValidationError(
                    "HOD can create Faculty and Student accounts only."
                )

            if not current_user.department:
                raise ValidationError(
                    "Your account has no department assigned."
                )

            serializer.save(department=current_user.department)


class UserDetailAPIView(generics.RetrieveAPIView):
    serializer_class = UserSerializer
    permission_classes = [IsAuthenticated, IsPrincipalOrHOD]

    def get_queryset(self):
        user = self.request.user

        if user.is_superuser or user.role == User.Role.PRINCIPAL:
            return User.objects.all()

        return User.objects.filter(
            department=user.department
        )


class LoginAPIView(APIView):
    permission_classes = [AllowAny]
    authentication_classes = []

    def post(self, request):
        username = request.data.get("username", "").strip()
        password = request.data.get("password", "")

        if not username or not password:
            return Response(
                {"error": "Username and password are required."},
                status=status.HTTP_400_BAD_REQUEST
            )

        user = authenticate(
            request,
            username=username,
            password=password
        )

        if user is None:
            return Response(
                {"error": "Invalid username or password."},
                status=status.HTTP_401_UNAUTHORIZED
            )

        if not user.is_active:
            return Response(
                {"error": "Your account is inactive."},
                status=status.HTTP_403_FORBIDDEN
            )

        token, created = Token.objects.get_or_create(user=user)

        django_login(request._request, user)

        return Response({
            "message": "Login successful.",
            "token": token.key,
            "user": {
                "id": user.id,
                "username": user.username,
                "email": user.email,
                "role": user.role,
                "department": user.department
            }
        }, status=status.HTTP_200_OK)
class LogoutAPIView(APIView):

    def post(self, request):
        request.user.auth_token.delete()

        return Response(
            {"message": "Logout successful."},
            status=status.HTTP_200_OK
        )