from django.utils import timezone
from django.db.models import Q, Count
from django.shortcuts import get_object_or_404
from rest_framework import viewsets, permissions, status, filters
from rest_framework.response import Response
from rest_framework.decorators import action
from django_filters.rest_framework import DjangoFilterBackend

from apps.tweets.models import Tweet, Like, Bookmark, Poll, PollChoice, PollVote, Media, Hashtag, TweetHashtag
from apps.users.models import Block, Follow
from apps.tweets.serializers import TweetSerializer, TweetCreateSerializer, MediaSerializer

class TweetViewSet(viewsets.ModelViewSet):
    """
    ViewSet for viewing and editing tweets.
    """
    queryset = Tweet.objects.all()
    filter_backends = [DjangoFilterBackend, filters.SearchFilter, filters.OrderingFilter]
    search_fields = ['content', 'author__username', 'hashtags_assoc__hashtag__name']
    ordering_fields = ['created_at', 'view_count']
    ordering = ['-created_at']

    def get_serializer_class(self):
        if self.action in ['create', 'update', 'partial_update']:
            return TweetCreateSerializer
        return TweetSerializer

    def get_queryset(self):
        user = self.request.user
        author_username = self.request.query_params.get('author_username')
        
        if author_username:
            qs = Tweet.objects.filter(author__username=author_username, is_scheduled=False)
        else:
            qs = Tweet.objects.filter(is_scheduled=False, parent__isnull=True)

        if user and not user.is_anonymous:
            # Exclude blocked / blocking users
            blocked_users = Block.objects.filter(blocker=user).values_list('blocked_id', flat=True)
            blocking_users = Block.objects.filter(blocked=user).values_list('blocker_id', flat=True)
            exclude_ids = list(blocked_users) + list(blocking_users)
            qs = qs.exclude(author_id__in=exclude_ids)
            
        return qs


    def get_serializer_context(self):
        context = super().get_serializer_context()
        context['request'] = self.request
        return context

    def retrieve(self, request, *args, **kwargs):
        instance = self.get_object()
        # Increment view count
        instance.view_count += 1
        instance.save(update_fields=['view_count'])
        serializer = self.get_serializer(instance)
        return Response(serializer.data)

    @action(detail=False, methods=['get'])
    def feed(self, request):
        """
        Personalised Home Feed: tweets from users they follow, plus their own.
        """
        user = request.user
        followed_user_ids = Follow.objects.filter(follower=user).values_list('followed_id', flat=True)
        author_ids = list(followed_user_ids) + [user.id]
        
        # Exclude blocks
        blocked_users = Block.objects.filter(blocker=user).values_list('blocked_id', flat=True)
        blocking_users = Block.objects.filter(blocked=user).values_list('blocker_id', flat=True)
        exclude_ids = list(blocked_users) + list(blocking_users)

        tweets = Tweet.objects.filter(
            author_id__in=author_ids, 
            is_scheduled=False,
            parent__isnull=True
        ).exclude(author_id__in=exclude_ids)

        page = self.paginate_queryset(tweets)
        if page is not None:
            serializer = TweetSerializer(page, many=True, context={'request': request})
            return self.get_paginated_response(serializer.data)

        serializer = TweetSerializer(tweets, many=True, context={'request': request})
        return Response(serializer.data)

    @action(detail=False, methods=['get'])
    def explore(self, request):
        """
        Explore Feed: popular tweets sorted by engagement (likes + retweets + views).
        """
        user = request.user
        tweets = Tweet.objects.filter(is_scheduled=False, parent__isnull=True).annotate(
            engagement=Count('likes_set', distinct=True) + Count('retweets', distinct=True) + Count('replies', distinct=True)
        ).order_by('-engagement', '-view_count', '-created_at')

        # Block filters
        if user and not user.is_anonymous:
            blocked_users = Block.objects.filter(blocker=user).values_list('blocked_id', flat=True)
            blocking_users = Block.objects.filter(blocked=user).values_list('blocker_id', flat=True)
            exclude_ids = list(blocked_users) + list(blocking_users)
            tweets = tweets.exclude(author_id__in=exclude_ids)

        page = self.paginate_queryset(tweets)
        if page is not None:
            serializer = TweetSerializer(page, many=True, context={'request': request})
            return self.get_paginated_response(serializer.data)

        serializer = TweetSerializer(tweets, many=True, context={'request': request})
        return Response(serializer.data)

    @action(detail=False, methods=['get'])
    def bookmarks(self, request):
        """
        Retrieves all bookmarked tweets for the logged in user.
        """
        user = request.user
        tweets = Tweet.objects.filter(bookmarks_set__user=user, is_scheduled=False)

        page = self.paginate_queryset(tweets)
        if page is not None:
            serializer = TweetSerializer(page, many=True, context={'request': request})
            return self.get_paginated_response(serializer.data)

        serializer = TweetSerializer(tweets, many=True, context={'request': request})
        return Response(serializer.data)


    @action(detail=True, methods=['post'])
    def like(self, request, pk=None):
        tweet = self.get_object()
        user = request.user
        
        like_instance, created = Like.objects.get_or_create(user=user, tweet=tweet)
        if not created:
            like_instance.delete()
            return Response({"is_liked": False, "likes_count": tweet.likes_set.count()}, status=status.HTTP_200_OK)
            
        # Send like notification
        if tweet.author != user:
            from apps.notifications.models import Notification
            Notification.objects.create(
                recipient=tweet.author,
                sender=user,
                notification_type=Notification.NotificationType.LIKE,
                tweet=tweet
            )
        return Response({"is_liked": True, "likes_count": tweet.likes_set.count()}, status=status.HTTP_201_CREATED)

    @action(detail=True, methods=['post'])
    def bookmark(self, request, pk=None):
        tweet = self.get_object()
        user = request.user
        
        bookmark_instance, created = Bookmark.objects.get_or_create(user=user, tweet=tweet)
        if not created:
            bookmark_instance.delete()
            return Response({"is_bookmarked": False, "bookmarks_count": tweet.bookmarks_set.count()}, status=status.HTTP_200_OK)
            
        return Response({"is_bookmarked": True, "bookmarks_count": tweet.bookmarks_set.count()}, status=status.HTTP_201_CREATED)

    @action(detail=True, methods=['post'])
    def retweet(self, request, pk=None):
        """
        Retweet toggle action.
        """
        tweet = self.get_object()
        user = request.user
        
        # Check if already retweeted
        existing_retweet = Tweet.objects.filter(author=user, retweet_of=tweet, is_retweet=True).first()
        if existing_retweet:
            existing_retweet.delete()
            return Response({"is_retweeted": False, "retweets_count": tweet.retweets.filter(is_retweet=True).count()}, status=status.HTTP_200_OK)
            
        new_retweet = Tweet.objects.create(
            author=user,
            retweet_of=tweet,
            is_retweet=True
        )
        
        # Send notification
        if tweet.author != user:
            from apps.notifications.models import Notification
            Notification.objects.create(
                recipient=tweet.author,
                sender=user,
                notification_type=Notification.NotificationType.RETWEET,
                tweet=new_retweet
            )
            
        return Response({"is_retweeted": True, "retweets_count": tweet.retweets.filter(is_retweet=True).count()}, status=status.HTTP_201_CREATED)

    @action(detail=True, methods=['post'])
    def vote(self, request, pk=None):
        tweet = self.get_object()
        choice_id = request.data.get('choice_id')
        if not choice_id:
            return Response({"choice_id": "Choice ID is required."}, status=status.HTTP_400_BAD_REQUEST)
            
        poll = getattr(tweet, 'poll', None)
        if not poll:
            return Response({"detail": "This tweet does not have a poll."}, status=status.HTTP_400_BAD_REQUEST)
            
        if poll.expires_at <= timezone.now():
            return Response({"detail": "This poll has expired."}, status=status.HTTP_400_BAD_REQUEST)
            
        choice = get_object_or_404(PollChoice, poll=poll, id=choice_id)
        
        # Check if already voted
        vote, created = PollVote.objects.get_or_create(
            poll=poll,
            user=request.user,
            defaults={'choice': choice}
        )
        
        if not created:
            return Response({"detail": "You have already voted on this poll."}, status=status.HTTP_400_BAD_REQUEST)
            
        serializer = TweetSerializer(tweet, context={'request': request})
        return Response(serializer.data, status=status.HTTP_201_CREATED)

    @action(detail=True, methods=['post'])
    def pin(self, request, pk=None):
        tweet = self.get_object()
        if tweet.author != request.user:
            return Response({"detail": "You cannot pin another user's tweet."}, status=status.HTTP_403_FORBIDDEN)
            
        # Unpin any currently pinned tweet
        Tweet.objects.filter(author=request.user, is_pinned=True).update(is_pinned=False)
        
        tweet.is_pinned = not tweet.is_pinned
        tweet.save()
        return Response({"is_pinned": tweet.is_pinned}, status=status.HTTP_200_OK)

    @action(detail=False, methods=['get'])
    def scheduled(self, request):
        """
        Retrieve scheduled tweets for the current user.
        """
        scheduled_tweets = Tweet.objects.filter(
            author=request.user, 
            is_scheduled=True
        ).order_by('scheduled_time')
        
        page = self.paginate_queryset(scheduled_tweets)
        if page is not None:
            serializer = TweetSerializer(page, many=True, context={'request': request})
            return self.get_paginated_response(serializer.data)
            
        serializer = TweetSerializer(scheduled_tweets, many=True, context={'request': request})
        return Response(serializer.data)

    @action(detail=True, methods=['get'])
    def thread(self, request, pk=None):
        """
        Get the conversation thread: parent hierarchy and children/replies.
        """
        tweet = self.get_object()
        
        # Get parents
        parents = []
        curr = tweet.parent
        while curr:
            parents.insert(0, curr)
            curr = curr.parent
            
        # Get immediate replies
        replies = tweet.replies.filter(is_scheduled=False)
        
        serializer_context = {'request': request}
        return Response({
            "parents": TweetSerializer(parents, many=True, context=serializer_context).data,
            "tweet": TweetSerializer(tweet, context=serializer_context).data,
            "replies": TweetSerializer(replies, many=True, context=serializer_context).data
        })


class MediaViewSet(viewsets.ModelViewSet):
    """
    Handles media uploads before tweet creation.
    """
    queryset = Media.objects.all()
    serializer_class = MediaSerializer
    permission_classes = [permissions.IsAuthenticated]

    def perform_create(self, serializer):
        serializer.save()


class SearchAPIView(viewsets.ViewSet):
    """
    Advanced search endpoint mapping users, hashtags, and tweets.
    """
    permission_classes = [permissions.IsAuthenticated]

    def list(self, request):
        query = request.query_params.get('q', '').strip()
        filter_type = request.query_params.get('filter', 'top')  # top, latest, media, people
        
        if not query:
            return Response({"detail": "Query parameter 'q' is required."}, status=status.HTTP_400_BAD_REQUEST)

        # Base Filters
        tweets_qs = Tweet.objects.filter(is_scheduled=False)
        
        # Block Filtering
        user = request.user
        blocked_users = Block.objects.filter(blocker=user).values_list('blocked_id', flat=True)
        blocking_users = Block.objects.filter(blocked=user).values_list('blocker_id', flat=True)
        exclude_ids = list(blocked_users) + list(blocking_users)
        tweets_qs = tweets_qs.exclude(author_id__in=exclude_ids)

        # Advanced Query Types
        if query.startswith('#'):
            hashtag_name = query[1:]
            tweets_qs = tweets_qs.filter(hashtags_assoc__hashtag__name__iexact=hashtag_name)
        else:
            tweets_qs = tweets_qs.filter(Q(content__icontains=query) | Q(author__username__icontains=query))

        # Filter categories
        if filter_type == 'latest':
            tweets_qs = tweets_qs.order_by('-created_at')
        elif filter_type == 'media':
            tweets_qs = tweets_qs.filter(media__isnull=False).distinct().order_by('-created_at')
        elif filter_type == 'people':
            # Search users profile matching username or bio
            profiles = Profile.objects.filter(
                Q(user__username__icontains=query) | Q(bio__icontains=query)
            ).exclude(user_id__in=exclude_ids)
            serializer = ProfileSerializer(profiles, many=True, context={'request': request})
            return Response({"people": serializer.data})
        else:
            # Default to 'top' - order by likes and replies engagement
            tweets_qs = tweets_qs.annotate(
                engagement=Count('likes_set', distinct=True) + Count('replies', distinct=True)
            ).order_by('-engagement', '-view_count', '-created_at')

        serializer = TweetSerializer(tweets_qs[:50], many=True, context={'request': request})
        return Response({"tweets": serializer.data})


class HashtagViewSet(viewsets.ViewSet):
    """
    Provides list of trending hashtags.
    """
    permission_classes = [permissions.IsAuthenticated]

    def list(self, request):
        # Annotate hashtag objects with count of tweets
        trending = Hashtag.objects.annotate(
            tweet_count=Count('tweets_assoc')
        ).order_by('-tweet_count')[:10]
        
        data = [{"id": tag.id, "name": tag.name, "tweet_count": tag.tweet_count} for tag in trending]
        return Response(data)
