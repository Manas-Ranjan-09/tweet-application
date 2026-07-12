from rest_framework import serializers
from apps.reports.models import Report
from apps.users.serializers import UserSerializer, ProfileSerializer
from apps.tweets.serializers import TweetSerializer

class ReportSerializer(serializers.ModelSerializer):
    reporter_detail = UserSerializer(source='reporter', read_only=True)
    tweet_detail = TweetSerializer(source='tweet', read_only=True)
    profile_detail = ProfileSerializer(source='reported_profile', read_only=True)

    class Meta:
        model = Report
        fields = [
            'id', 'reporter', 'reporter_detail', 'tweet', 'tweet_detail',
            'reported_profile', 'profile_detail', 'reason', 'status', 
            'created_at', 'updated_at'
        ]
        read_only_fields = ['reporter', 'status', 'created_at', 'updated_at']

    def create(self, validated_data):
        request = self.context.get('request')
        validated_data['reporter'] = request.user
        return super().create(validated_data)
