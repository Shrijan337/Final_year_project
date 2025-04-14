# chat/consumers.py
import json
from channels.generic.websocket import AsyncWebsocketConsumer
from channels.db import database_sync_to_async
from django.contrib.auth.models import AnonymousUser
from .models import Agent, ChatMessage
from django.contrib.auth import get_user_model
from asgiref.sync import async_to_sync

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
        
        self.is_agent = (self.user == self.agent.user)
        
        # Create room group names
        self.agent_group = f'agent_{self.agent_id}'
        self.user_group = f'chat_{self.agent_id}_{self.user.id}'
        
        # Join room groups
        await self.channel_layer.group_add(
            self.agent_group,
            self.channel_name
        )
        
        await self.channel_layer.group_add(
            self.user_group,
            self.channel_name
        )
        
        # Also join the notifications group if it's an agent
        if self.is_agent:
            await self.channel_layer.group_add(
                'agent_notifications',
                self.channel_name
            )

        # Accept the WebSocket connection
        await self.accept()

    async def disconnect(self, close_code):
        # Leave room groups
        if hasattr(self, 'agent_group'):
            await self.channel_layer.group_discard(
                self.agent_group,
                self.channel_name
            )
        
        if hasattr(self, 'user_group'):
            await self.channel_layer.group_discard(
                self.user_group,
                self.channel_name
            )
            
        # Leave notifications group if it's an agent
        if hasattr(self, 'is_agent') and self.is_agent:
            await self.channel_layer.group_discard(
                'agent_notifications',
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
            return None
            
    @database_sync_to_async
    def get_agent_info(self, agent_id):
        try:
            agent = Agent.objects.select_related('user').get(id=agent_id)
            return {
                'id': agent.id,
                'name': agent.user.get_full_name() or agent.user.username,
                'department': agent.department
            }
        except Agent.DoesNotExist:
            return None

    async def receive(self, text_data):
        try:
            data = json.loads(text_data)
            message = data.get('message')
            if not message:
                return

            sender_type = 'agent' if self.is_agent else 'user'
            customer_id = self.user.id if not self.is_agent else data.get('customer_id')
            
            if not customer_id:
                customer_id = self.user.id
            
            # Save the message
            await self.save_message(
                self.agent_id,
                customer_id,
                self.user.id,
                message
            )

            # Send to the appropriate group
            target_group = self.user_group if self.is_agent else self.agent_group
            
            await self.channel_layer.group_send(
                target_group,
                {
                    'type': 'chat_message',
                    'message': message,
                    'sender': self.user.username,
                    'sender_type': sender_type,
                }
            )
            
            # If message is from a user, send notification to all agents
            if not self.is_agent:
                # Get agent info
                agent_info = await self.get_agent_info(self.agent_id)
                if agent_info:
                    await self.channel_layer.group_send(
                        'agent_notifications',
                        {
                            'type': 'new_message_notification',
                            'user_id': self.user.id,
                            'username': self.user.username,
                            'agent_id': self.agent_id,
                            'agent_name': agent_info['name'],
                            'message_preview': message[:30] + ('...' if len(message) > 30 else '')
                        }
                    )

        except Exception as e:
            print("Error in receive:", e)

    async def chat_message(self, event):
        # Send a chat message to WebSocket
        await self.send(text_data=json.dumps({
            'message': event['message'],
            'sender': event['sender'],
            'sender_type': event['sender_type'],
        }))
        
    async def new_message_notification(self, event):
        # Send notification to agents
        await self.send(text_data=json.dumps({
            'type': 'notification',
            'user_id': event['user_id'],
            'username': event['username'],
            'agent_id': event['agent_id'],
            'agent_name': event['agent_name'],
            'message_preview': event['message_preview']
        }))