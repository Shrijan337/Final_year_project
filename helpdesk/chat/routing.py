from django.urls import re_path
from . import consumers
from . import notification_consumer

websocket_urlpatterns = [
    re_path(r'ws/chat/(?P<agent_id>\d+)/$', consumers.ChatConsumer.as_asgi()),
    re_path(r'ws/chat/notifications/$', notification_consumer.NotificationConsumer.as_asgi()),
]