from django.core.validators import MinValueValidator
from django.db import models
from django.utils import timezone

from agreement.models import Agreement
import uuid


class EscrowTransaction(models.Model):
    """Escrow transactions for secure payments"""

    STATUS_CHOICES = (
        ('pending', 'Awaiting Funding'),
        ('held', 'Held'),
        ('released', 'Released to Caretaker'),
        ('refunded', 'Refunded to Vendor'),
        ('disputed', 'Disputed'),
        ('cancelled', 'Cancelled'),
    )

    escrow_id = models.CharField(primary_key=True, default=uuid.uuid4, editable=False)
    agreement = models.OneToOneField(Agreement, on_delete=models.CASCADE, related_name='escrow')
    total_amount = models.DecimalField(max_digits=10, decimal_places=2, validators=[MinValueValidator(0)])
    platform_fee = models.DecimalField(max_digits=10, decimal_places=2, validators=[MinValueValidator(0)])
    escrow_status = models.CharField(max_length=20, choices=STATUS_CHOICES, default='pending')

    class Meta:
        db_table = 'escrow_transactions'

    def __str__(self):
        return f"Escrow {self.escrow_id} - {self.escrow_status}"


class Payment(models.Model):
    """Payment attempt through a pluggable gateway."""

    STATUS_CHOICES = (
        ('initiated', 'Initiated'),
        ('pending', 'Pending'),
        ('completed', 'Completed'),
        ('failed', 'Failed'),
        ('refunded', 'Refunded'),
    )

    payment_id = models.CharField(primary_key=True, default=uuid.uuid4, editable=False)
    escrow = models.ForeignKey(EscrowTransaction, on_delete=models.CASCADE, related_name='payments')
    gateway = models.CharField(max_length=50, default='')
    payment_method = models.CharField(max_length=50)
    amount = models.DecimalField(max_digits=10, decimal_places=2, validators=[MinValueValidator(0)], default=0)
    status = models.CharField(max_length=20, choices=STATUS_CHOICES, default='initiated')

    provider_payment_id = models.CharField(max_length=255, blank=True, default='')
    provider_reference = models.CharField(max_length=255, blank=True, default='')
    gateway_payload = models.JSONField(default=dict, blank=True)
    failure_reason = models.TextField(blank=True, default='')

    paid_at = models.DateTimeField(null=True, blank=True)
    release_date = models.DateTimeField(null=True, blank=True)
    created_at = models.DateTimeField(default=timezone.now)
    updated_at = models.DateTimeField(auto_now=True)

    class Meta:
        db_table = 'payments'
        ordering = ['-created_at']

    def __str__(self):
        return f"Payment {self.payment_id} - {self.gateway} ({self.status})"
