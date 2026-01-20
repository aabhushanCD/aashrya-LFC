from django.db import models
from django.conf import settings

user = settings.AUTH_USER_MODEL

class Vacancy(models.Model):
    title = models.CharField(max_length=200)
    description = models.TextField()
    requirements = models.JSONField(default=list)
    location = models.CharField(max_length=100 )
    salary = models.IntegerField()
    posted_by = models.ForeignKey(user, on_delete=models.CASCADE, related_name = 'vacancies')
    created_at = models.DateTimeField(auto_now_add=True)
    status = models.CharField(max_length=50, default='open')
    work_type = models.CharField(max_length=50, default='full-time')    
    
<<<<<<< HEAD
    def __str__(self):
        return self.title
    
=======
    def _str_(self):
        return self.title
>>>>>>> a39201d10bc5cf5f72fbadf906fd6dad28519e67
