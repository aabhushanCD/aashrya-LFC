from django.db import models
import uuid
from django.core.validators import MinValueValidator, MaxValueValidator
from django.conf import settings
# Create your models here.
class CaretakerProfile(models.Model):
    VERIFICATION_STATUS = (
        ('pending', 'Pending'),
        ('verified', 'Verified'),
        ('rejected', 'Rejected'),
    )

    caretaker_id = models.UUIDField(primary_key=True, default=uuid.uuid4, editable=False)
    user = models.OneToOneField(
        settings.AUTH_USER_MODEL,
        on_delete=models.CASCADE,
        related_name='caretaker_profile'
    )

    experience_years = models.IntegerField(validators=[MinValueValidator(0)], default=0)
    certifications = models.TextField(blank=True, null=True)
    bio = models.TextField(blank=True, null=True, max_length=1000)
    hourly_rate = models.DecimalField(max_digits=10, decimal_places=2, validators=[MinValueValidator(0)])
    rating = models.DecimalField(
        max_digits=3,
        decimal_places=2,
        validators=[MinValueValidator(0), MaxValueValidator(5)],
        default=0
    )
    verification_status = models.CharField(max_length=20, choices=VERIFICATION_STATUS, default='pending')

    # ✅ ADD THESE
    location = models.CharField(max_length=255, blank=True, null=True)
    latitude = models.DecimalField(max_digits=9, decimal_places=6, blank=True, null=True)
    longitude = models.DecimalField(max_digits=9, decimal_places=6, blank=True, null=True)
    document = models.FileField(upload_to="caretaker_docs/", blank=True, null=True)

    class Meta:
        db_table = 'caretaker_profiles'

    def __str__(self):
        return f"Caretaker: {self.user.name}"