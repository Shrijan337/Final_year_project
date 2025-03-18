from rest_framework import serializers
from .models import Ticket
from rest_framework_simplejwt.serializers import TokenObtainPairSerializer

class TicketSerializer(serializers.ModelSerializer):
    #customer = serializers.CharField(source='customer.username')
    created = serializers.DateTimeField(source='created_at', read_only=True, format="%Y-%m-%dT%H:%M:%SZ")
    closed = serializers.DateTimeField(format="%Y-%m-%dT%H:%M:%SZ", required=False)

    class Meta:
        model = Ticket
        fields = ['id', 'subject', 'description', 'customer', 
                 'status', 'priority', 'created', 'closed', 'assigned_agent']

class CustomTokenObtainPairSerializer(TokenObtainPairSerializer):
    @classmethod
    def get_token(cls, user):
        token = super().get_token(user)
        token['username'] = user.username
        return token