from django.db import models
from django.contrib.auth import get_user_model

User = get_user_model()

class Conversation(models.Model):
    """
    Represents a direct message thread between multiple users (typically one-to-one, 
    but expandable).
    """
    participants = models.ManyToManyField(User, related_name='conversations')
    created_at = models.DateTimeField(auto_now_add=True)
    updated_at = models.DateTimeField(auto_now=True)

    class Meta:
        db_table = 'conversations'
        ordering = ['-updated_at']

    def __str__(self):
        participants_handles = ", ".join([f"@{u.username}" for u in self.participants.all()[:3]])
        return f"Conversation #{self.id} with [{participants_handles}]"


class Message(models.Model):
    """
    A single direct message sent inside a conversation. Supports text and media attachments.
    """
    conversation = models.ForeignKey(Conversation, on_delete=models.CASCADE, related_name='messages')
    sender = models.ForeignKey(User, on_delete=models.CASCADE, related_name='sent_messages')
    content = models.TextField(blank=True, null=True)
    
    # Media & File attachments
    file = models.FileField(upload_to='chat_attachments/', blank=True, null=True)
    file_type = models.CharField(max_length=50, blank=True, null=True)  # e.g., 'IMAGE', 'VIDEO', 'FILE'
    
    is_read = models.BooleanField(default=False)
    created_at = models.DateTimeField(auto_now_add=True)

    class Meta:
        db_table = 'messages'
        ordering = ['created_at']
        indexes = [
            models.Index(fields=['conversation', 'created_at']),
        ]

    def __str__(self):
        snippet = self.content[:30] if self.content else f"[File: {self.file_type}]"
        return f"Message #{self.id} from @{self.sender.username}: {snippet}"


class MessageReaction(models.Model):
    """
    Emoji reactions to direct messages.
    """
    message = models.ForeignKey(Message, on_delete=models.CASCADE, related_name='reactions')
    user = models.ForeignKey(User, on_delete=models.CASCADE, related_name='message_reactions')
    emoji = models.CharField(max_length=20)  # e.g., "❤️", "👍", "😂"
    created_at = models.DateTimeField(auto_now_add=True)

    class Meta:
        db_table = 'message_reactions'
        unique_together = ('message', 'user', 'emoji')

    def __str__(self):
        return f"@{self.user.username} reacted {self.emoji} to Message #{self.message.id}"
