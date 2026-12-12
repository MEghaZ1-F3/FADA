from django.conf import settings
from django.db import models


class ClassMessage(models.Model):
    sender = models.ForeignKey(
        settings.AUTH_USER_MODEL,
        on_delete=models.CASCADE,
        related_name="class_messages"
    )
    department = models.CharField(max_length=100)
    semester = models.PositiveSmallIntegerField()
    message = models.TextField()
    created_at = models.DateTimeField(auto_now_add=True)

    class Meta:
        ordering = ["created_at"]

    def __str__(self):
        return f"Semester {self.semester} - {self.sender}"
