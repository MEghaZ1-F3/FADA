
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
        'semester',
        'is_active',
        'is_staff',
    )

    list_filter = ('role', 'department', 'semester', 'is_active')

    fieldsets = UserAdmin.fieldsets + (
        ('FADA Information', {
            'fields': (
                'role',
                'department',
                'roll_number',
                'semester',
            )
        }),
    )

    add_fieldsets = UserAdmin.add_fieldsets + (
        ('FADA Information', {
            'fields': (
                'role',
                'department',
                'roll_number',
                'semester',
            )
        }),
    )
