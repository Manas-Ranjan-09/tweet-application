import re
from django.utils import timezone
from rest_framework import serializers
from django.contrib.auth import get_user_model
from apps.tweets.models import Tweet, Like, Bookmark, Hashtag, TweetHashtag, Media, Poll, PollChoice, PollVote
from apps.users.serializers import ProfileSerializer

User = get_user_model()

class MediaSerializer(serializers.ModelSerializer):
    class Meta:
        model = Media
        fields = ['id', 'file', 'media_type', 'thumbnail', 'order']


class PollChoiceSerializer(serializers.ModelSerializer):
    votes_count = serializers.SerializerMethodField()

    class Meta:
        model = PollChoice
        fields = ['id', 'text', 'votes_count']

    def get_votes_count(self, obj):
        return obj.votes.count()


class PollSerializer(serializers.ModelSerializer):
    choices = PollChoiceSerializer(many=True, read_only=True)
    total_votes = serializers.SerializerMethodField()
    has_voted = serializers.SerializerMethodField()
    user_vote_choice_id = serializers.SerializerMethodField()

    class Meta:
        model = Poll
        fields = ['id', 'question', 'expires_at', 'choices', 'total_votes', 'has_voted', 'user_vote_choice_id']

    def get_total_votes(self, obj):
        return PollVote.objects.filter(poll=obj).count()

    def get_has_voted(self, obj):
        request = self.context.get('request')
        if not request or not request.user or request.user.is_anonymous:
            return False
        return PollVote.objects.filter(poll=obj, user=request.user).exists()

    def get_user_vote_choice_id(self, obj):
        request = self.context.get('request')
        if not request or not request.user or request.user.is_anonymous:
            return None
        vote = PollVote.objects.filter(poll=obj, user=request.user).first()
        return vote.choice.id if vote else None


class TweetSerializer(serializers.ModelSerializer):
    author_profile = ProfileSerializer(source='author.profile', read_only=True)
    media = MediaSerializer(many=True, read_only=True)
    poll = PollSerializer(read_only=True)
    likes_count = serializers.SerializerMethodField()
    replies_count = serializers.SerializerMethodField()
    retweets_count = serializers.SerializerMethodField()
    quotes_count = serializers.SerializerMethodField()
    bookmarks_count = serializers.SerializerMethodField()
    
    is_liked = serializers.SerializerMethodField()
    is_bookmarked = serializers.SerializerMethodField()
    is_retweeted = serializers.SerializerMethodField()
    
    # Nested Retweet/Quote references
    retweet_of_detail = serializers.SerializerMethodField()
    quote_detail = serializers.SerializerMethodField()

    class Meta:
        model = Tweet
        fields = [
            'id', 'author', 'author_profile', 'content', 'parent', 'quote', 'retweet_of', 
            'is_retweet', 'is_pinned', 'is_scheduled', 'scheduled_time', 'view_count', 
            'media', 'poll', 'likes_count', 'replies_count', 'retweets_count', 
            'quotes_count', 'bookmarks_count', 'is_liked', 'is_bookmarked', 'is_retweeted',
            'retweet_of_detail', 'quote_detail', 'created_at', 'updated_at'
        ]
        read_only_fields = ['author', 'is_retweet', 'view_count', 'created_at', 'updated_at']

    def get_likes_count(self, obj):
        return obj.likes_set.count()

    def get_replies_count(self, obj):
        return obj.replies.count()

    def get_retweets_count(self, obj):
        return obj.retweets.filter(is_retweet=True).count()

    def get_quotes_count(self, obj):
        return obj.quotes.count()

    def get_bookmarks_count(self, obj):
        return obj.bookmarks_set.count()

    def get_is_liked(self, obj):
        request = self.context.get('request')
        if not request or not request.user or request.user.is_anonymous:
            return False
        return Like.objects.filter(user=request.user, tweet=obj).exists()

    def get_is_bookmarked(self, obj):
        request = self.context.get('request')
        if not request or not request.user or request.user.is_anonymous:
            return False
        return Bookmark.objects.filter(user=request.user, tweet=obj).exists()

    def get_is_retweeted(self, obj):
        request = self.context.get('request')
        if not request or not request.user or request.user.is_anonymous:
            return False
        return Tweet.objects.filter(author=request.user, retweet_of=obj, is_retweet=True).exists()

    def get_retweet_of_detail(self, obj):
        if obj.retweet_of:
            return TweetSerializer(obj.retweet_of, context=self.context).data
        return None

    def get_quote_detail(self, obj):
        if obj.quote:
            return TweetSerializer(obj.quote, context=self.context).data
        return None


class TweetCreateSerializer(serializers.ModelSerializer):
    poll_question = serializers.CharField(write_only=True, required=False, allow_blank=True)
    poll_choices = serializers.ListField(child=serializers.CharField(max_length=80), write_only=True, required=False)
    poll_duration_mins = serializers.IntegerField(write_only=True, required=False, default=1440) # 24 hrs
    media_ids = serializers.ListField(child=serializers.IntegerField(), write_only=True, required=False)

    class Meta:
        model = Tweet
        fields = [
            'id', 'content', 'parent', 'quote', 'retweet_of', 
            'is_scheduled', 'scheduled_time',
            'poll_question', 'poll_choices', 'poll_duration_mins', 'media_ids'
        ]

    def validate(self, attrs):
        # Validate schedule time if scheduled
        if attrs.get('is_scheduled'):
            sched_time = attrs.get('scheduled_time')
            if not sched_time:
                raise serializers.ValidationError({"scheduled_time": "Scheduled time is required when is_scheduled is true."})
            if sched_time <= timezone.now():
                raise serializers.ValidationError({"scheduled_time": "Scheduled time must be in the future."})
        return attrs

    def create(self, validated_data):
        request = self.context.get('request')
        author = request.user
        
        # Extract custom nested fields
        poll_question = validated_data.pop('poll_question', None)
        poll_choices = validated_data.pop('poll_choices', None)
        poll_duration_mins = validated_data.pop('poll_duration_mins', 1440)
        media_ids = validated_data.pop('media_ids', [])
        
        # Handle retweet logic flags
        retweet_of = validated_data.get('retweet_of')
        is_retweet = retweet_of is not None and not validated_data.get('quote')
        
        tweet = Tweet.objects.create(
            author=author,
            is_retweet=is_retweet,
            **validated_data
        )

        # Attach pre-uploaded media objects
        if media_ids:
            Media.objects.filter(id__in=media_ids, tweet__isnull=True).update(tweet=tweet)
            # Apply ordering
            for i, media_id in enumerate(media_ids):
                Media.objects.filter(id=media_id).update(order=i)

        # Create poll if specified
        if poll_question and poll_choices:
            expires_at = timezone.now() + timezone.timedelta(minutes=poll_duration_mins)
            poll = Poll.objects.create(tweet=tweet, question=poll_question, expires_at=expires_at)
            for choice_text in poll_choices:
                if choice_text.strip():
                    PollChoice.objects.create(poll=poll, text=choice_text)

        # Extract and associate Hashtags
        if tweet.content:
            tags = re.findall(r'#(\w+)', tweet.content)
            for tag in tags:
                hashtag, _ = Hashtag.objects.get_or_create(name=tag.lower())
                TweetHashtag.objects.get_or_create(tweet=tweet, hashtag=hashtag)

            # Send Notification for Mentions
            mentions = re.findall(r'@(\w+)', tweet.content)
            from apps.notifications.models import Notification
            for username in mentions:
                try:
                    mentioned_user = User.objects.get(username__iexact=username)
                    if mentioned_user != author:
                        Notification.objects.create(
                            recipient=mentioned_user,
                            sender=author,
                            notification_type=Notification.NotificationType.MENTION,
                            tweet=tweet
                        )
                except User.DoesNotExist:
                    pass

        # Send Notification for Retweet or Quote
        from apps.notifications.models import Notification
        if tweet.retweet_of and tweet.retweet_of.author != author:
            Notification.objects.create(
                recipient=tweet.retweet_of.author,
                sender=author,
                notification_type=Notification.NotificationType.RETWEET,
                tweet=tweet
            )
        if tweet.quote and tweet.quote.author != author:
            Notification.objects.create(
                recipient=tweet.quote.author,
                sender=author,
                notification_type=Notification.NotificationType.QUOTE,
                tweet=tweet
            )
        if tweet.parent and tweet.parent.author != author:
            Notification.objects.create(
                recipient=tweet.parent.author,
                sender=author,
                notification_type=Notification.NotificationType.REPLY,
                tweet=tweet
            )

        return tweet
