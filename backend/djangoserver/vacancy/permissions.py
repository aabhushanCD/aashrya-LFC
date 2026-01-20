from rest_framework.permissions import BasePermission, SAFE_METHODS

class VacancyGroupPermission(BasePermission):

    def has_permission(self, request, view):
        if not request.user.is_authenticated:
            return False

        if request.method == 'POST':
            return request.user.role in ['careseeker', 'admin','caretaker']

        return True

    def has_object_permission(self, request, view, obj):
        if request.method in SAFE_METHODS:
            return True

        # Admin can do anything
        if request.user.role == 'admin':
            return True

        # Careseeker can edit/delete only own vacancy
        if request.user.role == 'careseeker':
            return obj.posted_by == request.user

        return False
