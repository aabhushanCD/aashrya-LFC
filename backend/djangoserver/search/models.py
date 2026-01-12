from django.db import models
from django.contrib.auth.models import User

class Caretaker(models.Model):
    user = models.OneToOneField(User, on_delete=models.CASCADE)
    skills = models.CharField(max_length=255, blank=True)
    rating = models.FloatField(default=0)

    def __str__(self):
        return self.user.username

class Location(models.Model):
    user = models.OneToOneField(User, on_delete=models.CASCADE)
    latitude = models.FloatField()
    longitude = models.FloatField()
    address = models.CharField(max_length=255)

    def __str__(self):
        return f"{self.user.username} - {self.address}"
