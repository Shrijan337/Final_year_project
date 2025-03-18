# tickets/models.py
from django.utils import timezone
from django.db import models

class Ticket(models.Model):
    PRIORITY_CHOICES = [
        ('low', 'Low'),
        ('medium', 'Medium'),
        ('high', 'High'),
    ]
    STATUS_CHOICES = [
        ('open', 'Open'),
        ('pending', 'Pending'),
        ('resolved', 'Resolved'),
        ('closed', 'Closed'),
    ]

    subject = models.CharField(max_length=255)
    description = models.TextField()
    priority = models.CharField(max_length=10, choices=PRIORITY_CHOICES)
    status = models.CharField(max_length=10, choices=STATUS_CHOICES, default='open')
    customer = models.CharField(max_length=255)
    assigned_agent = models.CharField(max_length=255, blank=True, null=True)
    created_at = models.DateTimeField(auto_now_add=True)
    closed = models.DateTimeField(null=True, blank=True)

    def __str__(self):
        return self.subject
    
    def save(self, *args, **kwargs):
        # Automatically set closed date when status changes to closed
        if self.status == 'closed' and not self.closed:
            self.closed = timezone.now()
        elif self.status != 'closed' and self.closed:
            self.closed = None
        super().save(*args, **kwargs)
