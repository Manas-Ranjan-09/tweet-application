from django.db.models.signals import post_save
from django.dispatch import receiver
from asgiref.sync import async_to_sync
from channels.layers import get_channel_layer
from apps.notifications.models import Notification
from apps.notifications.serializers import NotificationSerializer

@receiver(post_save, sender=Notification)
def send_notification_realtime(sender, instance, created, **kwargs):
    """
    Triggers when a notification is created in the database and dispatches it 
    instantly to the recipient's open WebSocket channel.
    """
    if created:
        channel_layer = get_channel_layer()
        if channel_layer:
            # Format using serializer
            data = NotificationSerializer(instance).data
            group_name = f"user_notifications_{instance.recipient.id}"
            
            async_to_sync(channel_layer.group_send)(
                group_name,
                {
                    "type": "send_notification",
                    "data": data
                }
            )
        else:
            print("WARNING: Channel layer is not configured.")
        return
