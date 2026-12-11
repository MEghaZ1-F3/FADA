from django.contrib import admin
from .models import UserStrike, ModerationLog


@admin.register(UserStrike)
class UserStrikeAdmin(admin.ModelAdmin):
    list_display = ("user", "strike_count", "is_suspended", "updated_at")
    list_filter = ("is_suspended",)


@admin.register(ModerationLog)
class ModerationLogAdmin(admin.ModelAdmin):
    list_display = ("user", "reason", "created_at")
    search_fields = ("user__username", "reason")
