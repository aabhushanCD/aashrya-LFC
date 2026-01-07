from django.contrib.auth.models import AbstractBaseUser, BaseUserManager, PermissionsMixin
from django.db import models
from django.core.validators import MinValueValidator, MaxValueValidator

import uuid
# Create your models here.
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
