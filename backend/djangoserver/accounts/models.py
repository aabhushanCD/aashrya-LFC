from django.contrib.auth.models import AbstractBaseUser, BaseUserManager, PermissionsMixin
from django.db import models
from django.core.validators import MinValueValidator, MaxValueValidator
from django.utils import timezone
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
    
    user_id = models.CharField(primary_key=True, default=uuid.uuid4, editable=False)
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

class CaretakerProfile(models.Model):
    """Extended profile for caretakers"""
    
    VERIFICATION_STATUS = (
        ('pending', 'Pending'),
        ('verified', 'Verified'),
        ('rejected', 'Rejected'),
    )
    
    caretaker_id = models.CharField( primary_key=True, default=uuid.uuid4, editable=False)
    user = models.OneToOneField(User, on_delete=models.CASCADE, related_name='caretaker_profile')
    experience_years = models.IntegerField(validators=[MinValueValidator(0)], default=0)
    certifications = models.TextField(blank=True, null=True, help_text="Comma-separated list of certifications")
    bio = models.TextField(blank=True, null=True, max_length=1000)
    hourly_rate = models.DecimalField(max_digits=10, decimal_places=2, validators=[MinValueValidator(0)])
    rating = models.DecimalField(
        max_digits=3, 
        decimal_places=2, 
        validators=[MinValueValidator(0), MaxValueValidator(5)],
        default=0
    )
    verification_status = models.CharField(max_length=20, choices=VERIFICATION_STATUS, default='pending')
    
    class Meta:
        db_table = 'caretaker_profiles'
    
    def __str__(self):
        return f"Caretaker: {self.user.name}"


# ==================== SERVICES ====================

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
    
    availability_id = models.CharField( primary_key=True, default=uuid.uuid4, editable=False)
    caretaker = models.ForeignKey(CaretakerProfile, on_delete=models.CASCADE, related_name='availabilities')
    day_of_week = models.CharField(max_length=20, choices=DAYS_OF_WEEK)
    start_time = models.TimeField()
    end_time = models.TimeField()
    
    class Meta:
        db_table = 'availability'
        verbose_name_plural = 'Availabilities'
        unique_together = ['caretaker', 'day_of_week', 'start_time']
    
    def __str__(self):
        return f"{self.caretaker.user.name} - {self.day_of_week} ({self.start_time}-{self.end_time})"


# ==================== LOCATION ====================

class Location(models.Model):
    """User location/service area"""
    location_id = models.CharField( primary_key=True, default=uuid.uuid4, editable=False)
    user = models.ForeignKey(User, on_delete=models.CASCADE, related_name='locations')
    latitude = models.DecimalField(max_digits=9, decimal_places=6)
    longitude = models.DecimalField(max_digits=9, decimal_places=6)
    address = models.TextField()
    radius_km = models.DecimalField(max_digits=5, decimal_places=2, validators=[MinValueValidator(0)])
    
    class Meta:
        db_table = 'locations'
    
    def __str__(self):
        return f"{self.user.name} - {self.address}"


# ==================== CARE REQUESTS ====================

class CareRequest(models.Model):
    """Care service requests from vendors"""
    
    CARE_TYPES = (
        ('elder_care', 'Elder Care'),
        ('child_care', 'Child Care'),
        ('disabled_care', 'Disabled Care'),
        ('pet_care', 'Pet Care'),
        ('other', 'Other'),
    )
    
    STATUS_CHOICES = (
        ('pending', 'Pending'),
        ('accepted', 'Accepted'),
        ('rejected', 'Rejected'),
        ('completed', 'Completed'),
        ('cancelled', 'Cancelled'),
    )
    
    request_id = models.CharField( primary_key=True, default=uuid.uuid4, editable=False)
    vendor = models.ForeignKey(User, on_delete=models.CASCADE, related_name='care_requests')
    care_type = models.CharField(max_length=50, choices=CARE_TYPES)
    description = models.TextField()
    start_date = models.DateTimeField()
    end_date = models.DateTimeField()
    status = models.CharField(max_length=20, choices=STATUS_CHOICES, default='pending')
    
    class Meta:
        db_table = 'care_requests'
        ordering = ['-start_date']
    
    def __str__(self):
        return f"Request {self.request_id} by {self.vendor.name}"


# ==================== AGREEMENTS ====================

class Agreement(models.Model):
    """Service agreements between caretaker and vendor"""
    
    STATUS_CHOICES = (
        ('pending', 'Pending'),
        ('active', 'Active'),
        ('completed', 'Completed'),
        ('terminated', 'Terminated'),
    )
    
    agreement_id = models.CharField( primary_key=True, default=uuid.uuid4, editable=False)
    request = models.OneToOneField(CareRequest, on_delete=models.CASCADE, related_name='agreement')
    caretaker = models.ForeignKey(CaretakerProfile, on_delete=models.CASCADE, related_name='agreements')
    agreed_price = models.DecimalField(max_digits=10, decimal_places=2, validators=[MinValueValidator(0)])
    start_date = models.DateTimeField()
    end_date = models.DateTimeField()
    agreement_status = models.CharField(max_length=20, choices=STATUS_CHOICES, default='pending')
    
    class Meta:
        db_table = 'agreements'
    
    def __str__(self):
        return f"Agreement {self.agreement_id}"


# ==================== ESCROW & PAYMENTS ====================

class EscrowTransaction(models.Model):
    """Escrow transactions for secure payments"""
    
    STATUS_CHOICES = (
        ('held', 'Held'),
        ('released', 'Released to Caretaker'),
        ('refunded', 'Refunded to Vendor'),
        ('disputed', 'Disputed'),
    )
    
    escrow_id = models.CharField( primary_key=True, default=uuid.uuid4, editable=False)
    agreement = models.OneToOneField(Agreement, on_delete=models.CASCADE, related_name='escrow')
    total_amount = models.DecimalField(max_digits=10, decimal_places=2, validators=[MinValueValidator(0)])
    platform_fee = models.DecimalField(max_digits=10, decimal_places=2, validators=[MinValueValidator(0)])
    escrow_status = models.CharField(max_length=20, choices=STATUS_CHOICES, default='held')
    
    class Meta:
        db_table = 'escrow_transactions'
    
    def __str__(self):
        return f"Escrow {self.escrow_id} - {self.escrow_status}"


class Payment(models.Model):
    """Payment records"""
    
    PAYMENT_METHODS = (
        ('credit_card', 'Credit Card'),
        ('debit_card', 'Debit Card'),
        ('upi', 'UPI'),
        ('net_banking', 'Net Banking'),
        ('wallet', 'Wallet'),
    )
    
    payment_id = models.CharField( primary_key=True, default=uuid.uuid4, editable=False)
    escrow = models.ForeignKey(EscrowTransaction, on_delete=models.CASCADE, related_name='payments')
    payment_method = models.CharField(max_length=50, choices=PAYMENT_METHODS)
    paid_at = models.DateTimeField(auto_now_add=True)
    release_date = models.DateTimeField(null=True, blank=True)
    
    class Meta:
        db_table = 'payments'
        ordering = ['-paid_at']
    
    def __str__(self):
        return f"Payment {self.payment_id}"


# ==================== REVIEWS & MESSAGES ====================

class Review(models.Model):
    """User reviews and ratings"""
    review_id = models.CharField( primary_key=True, default=uuid.uuid4, editable=False)
    from_user = models.ForeignKey(User, on_delete=models.CASCADE, related_name='reviews_given')
    to_user = models.ForeignKey(User, on_delete=models.CASCADE, related_name='reviews_received')
    rating = models.DecimalField(
        max_digits=3, 
        decimal_places=2, 
        validators=[MinValueValidator(0), MaxValueValidator(5)]
    )
    comment = models.TextField(blank=True, null=True)
    created_at = models.DateTimeField(auto_now_add=True)
    
    class Meta:
        db_table = 'reviews'
        ordering = ['-created_at']
        unique_together = ['from_user', 'to_user']
    
    def __str__(self):
        return f"Review from {self.from_user.name} to {self.to_user.name}"


class Message(models.Model):
    """Messages between users"""
    message_id = models.CharField( primary_key=True, default=uuid.uuid4, editable=False)
    sender = models.ForeignKey(User, on_delete=models.CASCADE, related_name='sent_messages')
    receiver = models.ForeignKey(User, on_delete=models.CASCADE, related_name='received_messages')
    content = models.TextField()
    sent_at = models.DateTimeField(auto_now_add=True)
    
    class Meta:
        db_table = 'messages'
        ordering = ['-sent_at']
    
    def __str__(self):
        return f"Message from {self.sender.name} to {self.receiver.name}"


# ==================== NOTIFICATIONS ====================

class Notification(models.Model):
    """User notifications"""
    notification_id = models.CharField( primary_key=True, default=uuid.uuid4, editable=False)
    user = models.ForeignKey(User, on_delete=models.CASCADE, related_name='notifications')
    message = models.TextField()
    is_read = models.BooleanField(default=False)
    created_at = models.DateTimeField(auto_now_add=True)
    
    class Meta:
        db_table = 'notifications'
        ordering = ['-created_at']
    
    def __str__(self):
        return f"Notification for {self.user.name}"


# ==================== DISPUTES ====================

class Dispute(models.Model):
    """Dispute resolution"""
    
    STATUS_CHOICES = (
        ('open', 'Open'),
        ('under_review', 'Under Review'),
        ('resolved', 'Resolved'),
        ('closed', 'Closed'),
    )
    
    dispute_id = models.CharField( primary_key=True, default=uuid.uuid4, editable=False)
    agreement = models.ForeignKey(Agreement, on_delete=models.CASCADE, related_name='disputes')
    issue_description = models.TextField()
    status = models.CharField(max_length=20, choices=STATUS_CHOICES, default='open')
    resolution = models.TextField(blank=True, null=True)
    
    class Meta:
        db_table = 'disputes'
    
    def __str__(self):
        return f"Dispute {self.dispute_id} - {self.status}"


# ==================== ADMIN ACTION LOG ====================

class AdminActionLog(models.Model):
    """Log of admin actions"""
    
    ACTION_TYPES = (
        ('user_verify', 'User Verification'),
        ('user_suspend', 'User Suspension'),
        ('dispute_resolve', 'Dispute Resolution'),
        ('payment_release', 'Payment Release'),
        ('other', 'Other'),
    )
    
    log_id = models.CharField( primary_key=True, default=uuid.uuid4, editable=False)
    admin = models.ForeignKey(User, on_delete=models.CASCADE, related_name='admin_actions')
    action_type = models.CharField(max_length=50, choices=ACTION_TYPES)
    action_date = models.DateTimeField(auto_now_add=True)
    target_entity = models.CharField(max_length=255, help_text="ID of affected entity")
    
    class Meta:
        db_table = 'admin_action_logs'
        ordering = ['-action_date']
    
    def __str__(self):
        return f"{self.admin.name} - {self.action_type}"

# ---------------------------------------------------------------

# from django.contrib.auth.models import AbstractUser
# from django.db import models

# class User(AbstractUser):
#     ROLE_CHOICES = (
#         ('caretaker', 'Caretaker'),
#         ('careseeker', 'Care Seeker'),
#     )
#     role = models.CharField(max_length=20, choices=ROLE_CHOICES)

# class CaretakerProfile(models.Model):
#     user = models.OneToOneField(User, on_delete=models.CASCADE)
#     bio = models.TextField()
#     experience_years = models.IntegerField()
#     hourly_rate = models.DecimalField(max_digits=6, decimal_places=2)

# class CareSeekerProfile(models.Model):
#     user = models.OneToOneField(User, on_delete=models.CASCADE)
#     address = models.CharField(max_length=255)
#     medical_notes = models.TextField(blank=True)

# class Service(models.Model):
#     name = models.CharField(max_length=100)
#     description = models.TextField()


# class Booking(models.Model):
#     caretaker = models.ForeignKey(CaretakerProfile, on_delete=models.CASCADE)
#     careseeker = models.ForeignKey(CareSeekerProfile, on_delete=models.CASCADE)
#     service = models.ForeignKey(Service, on_delete=models.SET_NULL, null=True)
#     date = models.DateField()
#     hours = models.IntegerField()
#     status = models.CharField(
#         max_length=20,
#         choices=[('pending','Pending'),('accepted','Accepted'),('completed','Completed')],
#         default='pending'
#     )

# class Review(models.Model):
#     booking = models.OneToOneField(Booking, on_delete=models.CASCADE)
#     rating = models.IntegerField()
#     comment = models.TextField()