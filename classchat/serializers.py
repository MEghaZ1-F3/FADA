from rest_framework import serializers

from .models import ClassMessage


class ClassMessageSerializer(serializers.ModelSerializer):
    sender_name = serializers.CharField(
        source="sender.get_full_name",
        read_only=True
    )

    class Meta:
        model = ClassMessage
        fields = [
            "id",
            "sender",
            "sender_name",
            "department",
            "semester",
            "message",
            "created_at"
        ]
        read_only_fields = [
            "id", "sender", "department",
            "semester", "created_at"
        ]
