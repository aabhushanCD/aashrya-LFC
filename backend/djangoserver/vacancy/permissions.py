<<<<<<< HEAD
from  rest_framework.permissions import BasePermission, SAFE_METHODS
=======
from rest_framework.permissions import BasePermission, SAFE_METHODS
>>>>>>> a39201d10bc5cf5f72fbadf906fd6dad28519e67

class VacancyGroupPermission(BasePermission):

    def has_permission(self, request, view):
        if request.method in SAFE_METHODS:
            return True

        if not request.user or not request.user.is_authenticated:
            return False

        role = getattr(request.user, 'role', None)

        if request.method == 'POST':
            return role in ['careseeker', 'admin']

        return True

    def has_object_permission(self, request, view, obj):
        if request.method in SAFE_METHODS:
            return True
<<<<<<< HEAD
        if request.user.groups.filter(name='Admin').exists():
            return True
        
        if request.user.groups.filter(name= 'Recruiter').exists():
=======

        role = getattr(request.user, 'role', None)

        if role == 'admin':
            return True

<<<<<<< HEAD
        if role == 'careseeker':
=======
        # Careseeker can edit/delete only own vacancy
        if request.user.role == 'careseeker':
>>>>>>> a39201d10bc5cf5f72fbadf906fd6dad28519e67
>>>>>>> 5e8f32c0e31429a1699ac904e387658da3c3b234
            return obj.posted_by == request.user
        
        return False