# tickets/models.py
from django.utils import timezone
from django.db import models
from django.contrib.auth import get_user_model

User = get_user_model()

class Ticket(models.Model):
    PRIORITY_CHOICES = [
        ('low', 'Low'),
        ('medium', 'Medium'),
        ('high', 'High'),
    ]
    STATUS_CHOICES = [
        ('open', 'Open'),
        ('pending', 'Pending'),
        ('closed', 'Closed'),
    ]

    subject = models.CharField(max_length=255)
    description = models.TextField()
    customer = models.CharField(max_length=100) 
    priority = models.CharField(max_length=10, choices=PRIORITY_CHOICES)
    status = models.CharField(max_length=10, choices=STATUS_CHOICES, default='open')
    assigned_agent = models.CharField(max_length=255, blank=True, null=True)
    created_at = models.DateTimeField(auto_now_add=True)
    closed = models.DateTimeField(null=True, blank=True)
    created_by = models.ForeignKey(User, on_delete=models.CASCADE, null=True, related_name='tickets')

    def __str__(self):
        return self.subject
    
    def save(self, *args, **kwargs):
        # Automatically set closed date when status changes to closed
        if self.status == 'closed' and not self.closed:
            self.closed = timezone.now()
        elif self.status != 'closed' and self.closed:
            self.closed = None
        super().save(*args, **kwargs)

User = get_user_model()

class DescriptionHistory(models.Model):
    ticket = models.ForeignKey(Ticket, on_delete=models.CASCADE, related_name='history')
    description = models.TextField()
    edited_by = models.ForeignKey(User, on_delete=models.SET_NULL, null=True, blank=True)
    timestamp = models.DateTimeField(auto_now_add=True)

    def __str__(self):
        return f"Edit by {self.edited_by} at {self.timestamp}"
