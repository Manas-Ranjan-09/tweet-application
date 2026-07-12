from rest_framework import viewsets, permissions, status
from rest_framework.response import Response
from rest_framework.decorators import action
from apps.reports.models import Report
from apps.reports.serializers import ReportSerializer
from django.contrib.auth import get_user_model
from apps.tweets.models import Tweet, Like
from apps.users.models import Profile

User = get_user_model()

class IsAdminOrCreateOnly(permissions.BasePermission):
    """
    Custom permission to allow any authenticated user to create a report,
    but only admins/staff can list, update, and manage reports.
    """
    def has_permission(self, request, view):
        if view.action == 'create':
            return request.user and request.user.is_authenticated
        return request.user and request.user.is_staff


class ReportViewSet(viewsets.ModelViewSet):
    """
    ViewSet for content reports moderation and Admin analytics.
    """
    queryset = Report.objects.all()
    serializer_class = ReportSerializer
    permission_classes = [IsAdminOrCreateOnly]

    @action(detail=True, methods=['post'], permission_classes=[permissions.IsAdminUser])
    def resolve(self, request, pk=None):
        report = self.get_object()
        report.status = Report.ReportStatus.RESOLVED
        report.save()
        return Response({"status": report.status, "detail": "Report resolved successfully."})

    @action(detail=True, methods=['post'], permission_classes=[permissions.IsAdminUser])
    def ignore(self, request, pk=None):
        report = self.get_object()
        report.status = Report.ReportStatus.IGNORED
        report.save()
        return Response({"status": report.status, "detail": "Report ignored."})

    @action(detail=True, methods=['post'], url_path='suspend-user', permission_classes=[permissions.IsAdminUser])
    def suspend_user(self, request, pk=None):
        """
        Suspends the user who authored the reported tweet/profile.
        """
        report = self.get_object()
        user_to_suspend = None
        if report.tweet:
            user_to_suspend = report.tweet.author
        elif report.reported_profile:
            user_to_suspend = report.reported_profile.user
            
        if not user_to_suspend:
            return Response({"detail": "No associated user found to suspend."}, status=status.HTTP_400_BAD_REQUEST)
            
        user_to_suspend.is_active = False
        user_to_suspend.save()
        return Response({"detail": f"User @{user_to_suspend.username} has been suspended."})

    @action(detail=True, methods=['post'], url_path='unsuspend-user', permission_classes=[permissions.IsAdminUser])
    def unsuspend_user(self, request, pk=None):
        report = self.get_object()
        user_to_activate = None
        if report.tweet:
            user_to_activate = report.tweet.author
        elif report.reported_profile:
            user_to_activate = report.reported_profile.user
            
        if not user_to_activate:
            return Response({"detail": "No associated user found to activate."}, status=status.HTTP_400_BAD_REQUEST)
            
        user_to_activate.is_active = True
        user_to_activate.save()
        return Response({"detail": f"User @{user_to_activate.username} has been activated."})

    @action(detail=False, methods=['get'], permission_classes=[permissions.IsAdminUser])
    def analytics(self, request):
        """
        Aggregates dashboard-wide statistics for the admin panel.
        """
        users_count = User.objects.count()
        tweets_count = Tweet.objects.filter(is_scheduled=False).count()
        likes_count = Like.objects.count()
        pending_reports = Report.objects.filter(status=Report.ReportStatus.PENDING).count()
        verified_users = Profile.objects.filter(is_verified=True).count()
        suspended_users = User.objects.filter(is_active=False).count()

        return Response({
            "metrics": {
                "users_count": users_count,
                "tweets_count": tweets_count,
                "likes_count": likes_count,
                "pending_reports_count": pending_reports,
                "verified_users_count": verified_users,
                "suspended_users_count": suspended_users,
            }
        })
