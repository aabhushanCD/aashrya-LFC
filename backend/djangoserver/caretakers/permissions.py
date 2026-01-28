from rest_framework.permissions import BasePermission

class IsAdminUserOnly(BasePermission):
    message = "Admin access only."

    def has_permission(self, request, view):
        return (
            request.user
            and request.user.is_authenticated
            and request.user.role == "admin"
        )