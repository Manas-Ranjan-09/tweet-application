from django.urls import re_path
from apps.notifications.consumers import NotificationConsumer
from apps.messages.consumers import ChatConsumer

websocket_urlpatterns = [
    re_path(r'^ws/notifications/$', NotificationConsumer.as_asgi()),
    re_path(r'^ws/chat/(?P<conversation_id>[0-9a-f-]+)/$', ChatConsumer.as_asgi()),
]
