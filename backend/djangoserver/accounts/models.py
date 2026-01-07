from django.db import models
from django.core.validators import MinValueValidator, MaxValueValidator
from decimal import Decimal
import uuid

# ==================== CARETAKER PROFILE ====================

class CaretakerProfile(models.Model):
    """Extended profile for caretakers"""

    VERIFICATION_STATUS = (
        ('pending', 'Pending'),
        ('verified', 'Verified'),
        ('rejected', 'Rejected'),
    )

    caretaker_id = models.CharField(
        primary_key=True,
        default=lambda: str(uuid.uuid4()),
        max_length=36,
        editable=False
    )
    user = models.OneToOneField(
        'User',
        on_delete=models.CASCADE,
        related_name='caretaker_profile'
    )
    experience_years = models.IntegerField(
        validators=[MinValueValidator(0)],
        default=0
    )
    certifications = models.TextField(
        blank=True,
        null=True,
        help_text="Comma-separated list of certifications"
    )
    bio = models.TextField(
        blank=True,
        null=True,
        max_length=1000
    )
    hourly_rate = models.DecimalField(
        max_digits=10,
        decimal_places=2,
        validators=[MinValueValidator(Decimal('0'))],
        default=Decimal('0.00')
    )
    rating = models.DecimalField(
        max_digits=3,
        decimal_places=2,
        validators=[
            MinValueValidator(Decimal('0')),
            MaxValueValidator(Decimal('5'))
        ],
        default=Decimal('0.00')  
    )
    verification_status = models.CharField(
        max_length=20,
        choices=VERIFICATION_STATUS,
        default='pending'
    )

    class Meta:
        db_table = 'caretaker_profiles'

    def __str__(self):
        return f"Caretaker: {self.user.name}"


# ==================== AVAILABILITY ====================

class Availability(models.Model):
    """Caretaker availability schedule"""

    DAYS_OF_WEEK = (
        ('monday', 'Monday'),
        ('tuesday', 'Tuesday'),
        ('wednesday', 'Wednesday'),
        ('thursday', 'Thursday'),
        ('friday', 'Friday'),
        ('saturday', 'Saturday'),
        ('sunday', 'Sunday'),
    )

    availability_id = models.CharField(
        primary_key=True,
        default=lambda: str(uuid.uuid4()),
        max_length=36,
        editable=False
    )
    caretaker = models.ForeignKey(
        CaretakerProfile,
        on_delete=models.CASCADE,
        related_name='availabilities'  #used in views
    )
    day_of_week = models.CharField(max_length=20, choices=DAYS_OF_WEEK)
    start_time = models.TimeField()
    end_time = models.TimeField()

    class Meta:
        db_table = 'availability'
        verbose_name_plural = 'Availabilities'
        unique_together = ['caretaker', 'day_of_week', 'start_time']

    def __str__(self):
        return f"{self.caretaker.user.name} - {self.day_of_week}"
