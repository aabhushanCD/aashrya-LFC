from django.db import models
import uuid
from accounts.models import User
from django.core.validators import MinValueValidator, MaxValueValidator
from vacancy.models import Vacancy
# Create your models here.
class Review(models.Model):
    """User reviews and ratings"""
    reviewer = models.ForeignKey(
        User,
        on_delete=models.CASCADE,
        related_name="given_reviews",
        null=True,
    )

    reviewee = models.ForeignKey(
        User,
        on_delete=models.CASCADE,
        related_name="received_reviews",
        null=True,
    )
    job = models.ForeignKey(
        Vacancy, 
        on_delete=models.CASCADE,
        related_name="reviews",
        null= True,
    )
    
    is_visible = models.BooleanField(default=False)
    rating = models.PositiveSmallIntegerField(
    validators=[MinValueValidator(1), MaxValueValidator(5)],
    help_text="Rating from 1 to 5")
    comment = models.TextField(blank=True, null=True, max_length=2000)
    created_at = models.DateTimeField(auto_now_add=True)
    
    class Meta:
        db_table = 'reviews'
        ordering = ['-created_at']
        unique_together = ("reviewer", "reviewee","job")
        indexes = [models.Index(fields=["job", "is_visible"]),]
    
    def __str__(self):
        return f"{self.reviewer} -> {self.reviewee} ({self.rating})"


class Message(models.Model):
    """Messages between agreement participants"""
    message_id = models.CharField( primary_key=True, default=uuid.uuid4, editable=False)
    agreement = models.ForeignKey(
        'agreement.Agreement',
        on_delete=models.CASCADE,
        related_name='messages',
        null=True,
        blank=True,
    )
    sender = models.ForeignKey(User, on_delete=models.CASCADE, related_name='sent_messages')
    receiver = models.ForeignKey(User, on_delete=models.CASCADE, related_name='received_messages')
    content = models.TextField()
    is_read = models.BooleanField(default=False)
    sent_at = models.DateTimeField(auto_now_add=True)
    
    class Meta:
        db_table = 'messages'
        ordering = ['-sent_at']
    
    def __str__(self):
        return f"Message from {self.sender.name} to {self.receiver.name}"