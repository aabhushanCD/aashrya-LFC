from django.db import models
import uuid

from agreement.models import Agreement

# Create your models here.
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