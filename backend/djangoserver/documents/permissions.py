from rest_framework.permissions import BasePermission, SAFE_METHODS

class IsAdminUserOnly(BasePermission):
    """
    Allow all safe methods for anyone.
    For PATCH requests, only admin users can access.
    All other methods are allowed for authenticated users.
    """

    def has_permission(self, request, view):
        # Allow GET, HEAD, OPTIONS
        if request.method in SAFE_METHODS:
            return True

        # Must be authenticated
        if not request.user or not request.user.is_authenticated:
            return False

        # Only admin can PATCH
        if request.method == "PATCH":
            return request.user and request.user.is_authenticated and request.user.role == "admin"


        # All other methods for authenticated users
        return True

    def has_object_permission(self, request, view, obj):
        if request.method in SAFE_METHODS:
            return True
        # Admin can do anything
        return getattr(request.user, "role", None) == "admin"
