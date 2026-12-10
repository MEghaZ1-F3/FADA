
from django.contrib import admin
from django.contrib.auth.admin import UserAdmin
from .models import User


@admin.register(User)
class CustomUserAdmin(UserAdmin):
    list_display = (
        'username',
        'email',
        'role',
        'department',
        'is_active',
        'is_staff',
    )

    list_filter = ('role', 'department', 'is_active')

    fieldsets = UserAdmin.fieldsets + (
        ('FADA Information', {
            'fields': (
                'role',
                'department',
                'roll_number',
            )
        }),
    )

    add_fieldsets = UserAdmin.add_fieldsets + (
        ('FADA Information', {
            'fields': (
                'role',
                'department',
                'roll_number',
            )
        }),
    )
