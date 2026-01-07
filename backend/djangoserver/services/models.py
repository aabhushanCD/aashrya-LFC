from django.db import models
from django.core.validators import MinValueValidator
import uuid
from caretakers.models import CaretakerProfile
# Create your models here.
class ServiceCategory(models.Model):
    """Service categories (Elder Care, Child Care, etc.)"""
    category_id = models.CharField( primary_key=True, default=uuid.uuid4, editable=False)
    category_name = models.CharField(max_length=100, unique=True)
    description = models.TextField(blank=True, null=True)
    
    class Meta:
        db_table = 'service_categories'
        verbose_name_plural = 'Service Categories'
    
    def __str__(self):
        return self.category_name


class Service(models.Model):
    """Services offered by caretakers"""
    
    DURATION_TYPES = (
        ('hourly', 'Hourly'),
        ('daily', 'Daily'),
        ('weekly', 'Weekly'),
        ('monthly', 'Monthly'),
    )
    
    service_id = models.CharField( primary_key=True, default=uuid.uuid4, editable=False)
    caretaker = models.ForeignKey(CaretakerProfile, on_delete=models.CASCADE, related_name='services')
    category = models.ForeignKey(ServiceCategory, on_delete=models.PROTECT)
    service_name = models.CharField(max_length=255)
    description = models.TextField()
    price = models.DecimalField(max_digits=10, decimal_places=2, validators=[MinValueValidator(0)])
    duration_type = models.CharField(max_length=20, choices=DURATION_TYPES)
    
    class Meta:
        db_table = 'services'
        indexes = [
            models.Index(fields=['caretaker', 'category']),
        ]
    
    def __str__(self):
        return f"{self.service_name} by {self.caretaker.user.name}"
