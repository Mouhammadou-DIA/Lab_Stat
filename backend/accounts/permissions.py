from rest_framework.permissions import BasePermission


class IsAdmin(BasePermission):
    """Uniquement les admins."""
    def has_permission(self, request, view):
        return request.user.is_authenticated and request.user.role == 'ADMIN'


class IsAnalyste(BasePermission):
    """Admins et analystes."""
    def has_permission(self, request, view):
        return request.user.is_authenticated and request.user.role in ['ADMIN', 'ANALYSTE']