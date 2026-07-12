from django.db import models
from django.contrib.auth import get_user_model
from apps.tweets.models import Tweet
from apps.users.models import Profile

User = get_user_model()

class Report(models.Model):
    """
    Moderation content reports submitted by users against tweets or profiles.
    """
    class ReportStatus(models.TextChoices):
        PENDING = 'PENDING', 'Pending Review'
        RESOLVED = 'RESOLVED', 'Resolved'
        IGNORED = 'IGNORED', 'Ignored'

    reporter = models.ForeignKey(User, on_delete=models.CASCADE, related_name='reports_submitted')
    tweet = models.ForeignKey(Tweet, on_delete=models.CASCADE, null=True, blank=True, related_name='reports')
    reported_profile = models.ForeignKey(Profile, on_delete=models.CASCADE, null=True, blank=True, related_name='reports')
    reason = models.TextField(max_length=500)
    status = models.CharField(
        max_length=20, 
        choices=ReportStatus.choices, 
        default=ReportStatus.PENDING
    )
    created_at = models.DateTimeField(auto_now_add=True)
    updated_at = models.DateTimeField(auto_now=True)

    class Meta:
        db_table = 'reports'
        ordering = ['-created_at']

    def __str__(self):
        target = f"Tweet #{self.tweet.id}" if self.tweet else f"Profile of @{self.reported_profile.user.username}"
        return f"Report #{self.id} by @{self.reporter.username} on {target} ({self.status})"
