from django.contrib.auth import get_user_model

from rest_framework import status
from rest_framework.test import APITestCase

from .models import Grievance


User = get_user_model()


class GrievancePermissionTests(APITestCase):
    collection_url = "/api/grievances/"

    def setUp(self):
        self.student = User.objects.create_user(
            username="student",
            password="test-password",
            role=User.Role.STUDENT,
            department="Computer Science",
            semester=3
        )
        self.hod = User.objects.create_user(
            username="hod",
            password="test-password",
            role=User.Role.HOD,
            department="Computer Science"
        )
        self.faculty = User.objects.create_user(
            username="faculty",
            password="test-password",
            role=User.Role.FACULTY,
            department="Computer Science"
        )
        self.other_faculty = User.objects.create_user(
            username="other-faculty",
            password="test-password",
            role=User.Role.FACULTY,
            department="Mechanical"
        )
        self.principal = User.objects.create_user(
            username="principal",
            password="test-password",
            role=User.Role.PRINCIPAL
        )

    def create_grievance(self, grievance_type, department="Computer Science",
                         assigned_to=None):
        return Grievance.objects.create(
            student=self.student,
            assigned_to=assigned_to,
            subject="Test grievance",
            description="Test description",
            department=department,
            grievance_type=grievance_type
        )

    def detail_url(self, grievance):
        return f"{self.collection_url}{grievance.pk}/"

    def test_student_can_submit_college_grievance(self):
        self.client.force_authenticate(user=self.student)

        response = self.client.post(
            self.collection_url,
            {
                "subject": "College issue",
                "description": "A college-wide concern",
                "grievance_type": Grievance.GrievanceType.COLLEGE,
                "priority": Grievance.Priority.HIGH,
                "is_confidential": False
            },
            format="json"
        )

        self.assertEqual(response.status_code, status.HTTP_201_CREATED)
        grievance = Grievance.objects.get(pk=response.data["id"])
        self.assertEqual(
            grievance.grievance_type,
            Grievance.GrievanceType.COLLEGE
        )
        self.assertEqual(grievance.department, self.student.department)

    def test_hod_lists_department_grievances_and_can_only_assign(self):
        department_grievance = self.create_grievance(
            Grievance.GrievanceType.DEPARTMENT
        )
        self.create_grievance(Grievance.GrievanceType.COLLEGE)
        self.create_grievance(
            Grievance.GrievanceType.DEPARTMENT,
            department="Mechanical"
        )
        self.client.force_authenticate(user=self.hod)

        response = self.client.get(self.collection_url)

        self.assertEqual(response.status_code, status.HTTP_200_OK)
        self.assertEqual(
            [item["id"] for item in response.data],
            [department_grievance.pk]
        )

        assignment_response = self.client.patch(
            self.detail_url(department_grievance),
            {"assigned_to": self.faculty.pk},
            format="json"
        )
        self.assertEqual(
            assignment_response.status_code,
            status.HTTP_200_OK
        )

        status_response = self.client.patch(
            self.detail_url(department_grievance),
            {"status": Grievance.Status.RESOLVED},
            format="json"
        )
        self.assertEqual(
            status_response.status_code,
            status.HTTP_403_FORBIDDEN
        )

    def test_hod_cannot_assign_faculty_from_another_department(self):
        grievance = self.create_grievance(
            Grievance.GrievanceType.DEPARTMENT
        )
        self.client.force_authenticate(user=self.hod)

        response = self.client.patch(
            self.detail_url(grievance),
            {"assigned_to": self.other_faculty.pk},
            format="json"
        )

        self.assertEqual(response.status_code, status.HTTP_400_BAD_REQUEST)

    def test_faculty_can_update_only_assigned_department_status(self):
        grievance = self.create_grievance(
            Grievance.GrievanceType.DEPARTMENT,
            assigned_to=self.faculty
        )
        college_grievance = self.create_grievance(
            Grievance.GrievanceType.COLLEGE,
            assigned_to=self.faculty
        )
        self.client.force_authenticate(user=self.faculty)

        status_response = self.client.patch(
            self.detail_url(grievance),
            {"status": Grievance.Status.RESOLVED},
            format="json"
        )
        self.assertEqual(status_response.status_code, status.HTTP_200_OK)

        assignment_response = self.client.patch(
            self.detail_url(grievance),
            {"assigned_to": None},
            format="json"
        )
        self.assertEqual(
            assignment_response.status_code,
            status.HTTP_403_FORBIDDEN
        )

        college_response = self.client.patch(
            self.detail_url(college_grievance),
            {"status": Grievance.Status.RESOLVED},
            format="json"
        )
        self.assertEqual(
            college_response.status_code,
            status.HTTP_404_NOT_FOUND
        )

    def test_principal_can_update_only_college_grievance_status(self):
        college_grievance = self.create_grievance(
            Grievance.GrievanceType.COLLEGE
        )
        department_grievance = self.create_grievance(
            Grievance.GrievanceType.DEPARTMENT
        )
        self.client.force_authenticate(user=self.principal)

        status_response = self.client.patch(
            self.detail_url(college_grievance),
            {"status": Grievance.Status.RESOLVED},
            format="json"
        )
        self.assertEqual(status_response.status_code, status.HTTP_200_OK)

        empty_response = self.client.patch(
            self.detail_url(college_grievance),
            {},
            format="json"
        )
        self.assertEqual(
            empty_response.status_code,
            status.HTTP_403_FORBIDDEN
        )

        department_response = self.client.patch(
            self.detail_url(department_grievance),
            {"status": Grievance.Status.RESOLVED},
            format="json"
        )
        self.assertEqual(
            department_response.status_code,
            status.HTTP_403_FORBIDDEN
        )

        assignment_response = self.client.patch(
            self.detail_url(college_grievance),
            {"assigned_to": self.faculty.pk},
            format="json"
        )
        self.assertEqual(
            assignment_response.status_code,
            status.HTTP_403_FORBIDDEN
        )
