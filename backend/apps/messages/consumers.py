import json
from channels.generic.websocket import AsyncJsonWebsocketConsumer
from channels.db import database_sync_to_async
from django.contrib.auth import get_user_model
from apps.messages.models import Conversation, Message
from apps.messages.serializers import MessageSerializer

User = get_user_model()

class ChatConsumer(AsyncJsonWebsocketConsumer):
    """
    Handles WebSockets for real-time one-to-one messaging, typing indicators, 
    and read receipts.
    """
    async def connect(self):
        self.user = self.scope.get("user")
        if not self.user or self.user.is_anonymous:
            await self.close()
            return
            
        self.conversation_id = self.scope['url_route']['kwargs']['conversation_id']
        
        # Verify if user is participant
        is_participant = await self.check_participant(self.conversation_id, self.user)
        if not is_participant:
            await self.close()
            return

        self.room_group_name = f"chat_{self.conversation_id}"
        await self.channel_layer.group_add(self.room_group_name, self.channel_name)
        await self.accept()

    async def disconnect(self, close_code):
        if hasattr(self, 'room_group_name'):
            await self.channel_layer.group_discard(self.room_group_name, self.channel_name)

    async def receive_json(self, content):
        """
        Receives WebSocket frame, parses type, and performs DB operations 
        before broadcasting to group.
        """
        msg_type = content.get('type')
        
        if msg_type == 'message':
            text = content.get('content', '')
            file_url = content.get('file', None)
            file_type = content.get('file_type', None)
            
            # Save message to DB asynchronously
            message_obj = await self.create_message(self.conversation_id, self.user, text, file_url, file_type)
            serialized_message = await self.serialize_message(message_obj)
            
            # Broadcast message to room
            await self.channel_layer.group_send(
                self.room_group_name,
                {
                    'type': 'chat_message',
                    'message': serialized_message
                }
            )
            
        elif msg_type == 'typing':
            is_typing = content.get('typing', False)
            await self.channel_layer.group_send(
                self.room_group_name,
                {
                    'type': 'chat_typing',
                    'username': self.user.username,
                    'typing': is_typing
                }
            )
            
        elif msg_type == 'read_receipt':
            message_ids = content.get('message_ids', [])
            await self.mark_messages_read(message_ids)
            await self.channel_layer.group_send(
                self.room_group_name,
                {
                    'type': 'chat_read_receipt',
                    'username': self.user.username,
                    'message_ids': message_ids
                }
            )

    # Handlers for Group Broadcast events
    async def chat_message(self, event):
        await self.send_json({
            'type': 'message',
            'message': event['message']
        })

    async def chat_typing(self, event):
        await self.send_json({
            'type': 'typing',
            'username': event['username'],
            'typing': event['typing']
        })

    async def chat_read_receipt(self, event):
        await self.send_json({
            'type': 'read_receipt',
            'username': event['username'],
            'message_ids': event['message_ids']
        })

    # DB Helper operations using database_sync_to_async
    @database_sync_to_async
    def check_participant(self, conv_id, user):
        try:
            conv = Conversation.objects.get(id=conv_id)
            return conv.participants.filter(id=user.id).exists()
        except Conversation.DoesNotExist:
            return False

    @database_sync_to_async
    def create_message(self, conv_id, sender, content, file_url=None, file_type=None):
        conv = Conversation.objects.get(id=conv_id)
        # Update updated_at of conversation so it rises to the top of lists
        conv.save()
        return Message.objects.create(
            conversation=conv,
            sender=sender,
            content=content,
            file=file_url,
            file_type=file_type
        )

    @database_sync_to_async
    def serialize_message(self, message):
        return MessageSerializer(message).data

    @database_sync_to_async
    def mark_messages_read(self, message_ids):
        Message.objects.filter(id__in=message_ids).update(is_read=True)
