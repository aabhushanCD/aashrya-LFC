# # agreements/models.py
# import uuid
# from django.db import models
# from django.core.validators import MinValueValidator
# from django.conf import settings
# from caretakers.models import UserProfile
# from accounts.models import CareRequest  # your vacancy model
# from django.utils import timezone

# User = settings.AUTH_USER_MODEL

# class Agreement(models.Model):
#     """Service agreements between caretaker and careseeker (vendor)"""

#     STATUS_CHOICES = (
#         ('pending', 'Pending'),       # waiting for careseeker approval
#         ('active', 'Active'),         # both accepted
#         ('completed', 'Completed'),   # task done
#         ('terminated', 'Terminated'), # canceled by either party
#     )

#     agreement_id = models.UUIDField(primary_key=True, default=uuid.uuid4, editable=False)
#     request = models.OneToOneField(CareRequest, on_delete=models.CASCADE, related_name='agreement')
#     caretaker = models.ForeignKey(UserProfile, on_delete=models.CASCADE, related_name='agreements')
#     careseeker = models.ForeignKey(User, on_delete=models.CASCADE, related_name='agreements')
#     agreed_price = models.DecimalField(max_digits=10, decimal_places=2, validators=[MinValueValidator(0)])
#     tasks = models.TextField(blank=True, null=True)
#     start_date = models.DateTimeField()
#     end_date = models.DateTimeField()
#     agreement_status = models.CharField(max_length=20, choices=STATUS_CHOICES, default='pending')
#     created_at = models.DateTimeField(auto_now_add=True)
#     updated_at = models.DateTimeField(auto_now=True)
#     caretaker_accepted = models.BooleanField(default=False)
#     careseeker_accepted = models.BooleanField(default=False)
#     notes = models.TextField(blank=True, null=True)

#     class Meta:
#         db_table = 'agreements'

#     def __str__(self):
#         return f"Agreement {self.agreement_id} ({self.agreement_status})"

#     def is_fully_accepted(self):
#         """Check if both parties accepted"""
#         return self.caretaker_accepted and self.careseeker_accepted

#     def activate(self):
#         """Activate agreement if both parties accepted"""
#         if self.is_fully_accepted():
#             self.agreement_status = 'active'
#             self.save()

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
