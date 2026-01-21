# location/models.py
from django.db import models
from django.conf import settings

class Location(models.Model):
    user = models.OneToOneField(
        settings.AUTH_USER_MODEL,
        on_delete=models.CASCADE
    )
    latitude = models.FloatField()
    longitude = models.FloatField()
    address = models.CharField(max_length=255, default="")

    def __str__(self):
        return f"{self.user} - {self.address}"
