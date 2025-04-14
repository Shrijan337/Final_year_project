# notification_consumer.py
import json
from channels.generic.websocket import AsyncWebsocketConsumer
from channels.db import database_sync_to_async
from django.contrib.auth.models import AnonymousUser

class NotificationConsumer(AsyncWebsocketConsumer):
    async def connect(self):
        self.user = self.scope.get('user', AnonymousUser())
        
        # Check if user is authenticated
        if not self.user or not self.user.is_authenticated:
            await self.close()
            return
            
        # Join notification group
        await self.channel_layer.group_add(
            'agent_notifications',
            self.channel_name
        )
        
        await self.accept()
        
    async def disconnect(self, close_code):
        # Leave notification group
        await self.channel_layer.group_discard(
            'agent_notifications',
            self.channel_name
        )
        
    async def new_message_notification(self, event):
        # Forward notification to client
        await self.send(text_data=json.dumps({
            'type': 'notification',
            'user_id': event['user_id'],
            'username': event['username'],
            'agent_id': event['agent_id'],
            'agent_name': event['agent_name'],
            'message_preview': event['message_preview']
        }))