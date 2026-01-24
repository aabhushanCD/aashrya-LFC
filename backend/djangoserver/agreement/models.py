import uuid
from django.db import models
from django.conf import settings
from vacancy.models import Vacancy
from caretakers.models import UserProfile

User = settings.AUTH_USER_MODEL


class AgreementTemplate(models.Model):
    template_id = models.UUIDField(primary_key=True, default=uuid.uuid4, editable=False)
    title = models.CharField(max_length=200)
    body = models.TextField()
    is_active = models.BooleanField(default=True)
    created_at = models.DateTimeField(auto_now_add=True)

    class Meta:
        db_table = "agreement_templates"

    def __str__(self):
        return self.title


class Agreement(models.Model):
    STATUS_CHOICES = (
        ('pending', 'Pending'),
        ('active', 'Active'),
        ('completed', 'Completed'),
        ('terminated', 'Terminated'),
    )

    agreement_id = models.UUIDField(primary_key=True, default=uuid.uuid4, editable=False)

    vacancy = models.ForeignKey(Vacancy, on_delete=models.CASCADE)
    caretaker = models.ForeignKey(UserProfile, on_delete=models.CASCADE)
    careseeker = models.ForeignKey(User, on_delete=models.CASCADE, related_name="agreements_created")

    template = models.ForeignKey(AgreementTemplate, on_delete=models.SET_NULL, null=True)

    final_text = models.TextField()
    agreed_price = models.DecimalField(max_digits=10, decimal_places=2)

    caretaker_accepted = models.BooleanField(default=False)
    agreement_status = models.CharField(max_length=20, choices=STATUS_CHOICES, default='pending')

    created_at = models.DateTimeField(auto_now_add=True)

    class Meta:
        db_table = "agreements"

    def __str__(self):
        return f"Agreement {self.agreement_id}"
