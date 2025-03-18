# chat/models.py
from django.db import models
from django.contrib.auth.models import User

class Agent(models.Model):
    DEPARTMENT_CHOICES = [
        ('technical', 'Technical Support'),
        ('billing', 'Billing Support'),
        ('general', 'General Support'),
    ]
    STATUS_CHOICES = [
        ('online', 'Online'),
        ('busy', 'Busy'),
        ('away', 'Away'),
    ]
    
    user = models.OneToOneField(User, on_delete=models.CASCADE)
    department = models.CharField(max_length=20, choices=DEPARTMENT_CHOICES)
    status = models.CharField(max_length=10, choices=STATUS_CHOICES, default='online')
    avatar = models.ImageField(blank=True, upload_to='media/agents/', default="/media/agents/836.jpg")

    def __str__(self):
        return f"{self.user.get_full_name()} ({self.department})"