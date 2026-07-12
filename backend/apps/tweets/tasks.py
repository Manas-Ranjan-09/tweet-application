from celery import shared_task
from django.utils import timezone
from apps.tweets.models import Tweet

@shared_task
def publish_scheduled_tweets():
    """
    Periodic task that checks for scheduled tweets that have reached 
    their release time, and publishes them to the main feed.
    """
    now = timezone.now()
    scheduled_tweets = Tweet.objects.filter(is_scheduled=True, scheduled_time__lte=now)
    
    published_count = 0
    for tweet in scheduled_tweets:
        tweet.is_scheduled = False
        # Set publish time to now so it appears at the top of feeds
        tweet.created_at = now
        tweet.save()
        published_count += 1
        
    return f"Successfully published {published_count} scheduled tweets."
