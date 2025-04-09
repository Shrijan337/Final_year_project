# chat/consumers.py
import json
from channels.generic.websocket import AsyncWebsocketConsumer
from channels.db import database_sync_to_async
from django.contrib.auth.models import AnonymousUser
from .models import Agent, ChatMessage
from django.contrib.auth import get_user_model

User = get_user_model()

class ChatConsumer(AsyncWebsocketConsumer):
    async def connect(self):
        # Retrieve agent_id from the URL route
        self.agent_id = self.scope['url_route']['kwargs'].get('agent_id')
        
        # Get user from the scope (AnonymousUser if not authenticated)
        self.user = self.scope.get('user', AnonymousUser())

        # Check if user is authenticated
        if not self.user or not self.user.is_authenticated:
            await self.close()
            return

        # Attempt to fetch agent from the database asynchronously
        try:
            self.agent = await database_sync_to_async(Agent.objects.select_related('user').get)(id=self.agent_id)
        except Agent.DoesNotExist:
            await self.close()
            return

        # Create the room group name based on agent and user IDs
        self.room_group_name = f'chat_agent_{self.agent_id}_customer_{self.user.id}'

        # Join the WebSocket group
        await self.channel_layer.group_add(
            self.room_group_name,
            self.channel_name
        )

        # Accept the WebSocket connection
        await self.accept()

    async def disconnect(self, close_code):
        # Discard the WebSocket group on disconnect
        if hasattr(self, 'room_group_name'):
            await self.channel_layer.group_discard(
                self.room_group_name,
                self.channel_name
            )

    @database_sync_to_async
    def save_message(self, agent_id, customer_id, sender_id, message):
        # Save the message in the database asynchronously
        try:
            agent = Agent.objects.get(id=agent_id)
            customer = User.objects.get(id=customer_id)
            sender = User.objects.get(id=sender_id)
            return ChatMessage.objects.create(
                agent=agent,
                customer=customer,
                sender=sender,
                message=message
            )
        except (Agent.DoesNotExist, User.DoesNotExist):
            return None  # Log or raise error if needed

    async def receive(self, text_data):
        # Handle receiving data from WebSocket
        try:
            data = json.loads(text_data)
            message = data.get('message')

            if not message:
                return  # Ignore empty messages

            # Save the message asynchronously
            await self.save_message(self.agent_id, self.user.id, self.user.id, message)

            # Determine the sender type (agent or user)
            sender_type = 'agent' if self.agent.user_id == self.user.id else 'user'

            # Send the message to the group
            await self.channel_layer.group_send(
                self.room_group_name,
                {
                    'type': 'chat_message',
                    'message': message,
                    'sender': self.user.username,
                    'sender_type': sender_type,
                }
            )
        except Exception as e:
            print("Error in receive:", e)
            # Optionally, you can send an error message back to the WebSocket client

    async def chat_message(self, event):
        # Send a chat message to WebSocket
        await self.send(text_data=json.dumps({
            'message': event['message'],
            'sender': event['sender'],
            'sender_type': event['sender_type'],
        }))
