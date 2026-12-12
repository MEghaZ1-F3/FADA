from django.contrib.auth import get_user_model
from django.core.exceptions import ValidationError
from rest_framework import status
from rest_framework.test import APITestCase

from .models import ClassMessage


User = get_user_model()


class ClassMessageAPITests(APITestCase):
    endpoint = "/api/classchat/messages/"

    def setUp(self):
        self.student = User.objects.create_user(
            username="student1",
            password="test-password",
            role=User.Role.STUDENT,
            department="Computer Science",
            semester=3
        )

    def test_list_is_limited_to_department_and_semester(self):
        visible = ClassMessage.objects.create(
            sender=self.student,
            department="Computer Science",
            semester=3,
            message="Visible message"
        )
        ClassMessage.objects.create(
            sender=self.student,
            department="Computer Science",
            semester=4,
            message="Other semester"
        )
        ClassMessage.objects.create(
            sender=self.student,
            department="Mechanical",
            semester=3,
            message="Other department"
        )

        self.client.force_authenticate(user=self.student)
        response = self.client.get(self.endpoint)

        self.assertEqual(response.status_code, status.HTTP_200_OK)
        self.assertEqual([item["id"] for item in response.data], [visible.id])

    def test_create_uses_authenticated_students_class(self):
        self.client.force_authenticate(user=self.student)

        response = self.client.post(
            self.endpoint,
            {
                "message": "Hello classmates",
                "department": "Mechanical",
                "semester": 8
            },
            format="json"
        )

        self.assertEqual(response.status_code, status.HTTP_201_CREATED)
        created = ClassMessage.objects.get(pk=response.data["id"])
        self.assertEqual(created.sender, self.student)
        self.assertEqual(created.department, self.student.department)
        self.assertEqual(created.semester, self.student.semester)

    def test_nonstudent_and_student_without_semester_are_forbidden(self):
        faculty = User.objects.create_user(
            username="faculty1",
            password="test-password",
            role=User.Role.FACULTY,
            department="Computer Science"
        )
        student_without_semester = User.objects.create_user(
            username="student2",
            password="test-password",
            role=User.Role.STUDENT,
            department="Computer Science"
        )

        for user in (faculty, student_without_semester):
            with self.subTest(user=user.username):
                self.client.force_authenticate(user=user)
                response = self.client.get(self.endpoint)
                self.assertEqual(
                    response.status_code,
                    status.HTTP_403_FORBIDDEN
                )

    def test_student_accounts_require_a_semester(self):
        student = User(
            username="student-without-semester",
            role=User.Role.STUDENT,
            department="Computer Science"
        )

        with self.assertRaises(ValidationError) as error:
            student.full_clean()

        self.assertIn("semester", error.exception.message_dict)
