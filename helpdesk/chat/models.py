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
    avatar = models.ImageField(blank=True, upload_to='media/agents/', default="/media/agents/default-avatar.png")

    def __str__(self):
        return f"{self.user.get_full_name()} ({self.department})"

class ChatMessage(models.Model):
    agent = models.ForeignKey(Agent, on_delete=models.CASCADE)
    customer = models.ForeignKey(User, on_delete=models.CASCADE, related_name='customer_messages')
    sender = models.ForeignKey(User, on_delete=models.CASCADE, related_name='sent_messages')
    message = models.TextField()
    timestamp = models.DateTimeField(auto_now_add=True)

    def __str__(self):
        return f"{self.sender.username}: {self.message[:50]}"