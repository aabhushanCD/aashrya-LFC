from django.db import models
from django.conf import settings

User = settings.AUTH_USER_MODEL
class Location(models.Model):
    user = models.OneToOneField(
        User,
        on_delete=models.CASCADE,
        related_name="location"
    )

    city = models.CharField(max_length=100)
    latitude = models.FloatField()
    longitude = models.FloatField()

    updated_at = models.DateTimeField(auto_now=True)

    def __str__(self):
        return f"{self.user} - {self.city}"
