from django.db import models
from django.contrib.auth.models import AbstractBaseUser, PermissionsMixin, BaseUserManager

from django.core.validators import MinValueValidator, MaxValueValidator
from decimal import Decimal
import uuid


# ==================== USER MANAGEMENT ====================

class UserManager(BaseUserManager):
    """Custom user manager for phone-based authentication"""
    
    def create_user(self, phone, password=None, email=None, name=None, **extra_fields):
        if not phone:
            raise ValueError("Phone number must be provided")
        if not email:
            raise ValueError("Email must be provided")
        if not name:
            raise ValueError("Name must be provided")
        
        email = self.normalize_email(email)
        user = self.model(phone=phone, email=email, name=name, **extra_fields)
        user.set_password(password)
        user.save(using=self._db)
        return user

    def create_superuser(self, phone, password, email=None, name=None, **extra_fields):
        extra_fields.setdefault('is_staff', True)
        extra_fields.setdefault('is_superuser', True)
        extra_fields.setdefault('is_verified', True)
        
        if not email:
            email = f"{phone}@admin.com"
        if not name:
            name = "Admin User"
        
        return self.create_user(phone, password, email, name, **extra_fields)



class User(AbstractBaseUser, PermissionsMixin):
    """Main user model with phone-based authentication"""
    
    STATUS_CHOICES = (
        ('active', 'Active'),
        ('inactive', 'Inactive'),
        ('suspended', 'Suspended'),
        ('pending', 'Pending Verification'),
    )
    ROLE_CHOICES = (('caretaker','Caretaker'),('careseeker','Careseeker'),('admin','Admin'))
    
    id = models.BigAutoField(primary_key=True)
    name = models.CharField(max_length=255)
    email = models.EmailField(max_length=254, unique=True)
    phone = models.CharField(max_length=20, unique=True)
    
    status = models.CharField(max_length=20, choices=STATUS_CHOICES, default='pending')
    is_verified = models.BooleanField(default=False)
    role = models.CharField(choices=ROLE_CHOICES, default="careseeker")
    created_at = models.DateTimeField(auto_now_add=True)
    
    # Django admin/auth related fields
    is_staff = models.BooleanField(default=False)
    is_active = models.BooleanField(default=True)
    
    objects = UserManager()
    
    USERNAME_FIELD = 'phone'
    REQUIRED_FIELDS = ['email', 'name']
    
    class Meta:
        db_table = 'users'
        indexes = [
            models.Index(fields=['email']),
            models.Index(fields=['phone']),
        ]
    
    def __str__(self):
        return f"{self.name} ({self.phone})"


# ==================== DOCUMENTS ====================

class Document(models.Model):
    """User uploaded documents (KYC, certifications, etc.)"""
    
    DOCUMENT_TYPES = (
        ('id_proof', 'ID Proof'),
        ('address_proof', 'Address Proof'),
        ('certificate', 'Certificate'),
        ('other', 'Other'),
    )
    
    STATUS_CHOICES = (
        ('pending', 'Pending Review'),
        ('approved', 'Approved'),
        ('rejected', 'Rejected'),
    )
    
    document_id = models.CharField( primary_key=True, default=uuid.uuid4, editable=False)
    user = models.ForeignKey(User, on_delete=models.CASCADE, related_name='documents')
    document_type = models.CharField(max_length=50, choices=DOCUMENT_TYPES)
    file_path = models.FileField(upload_to='documents/%Y/%m/%d/')
    status = models.CharField(max_length=20, choices=STATUS_CHOICES, default='pending')
    uploaded_at = models.DateTimeField(auto_now_add=True)
    
    class Meta:
        db_table = 'documents'
        ordering = ['-uploaded_at']
    
    def __str__(self):
        return f"{self.user.name} - {self.document_type}"


# ==================== CARETAKER PROFILE ====================

# class CaretakerProfile(models.Model):
#     """Extended profile for caretakers"""

#     VERIFICATION_STATUS = (
#         ('pending', 'Pending'),
#         ('verified', 'Verified'),
#         ('rejected', 'Rejected'),
#     )

#     caretaker_id = models.CharField(
#         primary_key=True,
#         default=lambda: str(uuid.uuid4()),
#         max_length=36,
#         editable=False
#     )
#     user = models.OneToOneField(
#         'User',
#         on_delete=models.CASCADE,
#         related_name='caretaker_profile'
#     )
#     experience_years = models.IntegerField(
#         validators=[MinValueValidator(0)],
#         default=0
#     )
#     certifications = models.TextField(
#         blank=True,
#         null=True,
#         help_text="Comma-separated list of certifications"
#     )
#     bio = models.TextField(
#         blank=True,
#         null=True,
#         max_length=1000
#     )
#     hourly_rate = models.DecimalField(
#         max_digits=10,
#         decimal_places=2,
#         validators=[MinValueValidator(Decimal('0'))],
#         default=Decimal('0.00')
#     )
#     rating = models.DecimalField(
#         max_digits=3,
#         decimal_places=2,
#         validators=[
#             MinValueValidator(Decimal('0')),
#             MaxValueValidator(Decimal('5'))
#         ],
#         default=Decimal('0.00')  
#     )
#     verification_status = models.CharField(
#         max_length=20,
#         choices=VERIFICATION_STATUS,
#         default='pending'
#     )

#     class Meta:
#         db_table = 'caretaker_profiles'

#     def __str__(self):
#         return f"Caretaker: {self.user.name}"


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
