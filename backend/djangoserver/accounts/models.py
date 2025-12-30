from django.contrib.auth.models import AbstractBaseUser, BaseUserManager, PermissionsMixin
from django.db import models

#user manager
class UserManager(BaseUserManager):
    def create_user(self, phone_number, password=None, role=None, email=None, full_name=None, **extra_fields):
        if not phone_number:
            raise ValueError("Phone number must be provided")
        if role not in ['caretaker', 'careseeker']:
            raise ValueError("Role must be either 'caretaker' or 'careseeker'")
        if not email:
            raise ValueError("Email must be provided")
        if not full_name:
            raise ValueError("Full name must be provided")
        user = self.model(
            phone_number=phone_number,
            role=role,
            email=self.normalize_email(email),
            full_name=full_name,
            **extra_fields
        )
        user.set_password(password)
        user.save(using=self._db)
        return user

    def create_superuser(self, phone_number, password, email=None, full_name=None, **extra_fields):
        extra_fields.setdefault('is_staff', True)
        extra_fields.setdefault('is_superuser', True)

        if not email:
            raise ValueError("Email must be provided")
        if not full_name:
            raise ValueError("Full name must be provided")
        user = self.model(
            phone_number=phone_number,
            role='admin',
            email=self.normalize_email(email),
            full_name=full_name,
            **extra_fields
        )
        user.set_password(password)
        user.save(using=self._db)
        return user

#user model
class User(AbstractBaseUser, PermissionsMixin):
    ROLE_CHOICES = (
        ('caretaker', 'Caretaker'),
        ('careseeker', 'Careseeker'),
    )

    phone_number = models.CharField(max_length=15, unique=True)
    email = models.EmailField(unique=True)
    full_name = models.CharField(max_length=255)
    role = models.CharField(max_length=20, choices=ROLE_CHOICES)
    is_active = models.BooleanField(default=True)
    is_staff = models.BooleanField(default=False)
    objects = UserManager()

    USERNAME_FIELD = 'phone_number'  #login will use phone number
    REQUIRED_FIELDS = ['full_name', 'role', 'email']  #required for superuser creation

    def __str__(self):
        return f"{self.full_name} ({self.role})"

#caretaker Profile / KYC
class CaretakerProfile(models.Model):
    user = models.OneToOneField(User, on_delete=models.CASCADE, primary_key=True)
    kyc_verified = models.BooleanField(default=False)
    skills = models.TextField(blank=True, null=True)
    experience_years = models.IntegerField(blank=True, null=True)
    location = models.CharField(max_length=255, blank=True, null=True)
    id_proof = models.FileField(upload_to='kyc_docs/', blank=True, null=True)

    def __str__(self):
        return f"Caretaker Profile: {self.user.phone_number}"

#careseeker profile/KYC
class CareseekerProfile(models.Model):
    user = models.OneToOneField(User, on_delete=models.CASCADE, primary_key=True)
    kyc_verified = models.BooleanField(default=False)
    company_name = models.CharField(max_length=255, blank=True, null=True)
    address = models.TextField(blank=True, null=True)
    id_proof = models.FileField(upload_to='kyc_docs/', blank=True, null=True)

    def __str__(self):
        return f"Careseeker Profile: {self.user.phone_number}"
