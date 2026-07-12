from django.db.models import Count
from django.shortcuts import get_object_or_404
from rest_framework import viewsets, permissions, status
from rest_framework.response import Response
from rest_framework.decorators import action

from apps.messages.models import Conversation, Message, MessageReaction
from apps.messages.serializers import ConversationSerializer, MessageSerializer
from django.contrib.auth import get_user_model

User = get_user_model()

class ConversationViewSet(viewsets.ModelViewSet):
    """
    ViewSet for managing user conversations and direct messages.
    """
    serializer_class = ConversationSerializer
    permission_classes = [permissions.IsAuthenticated]

    def get_queryset(self):
        # Fetch conversations that the logged in user participates in
        return Conversation.objects.filter(participants=self.request.user)

    def create(self, request, *args, **kwargs):
        """
        Starts a conversation. If one-to-one conversation already exists, return it.
        """
        recipient_id = request.data.get('recipient_id')
        if not recipient_id:
            return Response({"recipient_id": "This field is required."}, status=status.HTTP_400_BAD_REQUEST)
            
        recipient = get_object_or_404(User, id=recipient_id)
        if recipient == request.user:
            return Response({"detail": "You cannot start a conversation with yourself."}, status=status.HTTP_400_BAD_REQUEST)

        # Check if conversation already exists between the two users
        existing_conv = Conversation.objects.filter(participants=request.user).filter(participants=recipient).first()
        if existing_conv:
            serializer = self.get_serializer(existing_conv)
            return Response(serializer.data, status=status.HTTP_200_OK)

        # Create new conversation
        conv = Conversation.objects.create()
        conv.participants.add(request.user, recipient)
        conv.save()
        
        serializer = self.get_serializer(conv)
        return Response(serializer.data, status=status.HTTP_201_CREATED)

    @action(detail=True, methods=['get'])
    def messages(self, request, pk=None):
        """
        Gets message history for a conversation.
        """
        conv = self.get_object()
        messages = conv.messages.all().order_by('created_at')
        
        # Mark messages from others as read
        conv.messages.exclude(sender=request.user).update(is_read=True)

        page = self.paginate_queryset(messages)
        if page is not None:
            serializer = MessageSerializer(page, many=True)
            return self.get_paginated_response(serializer.data)
            
        serializer = MessageSerializer(messages, many=True)
        return Response(serializer.data)

    @action(detail=True, methods=['post'], url_path='messages/(?P<message_pk>[^/.]+)/react')
    def react_to_message(self, request, pk=None, message_pk=None):
        """
        Toggles emoji reaction on a message in the conversation.
        """
        conv = self.get_object()
        message = get_object_or_404(Message, conversation=conv, id=message_pk)
        emoji = request.data.get('emoji')
        
        if not emoji:
            return Response({"emoji": "Emoji is required."}, status=status.HTTP_400_BAD_REQUEST)
            
        reaction, created = MessageReaction.objects.get_or_create(
            message=message,
            user=request.user,
            emoji=emoji
        )
        
        if not created:
            reaction.delete()
            return Response({"reacted": False, "detail": "Reaction removed."}, status=status.HTTP_200_OK)
            
        return Response({"reacted": True, "detail": f"Reacted with {emoji}."}, status=status.HTTP_201_CREATED)

    @action(detail=True, methods=['delete'], url_path='messages/(?P<message_pk>[^/.]+)')
    def delete_message(self, request, pk=None, message_pk=None):
        """
        Deletes a message if the requester is the sender.
        """
        conv = self.get_object()
        message = get_object_or_404(Message, conversation=conv, id=message_pk)
        
        if message.sender != request.user:
            return Response({"detail": "You cannot delete messages sent by other users."}, status=status.HTTP_403_FORBIDDEN)
            
        message.delete()
        return Response({"detail": "Message deleted."}, status=status.HTTP_200_OK)
