from rest_framework import serializers
from apps.notifications.models import Notification
from apps.users.serializers import UserSerializer
from apps.tweets.serializers import TweetSerializer

class NotificationSerializer(serializers.ModelSerializer):
    sender_detail = UserSerializer(source='sender', read_only=True)
    tweet_detail = TweetSerializer(source='tweet', read_only=True)

    class Meta:
        model = Notification
        fields = [
            'id', 'recipient', 'sender_detail', 'notification_type', 
            'tweet_detail', 'message', 'is_read', 'created_at'
        ]
