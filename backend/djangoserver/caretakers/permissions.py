from rest_framework.permissions import BasePermission


class IsAdminUserOnly(BasePermission):
    """
    Allow access only to admin users
    """

    message = "Admin access only"

    def has_permission(self, request, view):
        return (
            request.user
            and request.user.is_authenticated
            and getattr(request.user, "role", None) == "admin"
        )
    