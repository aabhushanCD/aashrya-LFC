from  rest_framework import BasePermission, SAFE_METHODS

class VacancyGroupPermission(BasePermission):
    
    def has_permission(self,request,view):
        if not request.user.is_authenticated:
            return False
        
        if request.method == 'POST':
            return request.user.groups.filter(name__in=['Recruiter','Admin']).exists()
        
        return True
    def has_object_permission(self,request,view,obj):
        if request.method in SAFE_METHODS:
            return True
        if request.method.user.groups.filter(name='Admin').exists():
            return True
        
        if request.method.user.groups.filter(name= 'Recruiter').exists():
            return obj.posted_by == request.user
        
        return False