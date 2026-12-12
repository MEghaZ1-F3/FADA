from django.contrib import admin
from .models import ClassMessage


@admin.register(ClassMessage)
class ClassMessageAdmin(admin.ModelAdmin):
    list_display = ("id", "sender", "department", "semester", "created_at")
    list_filter = ("department", "semester", "created_at")
    search_fields = ("sender__username", "message")
