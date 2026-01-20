<<<<<<< HEAD
from  rest_framework.permissions import BasePermission, SAFE_METHODS
=======
from rest_framework.permissions import BasePermission, SAFE_METHODS
>>>>>>> a39201d10bc5cf5f72fbadf906fd6dad28519e67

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
<<<<<<< HEAD
        if request.user.groups.filter(name='Admin').exists():
            return True
        
        if request.user.groups.filter(name= 'Recruiter').exists():
=======

        # Admin can do anything
        if request.user.role == 'admin':
            return True

        # Careseeker can edit/delete only own vacancy
        if request.user.role == 'careseeker':
>>>>>>> a39201d10bc5cf5f72fbadf906fd6dad28519e67
            return obj.posted_by == request.user

        return False
