from django.urls import path, include
from rest_framework.routers import DefaultRouter
from apps.tweets.views import TweetViewSet, MediaViewSet, SearchAPIView, HashtagViewSet

router = DefaultRouter()
router.register('media', MediaViewSet, basename='tweet-media')
router.register('', TweetViewSet, basename='tweet')

urlpatterns = [
    path('search/', SearchAPIView.as_view({'get': 'list'}), name='tweet_search'),
    path('trending/', HashtagViewSet.as_view({'get': 'list'}), name='tweet_trending'),
    path('', include(router.urls)),
]
