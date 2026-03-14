from django.contrib import admin
from django.contrib.auth.admin import UserAdmin as BaseUserAdmin
from .models import User


@admin.register(User)
class UserAdmin(BaseUserAdmin):
    list_display   = ['email', 'first_name', 'last_name', 'role', 'region', 'is_active']
    list_filter    = ['role', 'is_active', 'region']
    search_fields  = ['email', 'first_name', 'last_name']
    ordering       = ['email']

    fieldsets = (
        (None, {
            'fields': ('email', 'password')
        }),
        ('Informations personnelles', {
            'fields': ('first_name', 'last_name')
        }),
        ('Rôle et accès', {
            'fields': ('role', 'region', 'is_active', 'is_staff', 'is_superuser')
        }),
        ('Dates', {
            'fields': ('last_login', 'created_at'),
            'classes': ('collapse',)
        }),
    )

    readonly_fields = ['last_login', 'created_at']

    add_fieldsets = (
        (None, {
            'classes': ('wide',),
            'fields': ('email', 'first_name', 'last_name', 'role', 'region', 'password1', 'password2'),
        }),
    )