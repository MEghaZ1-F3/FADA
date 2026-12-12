
from django.contrib.auth.models import AbstractUser
from django.core.exceptions import ValidationError
from django.db import models


SEMESTER_CHOICES = [
    (1, "Semester 1"),
    (2, "Semester 2"),
    (3, "Semester 3"),
    (4, "Semester 4"),
    (5, "Semester 5"),
    (6, "Semester 6"),
    (7, "Semester 7"),
    (8, "Semester 8"),
]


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

    semester = models.PositiveSmallIntegerField(
        choices=SEMESTER_CHOICES,
        null=True,
        blank=True
    )

    def clean(self):
        super().clean()
        if self.role == self.Role.STUDENT and self.semester is None:
            raise ValidationError({
                "semester": "Semester is required for student accounts."
            })

    def __str__(self):
        return f"{self.username} ({self.role})"
