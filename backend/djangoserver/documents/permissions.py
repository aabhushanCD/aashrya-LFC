from rest_framework.permissions import BasePermission


class IsAdminUserOnly(BasePermission):
    """Allow access only to authenticated admin users."""

    message = "Admin access only."

    def has_permission(self, request, view):
        return bool(
            request.user
            and request.user.is_authenticated
            and getattr(request.user, "role", None) == "admin"
        )

    def has_object_permission(self, request, view, obj):
        return bool(
            request.user
            and request.user.is_authenticated
            and getattr(request.user, "role", None) == "admin"
        )
