from django.contrib import admin
from .models import Message


@admin.register(Message)
class MessageAdmin(admin.ModelAdmin):
    list_display = (
        "id",
        "sender",
        "recipient",
        "subject",
        "department",
        "is_read",
        "created_at",
    )
    list_filter = ("is_read", "department", "created_at")
    search_fields = ("subject", "body", "sender__username")

