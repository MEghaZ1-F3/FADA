from rest_framework import serializers
from .models import Grievance


class GrievanceSerializer(serializers.ModelSerializer):
    student_username = serializers.CharField(
        source="student.username", read_only=True
    )
    student_roll_number = serializers.CharField(
        source="student.roll_number", read_only=True
    )

    class Meta:
        model = Grievance
        fields = "__all__"
        read_only_fields = [
            "id", "student", "department",
            "created_at", "updated_at"
        ]
