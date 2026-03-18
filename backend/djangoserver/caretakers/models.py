from django.db import models

from django.core.validators import MinValueValidator
from django.conf import settings
from location.models import Location
# Create your models here.
class UserProfile(models.Model):
    """Extended profile for UserProfile"""
    
    VERIFICATION_STATUS = (
        ('pending', 'Pending'),
        ('verified', 'Verified'),
        ('rejected', 'Rejected'),
    )
    
    # user_id = models.CharField( primary_key=True, default=uuid.uuid4, editable=False)
    user = models.OneToOneField(settings.AUTH_USER_MODEL, on_delete=models.CASCADE, related_name='user_profile')
    experience_years = models.IntegerField(validators=[MinValueValidator(0)], default=0)
    certifications = models.TextField(blank=True, null=True, help_text="Comma-separated list of certifications")
    location = models.ForeignKey(Location, on_delete=models.SET_NULL,related_name="profiles",blank=True, null=True)
    bio = models.TextField(blank=True, null=True, max_length=1000)
    hourly_rate = models.DecimalField(max_digits=10, decimal_places=2, validators=[MinValueValidator(0)])
    avg_rating = models.FloatField(default=0.0) 
    rating_count = models.PositiveIntegerField(default=0)
    verification_status = models.CharField(max_length=20, choices=VERIFICATION_STATUS, default='pending')
   
    class Meta:
        db_table = 'User_Profile'
    
    def __str__(self):
        return f"UserProfile: {self.user.name}"


