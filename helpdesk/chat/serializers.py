from rest_framework import serializers
from .models import ChatMessage

class ChatMessageSerializer(serializers.ModelSerializer):
    sender_type = serializers.SerializerMethodField()
    text = serializers.CharField(source='message')

    class Meta:
        model = ChatMessage
        fields = ['text', 'sender_type', 'timestamp']

    def get_sender_type(self, obj):
        if obj.sender == obj.agent.user:
            return 'agent'
        return 'user'