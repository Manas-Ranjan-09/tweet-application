import uuid
from django.contrib.auth import get_user_model
from django.shortcuts import get_object_or_404
from rest_framework import status, viewsets, generics, permissions
from rest_framework.response import Response
from rest_framework.decorators import action
from rest_framework.views import APIView
from rest_framework_simplejwt.views import TokenObtainPairView
from rest_framework_simplejwt.tokens import RefreshToken

from apps.users.models import Profile, Follow, Block, Mute
from apps.users.serializers import (
    UserSerializer, RegisterSerializer, ProfileSerializer, 
    ChangePasswordSerializer, ForgotPasswordSerializer, ResetPasswordSerializer
)

User = get_user_model()

class CustomTokenObtainPairView(TokenObtainPairView):
    """
    Standard login view returning JWT tokens and user metadata.
    """
    def post(self, request, *args, **kwargs):
        serializer = self.get_serializer(data=request.data)
        try:
            serializer.is_valid(raise_exception=True)
        except Exception as e:
            return Response({"detail": "Invalid credentials."}, status=status.HTTP_400_BAD_REQUEST)
        
        user = User.objects.get(username=request.data.get('username'))
        if not user.is_active:
            return Response({"detail": "Account suspended."}, status=status.HTTP_403_FORBIDDEN)
            
        data = serializer.validated_data
        data['user'] = UserSerializer(user).data
        return Response(data, status=status.HTTP_200_OK)


class RegisterView(generics.CreateAPIView):
    """
    Handles user registration.
    """
    serializer_class = RegisterSerializer
    permission_classes = [permissions.AllowAny]

    def create(self, request, *args, **kwargs):
        serializer = self.get_serializer(data=request.data)
        serializer.is_valid(raise_exception=True)
        user = serializer.save()
        
        # Mocking Email Verification: generate verification token
        token = str(uuid.uuid4())
        user.verification_token = token
        user.save()
        
        # In a real app, send an email. In dev, log to console:
        print(f"DEBUG: Verification link: http://localhost:5173/verify-email?token={token}")
        
        refresh = RefreshToken.for_user(user)
        return Response({
            "user": UserSerializer(user).data,
            "refresh": str(refresh),
            "access": str(refresh.access_token),
            "detail": "Registration successful. Please verify your email."
        }, status=status.HTTP_201_CREATED)


class VerifyEmailView(APIView):
    """
    Handles email verification via token matching.
    """
    permission_classes = [permissions.AllowAny]

    def get(self, request):
        token = request.query_params.get('token')
        if not token:
            return Response({"detail": "Token is required."}, status=status.HTTP_400_BAD_REQUEST)
        
        user = get_object_or_404(User, verification_token=token)
        user.is_verified_email = True
        user.verification_token = None
        user.save()
        return Response({"detail": "Email verified successfully."}, status=status.HTTP_200_OK)


class MeView(APIView):
    """
    Retrieves the currently authenticated user's info.
    """
    def get(self, request):
        serializer = UserSerializer(request.user)
        return Response(serializer.data)


class ChangePasswordView(APIView):
    """
    Allows user to update their account password.
    """
    def post(self, request):
        serializer = ChangePasswordSerializer(data=request.data)
        serializer.is_valid(raise_exception=True)
        
        user = request.user
        if not user.check_password(serializer.validated_data['old_password']):
            return Response({"old_password": "Wrong password."}, status=status.HTTP_400_BAD_REQUEST)
            
        user.set_password(serializer.validated_data['new_password'])
        user.save()
        return Response({"detail": "Password updated successfully."}, status=status.HTTP_200_OK)


class ForgotPasswordView(APIView):
    """
    Generates a password reset token and outputs it to developer console.
    """
    permission_classes = [permissions.AllowAny]

    def post(self, request):
        serializer = ForgotPasswordSerializer(data=request.data)
        serializer.is_valid(raise_exception=True)
        
        user = get_object_or_404(User, email=serializer.validated_data['email'])
        token = str(uuid.uuid4())
        user.verification_token = token
        user.save()
        
        print(f"DEBUG: Password Reset link: http://localhost:5173/reset-password?token={token}")
        return Response({"detail": "Password reset email sent (check console)."}, status=status.HTTP_200_OK)


class ResetPasswordView(APIView):
    """
    Accepts password reset token and changes the password.
    """
    permission_classes = [permissions.AllowAny]

    def post(self, request):
        serializer = ResetPasswordSerializer(data=request.data)
        serializer.is_valid(raise_exception=True)
        
        user = get_object_or_404(User, verification_token=serializer.validated_data['token'])
        user.set_password(serializer.validated_data['new_password'])
        user.verification_token = None
        user.save()
        return Response({"detail": "Password has been reset successfully."}, status=status.HTTP_200_OK)


class ProfileViewSet(viewsets.ModelViewSet):
    """
    Manages Profiles, Follows, Blocks, and Mutes.
    """
    queryset = Profile.objects.all()
    serializer_class = ProfileSerializer
    lookup_field = 'user__username'
    lookup_url_kwarg = 'username'

    def get_queryset(self):
        # Exclude blocked users from queries if requesting other profiles
        qs = super().get_queryset()
        user = self.request.user
        if user and not user.is_anonymous:
            blocked_user_ids = Block.objects.filter(blocker=user).values_list('blocked_id', flat=True)
            qs = qs.exclude(user_id__in=blocked_user_ids)
        return qs

    def get_serializer_context(self):
        context = super().get_serializer_context()
        context['request'] = self.request
        return context

    @action(detail=True, methods=['post'])
    def follow(self, request, username=None):
        profile = self.get_object()
        target_user = profile.user
        if target_user == request.user:
            return Response({"detail": "You cannot follow yourself."}, status=status.HTTP_400_BAD_REQUEST)
            
        follow_rel, created = Follow.objects.get_or_create(follower=request.user, followed=target_user)
        if not created:
            follow_rel.delete()
            return Response({"is_following": False, "detail": f"Unfollowed @{target_user.username}."}, status=status.HTTP_200_OK)
            
        # Create standard notification for follow
        from apps.notifications.models import Notification
        Notification.objects.create(
            recipient=target_user,
            sender=request.user,
            notification_type=Notification.NotificationType.FOLLOW
        )
        return Response({"is_following": True, "detail": f"Following @{target_user.username}."}, status=status.HTTP_201_CREATED)

    @action(detail=True, methods=['post'])
    def block(self, request, username=None):
        profile = self.get_object()
        target_user = profile.user
        if target_user == request.user:
            return Response({"detail": "You cannot block yourself."}, status=status.HTTP_400_BAD_REQUEST)
            
        block_rel, created = Block.objects.get_or_create(blocker=request.user, blocked=target_user)
        if not created:
            block_rel.delete()
            return Response({"is_blocked": False, "detail": f"Unblocked @{target_user.username}."}, status=status.HTTP_200_OK)
            
        # Remove follow relationships if blocked
        Follow.objects.filter(follower=request.user, followed=target_user).delete()
        Follow.objects.filter(follower=target_user, followed=request.user).delete()
        return Response({"is_blocked": True, "detail": f"Blocked @{target_user.username}."}, status=status.HTTP_201_CREATED)

    @action(detail=True, methods=['post'])
    def mute(self, request, username=None):
        profile = self.get_object()
        target_user = profile.user
        if target_user == request.user:
            return Response({"detail": "You cannot mute yourself."}, status=status.HTTP_400_BAD_REQUEST)
            
        mute_rel, created = Mute.objects.get_or_create(muter=request.user, muted=target_user)
        if not created:
            mute_rel.delete()
            return Response({"is_muted": False, "detail": f"Unmuted @{target_user.username}."}, status=status.HTTP_200_OK)
            
        return Response({"is_muted": True, "detail": f"Muted @{target_user.username}."}, status=status.HTTP_201_CREATED)

    @action(detail=False, methods=['get'])
    def suggested(self, request):
        """
        Suggests users that the current user does not follow.
        """
        user = request.user
        # Exclude self, already followed, and blocked
        followed_ids = Follow.objects.filter(follower=user).values_list('followed_id', flat=True)
        blocked_ids = Block.objects.filter(blocker=user).values_list('blocked_id', flat=True)
        
        exclude_ids = list(followed_ids) + list(blocked_ids) + [user.id]
        
        suggested_profiles = Profile.objects.exclude(user_id__in=exclude_ids)[:5]
        serializer = self.get_serializer(suggested_profiles, many=True)
        return Response(serializer.data)

    @action(detail=True, methods=['get'])
    def followers(self, request, username=None):
        profile = self.get_object()
        follows = Follow.objects.filter(followed=profile.user)
        follower_profiles = Profile.objects.filter(user_id__in=follows.values_list('follower_id', flat=True))
        
        page = self.paginate_queryset(follower_profiles)
        if page is not None:
            serializer = self.get_serializer(page, many=True)
            return self.get_paginated_response(serializer.data)
            
        serializer = self.get_serializer(follower_profiles, many=True)
        return Response(serializer.data)

    @action(detail=True, methods=['get'])
    def following(self, request, username=None):
        profile = self.get_object()
        follows = Follow.objects.filter(follower=profile.user)
        following_profiles = Profile.objects.filter(user_id__in=follows.values_list('followed_id', flat=True))
        
        page = self.paginate_queryset(following_profiles)
        if page is not None:
            serializer = self.get_serializer(page, many=True)
            return self.get_paginated_response(serializer.data)
            
        serializer = self.get_serializer(following_profiles, many=True)
        return Response(serializer.data)

    @action(detail=True, methods=['post'], permission_classes=[permissions.IsAdminUser])
    def verify(self, request, username=None):
        """
        Allows staff users/admin to verify profile.
        """
        profile = self.get_object()
        profile.is_verified = True
        profile.save()
        return Response({"detail": f"Profile of @{profile.user.username} is now verified."}, status=status.HTTP_200_OK)
