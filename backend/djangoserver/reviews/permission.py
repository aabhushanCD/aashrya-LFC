
from rest_framework.permissions import BasePermission

class IsReviewerPermission(BasePermission):
    """
    Only the reviewer can update/delete their review
    """

    def has_object_permission(self, request, view, obj):
        if request.user.role == "admin":
            return True 
        return obj.reviewer == request.user