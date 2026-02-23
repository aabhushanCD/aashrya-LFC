from django.db import models

# Create your models here.
# applications/models.py
from django.conf import settings
class Application(models.Model):
    STATUS_CHOICES = (
        ('pending', 'Pending'),
        ('accepted', 'Accepted'),
        ('rejected', 'Rejected'),
    )

    vacancy = models.ForeignKey(
        'vacancy.Vacancy',
        on_delete=models.CASCADE,
        related_name="applications"
    )
    caretaker = models.ForeignKey(
        settings.AUTH_USER_MODEL,
        on_delete=models.CASCADE,
        related_name="applications"
    )
    message = models.TextField()
    status = models.CharField(max_length=20, choices=STATUS_CHOICES, default='pending')
    applied_at = models.DateTimeField(auto_now_add=True)

    def __str__(self):
        return f"{self.caretaker} -> {self.vacancy}"