from django.db import models
from django.contrib.auth import get_user_model

User = get_user_model()

class Tweet(models.Model):
    """
    Core Tweet model. Supports text content, replies (via parent), 
    retweets (via retweet_of), and quote tweets (via quote).
    """
    author = models.ForeignKey(User, on_delete=models.CASCADE, related_name='tweets')
    content = models.TextField(max_length=280, blank=True, null=True)
    
    # Threading and Retweets/Quotes
    parent = models.ForeignKey(
        'self', 
        on_delete=models.CASCADE, 
        related_name='replies', 
        null=True, 
        blank=True
    )
    quote = models.ForeignKey(
        'self', 
        on_delete=models.SET_NULL, 
        related_name='quotes', 
        null=True, 
        blank=True
    )
    retweet_of = models.ForeignKey(
        'self', 
        on_delete=models.CASCADE, 
        related_name='retweets', 
        null=True, 
        blank=True
    )
    is_retweet = models.BooleanField(default=False)
    
    # Status attributes
    is_pinned = models.BooleanField(default=False)
    is_scheduled = models.BooleanField(default=False)
    scheduled_time = models.DateTimeField(null=True, blank=True)
    view_count = models.PositiveIntegerField(default=0)
    
    created_at = models.DateTimeField(auto_now_add=True)
    updated_at = models.DateTimeField(auto_now=True)

    class Meta:
        db_table = 'tweets'
        ordering = ['-created_at']
        indexes = [
            models.Index(fields=['author']),
            models.Index(fields=['parent']),
            models.Index(fields=['retweet_of']),
            models.Index(fields=['created_at']),
        ]

    def __str__(self):
        if self.is_retweet and self.retweet_of:
            return f"Retweet by @{self.author.username} of Tweet #{self.retweet_of.id}"
        return f"Tweet #{self.id} by @{self.author.username}: {self.content[:30] if self.content else '[No Content]'}"


class Like(models.Model):
    """
    Likes count for tweets.
    """
    user = models.ForeignKey(User, on_delete=models.CASCADE, related_name='likes')
    tweet = models.ForeignKey(Tweet, on_delete=models.CASCADE, related_name='likes_set')
    created_at = models.DateTimeField(auto_now_add=True)

    class Meta:
        db_table = 'likes'
        unique_together = ('user', 'tweet')
        indexes = [
            models.Index(fields=['user']),
            models.Index(fields=['tweet']),
        ]

    def __str__(self):
        return f"@{self.user.username} liked Tweet #{self.tweet.id}"


class Bookmark(models.Model):
    """
    Bookmarks (saved tweets) for users.
    """
    user = models.ForeignKey(User, on_delete=models.CASCADE, related_name='bookmarks')
    tweet = models.ForeignKey(Tweet, on_delete=models.CASCADE, related_name='bookmarks_set')
    created_at = models.DateTimeField(auto_now_add=True)

    class Meta:
        db_table = 'bookmarks'
        unique_together = ('user', 'tweet')
        indexes = [
            models.Index(fields=['user']),
            models.Index(fields=['tweet']),
        ]

    def __str__(self):
        return f"@{self.user.username} bookmarked Tweet #{self.tweet.id}"


class Hashtag(models.Model):
    """
    Stores simple hashtag references for trending/search categorization.
    """
    name = models.CharField(max_length=100, unique=True, db_index=True)
    created_at = models.DateTimeField(auto_now_add=True)

    class Meta:
        db_table = 'hashtags'

    def __str__(self):
        return f"#{self.name}"


class TweetHashtag(models.Model):
    """
    Many-to-many relationship mapping tweets to hashtags.
    """
    tweet = models.ForeignKey(Tweet, on_delete=models.CASCADE, related_name='hashtags_assoc')
    hashtag = models.ForeignKey(Hashtag, on_delete=models.CASCADE, related_name='tweets_assoc')

    class Meta:
        db_table = 'tweet_hashtags'
        unique_together = ('tweet', 'hashtag')

    def __str__(self):
        return f"Tweet #{self.tweet.id} -> #{self.hashtag.name}"


class Media(models.Model):
    """
    Media uploads associated with a tweet (images, video, gif).
    """
    class MediaType(models.TextChoices):
        IMAGE = 'IMAGE', 'Image'
        VIDEO = 'VIDEO', 'Video'
        GIF = 'GIF', 'Gif'

    tweet = models.ForeignKey(Tweet, on_delete=models.CASCADE, related_name='media', null=True, blank=True)
    file = models.FileField(upload_to='tweet_media/')
    media_type = models.CharField(max_length=10, choices=MediaType.choices, default=MediaType.IMAGE)
    thumbnail = models.ImageField(upload_to='tweet_thumbnails/', null=True, blank=True)
    order = models.PositiveIntegerField(default=0)
    created_at = models.DateTimeField(auto_now_add=True)

    class Meta:
        db_table = 'media'
        ordering = ['order']

    def __str__(self):
        return f"Media #{self.id} ({self.media_type}) for Tweet #{self.tweet.id if self.tweet else 'Draft'}"


class Poll(models.Model):
    """
    Optional poll attached to a tweet.
    """
    tweet = models.OneToOneField(Tweet, on_delete=models.CASCADE, related_name='poll')
    question = models.CharField(max_length=140)
    expires_at = models.DateTimeField()

    class Meta:
        db_table = 'polls'

    def __str__(self):
        return f"Poll on Tweet #{self.tweet.id}: {self.question[:30]}"


class PollChoice(models.Model):
    """
    Choices for a tweet poll.
    """
    poll = models.ForeignKey(Poll, on_delete=models.CASCADE, related_name='choices')
    text = models.CharField(max_length=80)

    class Meta:
        db_table = 'poll_choices'

    def __str__(self):
        return f"Choice: '{self.text}' for Poll #{self.poll.id}"


class PollVote(models.Model):
    """
    Voter records to ensure a user votes at most once per poll.
    """
    poll = models.ForeignKey(Poll, on_delete=models.CASCADE, related_name='votes')
    user = models.ForeignKey(User, on_delete=models.CASCADE)
    choice = models.ForeignKey(PollChoice, on_delete=models.CASCADE, related_name='votes')
    created_at = models.DateTimeField(auto_now_add=True)

    class Meta:
        db_table = 'poll_votes'
        unique_together = ('poll', 'user')  # Enforce 1 vote per poll per user
        indexes = [
            models.Index(fields=['poll', 'user']),
        ]

    def __str__(self):
        return f"@{self.user.username} voted choice #{self.choice.id} in Poll #{self.poll.id}"
