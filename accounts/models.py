
from django.contrib.auth.models import AbstractUser
from django.db import models


class User(AbstractUser):

    class Role(models.TextChoices):
        PRINCIPAL = "PRINCIPAL", "Principal"
        HOD = "HOD", "Head of Department"
        FACULTY = "FACULTY", "Faculty"
        STUDENT = "STUDENT", "Student"

    role = models.CharField(
        max_length=20,
        choices=Role.choices,
        default=Role.STUDENT
    )

    department = models.CharField(
        max_length=100,
        blank=True
    )

    roll_number = models.CharField(
        max_length=30,
        blank=True,
        unique=True,
        null=True
    )

    def __str__(self):
        return f"{self.username} ({self.role})"
