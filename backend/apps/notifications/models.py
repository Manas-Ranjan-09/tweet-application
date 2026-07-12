from django.db import models
from django.contrib.auth import get_user_model
from apps.tweets.models import Tweet

User = get_user_model()

class Notification(models.Model):
    """
    Notification model for system alerts and social notifications.
    """
    class NotificationType(models.TextChoices):
        LIKE = 'LIKE', 'Like'
        REPLY = 'REPLY', 'Reply'
        MENTION = 'MENTION', 'Mention'
        FOLLOW = 'FOLLOW', 'Follow'
        RETWEET = 'RETWEET', 'Retweet'
        QUOTE = 'QUOTE', 'Quote'
        LOGIN = 'LOGIN', 'Login'

    recipient = models.ForeignKey(
        User, 
        on_delete=models.CASCADE, 
        related_name='notifications_received'
    )
    sender = models.ForeignKey(
        User, 
        on_delete=models.CASCADE, 
        related_name='notifications_sent', 
        null=True, 
        blank=True
    )
    notification_type = models.CharField(
        max_length=20, 
        choices=NotificationType.choices
    )
    
    # Associated items (all optional depending on type)
    tweet = models.ForeignKey(
        Tweet, 
        on_delete=models.CASCADE, 
        null=True, 
        blank=True, 
        related_name='notifications'
    )
    # Reference messages.Message as a string to avoid circular dependency
    message = models.ForeignKey(
        'chat_messages.Message', 
        on_delete=models.CASCADE, 
        null=True, 
        blank=True, 
        related_name='notifications'
    )
    
    is_read = models.BooleanField(default=False)
    created_at = models.DateTimeField(auto_now_add=True)

    class Meta:
        db_table = 'notifications'
        ordering = ['-created_at']
        indexes = [
            models.Index(fields=['recipient', 'is_read']),
            models.Index(fields=['created_at']),
        ]

    def __str__(self):
        sender_name = f"@{self.sender.username}" if self.sender else "System"
        return f"Notification to @{self.recipient.username}: {self.notification_type} from {sender_name}"
