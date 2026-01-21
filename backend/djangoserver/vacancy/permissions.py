from rest_framework.permissions import BasePermission, SAFE_METHODS

class VacancyGroupPermission(BasePermission):

    def has_permission(self, request, view):
        if request.method in SAFE_METHODS:
            return True

        if not request.user or not request.user.is_authenticated:
            return False

        role = getattr(request.user, 'role', None)

        if request.method == 'POST':
            return request.user.role in ['careseeker', 'admin','caretaker']

        return True

    def has_object_permission(self, request, view, obj):
        if request.method in SAFE_METHODS:
            return True

        role = getattr(request.user, 'role', None)

        if role == 'admin':
            return True

        if role == 'careseeker':
            return obj.posted_by == request.user
        
        return False