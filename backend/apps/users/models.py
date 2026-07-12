from django.db import models
from django.contrib.auth.models import AbstractUser
from django.db.models.signals import post_save
from django.dispatch import receiver

class User(AbstractUser):
    """
    Custom user model where email is unique and used for auth if needed, 
    but keeping standard username for Twitter-like handle behavior.
    """
    email = models.EmailField(unique=True, blank=False)
    is_verified_email = models.BooleanField(default=False)
    verification_token = models.CharField(max_length=255, blank=True, null=True)

    class Meta:
        db_table = 'users'
        indexes = [
            models.Index(fields=['email']),
            models.Index(fields=['username']),
        ]

    def __str__(self):
        return f"@{self.username}"


class Profile(models.Model):
    """
    Stores user's social profile details, avatars, statistics, and settings.
    """
    class PrivacyChoice(models.TextChoices):
        PUBLIC = 'PUBLIC', 'Public'
        PRIVATE = 'PRIVATE', 'Private'

    user = models.OneToOneField(User, on_delete=models.CASCADE, related_name='profile')
    avatar = models.ImageField(upload_to='avatars/', blank=True, null=True)
    cover = models.ImageField(upload_to='covers/', blank=True, null=True)
    bio = models.TextField(max_length=160, blank=True, null=True)
    website = models.URLField(max_length=200, blank=True, null=True)
    location = models.CharField(max_length=100, blank=True, null=True)
    birthday = models.DateField(blank=True, null=True)
    is_verified = models.BooleanField(default=False)  # Admin checkmark
    privacy_setting = models.CharField(
        max_length=10, 
        choices=PrivacyChoice.choices, 
        default=PrivacyChoice.PUBLIC
    )

    class Meta:
        db_table = 'profiles'

    def __str__(self):
        return f"Profile of @{self.user.username}"


class Follow(models.Model):
    """
    Follower relationships.
    """
    follower = models.ForeignKey(User, on_delete=models.CASCADE, related_name='following_set')
    followed = models.ForeignKey(User, on_delete=models.CASCADE, related_name='followers_set')
    created_at = models.DateTimeField(auto_now_add=True)

    class Meta:
        db_table = 'follows'
        unique_together = ('follower', 'followed')
        indexes = [
            models.Index(fields=['follower']),
            models.Index(fields=['followed']),
        ]

    def __str__(self):
        return f"@{self.follower.username} follows @{self.followed.username}"


class Block(models.Model):
    """
    User blocks. Prevent interaction & visibility.
    """
    blocker = models.ForeignKey(User, on_delete=models.CASCADE, related_name='blocking_set')
    blocked = models.ForeignKey(User, on_delete=models.CASCADE, related_name='blocked_by_set')
    created_at = models.DateTimeField(auto_now_add=True)

    class Meta:
        db_table = 'blocks'
        unique_together = ('blocker', 'blocked')
        indexes = [
            models.Index(fields=['blocker']),
            models.Index(fields=['blocked']),
        ]

    def __str__(self):
        return f"@{self.blocker.username} blocked @{self.blocked.username}"


class Mute(models.Model):
    """
    User mutes. Hides tweets/notifications without unfollowing/blocking.
    """
    muter = models.ForeignKey(User, on_delete=models.CASCADE, related_name='muting_set')
    muted = models.ForeignKey(User, on_delete=models.CASCADE, related_name='muted_by_set')
    created_at = models.DateTimeField(auto_now_add=True)

    class Meta:
        db_table = 'mutes'
        unique_together = ('muter', 'muted')
        indexes = [
            models.Index(fields=['muter']),
            models.Index(fields=['muted']),
        ]

    def __str__(self):
        return f"@{self.muter.username} muted @{self.muted.username}"


# Signals for automatic Profile creation
@receiver(post_save, sender=User)
def create_user_profile(sender, instance, created, **kwargs):
    if created:
        Profile.objects.create(user=instance)

@receiver(post_save, sender=User)
def save_user_profile(sender, instance, **kwargs):
    if hasattr(instance, 'profile'):
        instance.profile.save()
