from django.db import models
from django.contrib.auth.models import User
from django.conf import settings


class Caretaker(models.Model):
    user = models.OneToOneField(settings.AUTH_USER_MODEL, on_delete=models.CASCADE)
    skills = models.CharField(max_length=255, blank=True)
    rating = models.FloatField(default=0)

    def __str__(self):
        return self.user.username


