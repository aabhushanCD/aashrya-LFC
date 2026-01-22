from django.db import models
from django.conf import settings
import uuid

class Document(models.Model):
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

    document_id = models.UUIDField(
        primary_key=True,
        default=uuid.uuid4,
        editable=False
    )

    user = models.ForeignKey(
        settings.AUTH_USER_MODEL,
        on_delete=models.CASCADE,
        related_name='documents'
    )

    document_type = models.CharField(
        max_length=50,
        choices =DOCUMENT_TYPES
    )

    file_url = models.URLField(max_length=1000)

    status = models.CharField(
        max_length=20,
        choices=STATUS_CHOICES,
        default='pending'
    )

    uploaded_at = models.DateTimeField(auto_now_add=True)

    reviewed_at = models.DateTimeField(null=True, blank=True)
    reviewed_by = models.ForeignKey(
        settings.AUTH_USER_MODEL,
        null=True,
        blank=True,
        on_delete=models.SET_NULL,
        related_name='reviewed_documents'
    )

    rejection_reason = models.TextField(blank=True)

    class Meta:
        db_table = 'documents'
        ordering = ['-uploaded_at']
        constraints = [
            models.UniqueConstraint(
                fields=['user', 'document_type'],
                name='unique_document_per_type'
            )
        ]

    def __str__(self):
        return f"{self.user} - {self.document_type}"


