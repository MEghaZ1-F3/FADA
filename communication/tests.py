from unittest.mock import patch

from django.contrib.auth import get_user_model

from rest_framework import status
from rest_framework.test import APITestCase

from .models import Message


User = get_user_model()


class MessageCreateAPITests(APITestCase):
    endpoint = "/api/communication/messages/"

    def setUp(self):
        self.student = User.objects.create_user(
            username="student1",
            password="test-password",
            role=User.Role.STUDENT,
            department="Computer Science",
            semester=3
        )
        self.faculty = User.objects.create_user(
            username="faculty1",
            password="test-password",
            role=User.Role.FACULTY,
            department="Computer Science"
        )

    @patch("communication.views.check_message", return_value=(True, ""))
    def test_direct_message_uses_sender_department(self, mock_check_message):
        self.client.force_authenticate(user=self.student)

        response = self.client.post(
            self.endpoint,
            {
                "recipient": self.faculty.pk,
                "subject": "Question",
                "body": "Hello"
            },
            format="json"
        )

        self.assertEqual(response.status_code, status.HTTP_201_CREATED)
        message = Message.objects.get(pk=response.data["id"])
        self.assertEqual(message.department, self.student.department)
        mock_check_message.assert_called_once()
