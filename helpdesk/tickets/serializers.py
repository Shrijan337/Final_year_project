from rest_framework import serializers
from .models import DescriptionHistory, Ticket
from rest_framework_simplejwt.serializers import TokenObtainPairSerializer

class DescriptionHistorySerializer(serializers.ModelSerializer):
    edited_by = serializers.StringRelatedField()
    timestamp = serializers.DateTimeField(format="%Y-%m-%dT%H:%M:%SZ")

    class Meta:
        model = DescriptionHistory
        fields = ['description', 'edited_by', 'timestamp']

class TicketSerializer(serializers.ModelSerializer):
    created_by = serializers.StringRelatedField()
    created = serializers.DateTimeField(source='created_at', read_only=True, format="%Y-%m-%dT%H:%M:%SZ")
    closed = serializers.DateTimeField(format="%Y-%m-%dT%H:%M:%SZ", required=False)

    def get_fields(self):
        fields = super().get_fields()
        print('description')
        if self.context.get('request') and self.context.get('request').method == 'GET':
            print('description_history')
            fields['history'] = DescriptionHistorySerializer(many=True, read_only=True)
        return fields

    class Meta:
        model = Ticket
        fields = ['id', 'subject', 'description', 'customer', 'priority', 'status', 'assigned_agent', 'created', 'created_at', 'closed', 'created_by']
        read_only_fields = ('created_at', 'closed', 'created_by')
    
    def create(self, validated_data):
        ticket = super().create(validated_data)
        DescriptionHistory.objects.create(
            ticket=ticket,
            description=ticket.description,
            # edited_by=self.context.get('request').user if self.context.get('request') else None
        )
        return ticket


class CustomTokenObtainPairSerializer(TokenObtainPairSerializer):
    @classmethod
    def get_token(cls, user):
        token = super().get_token(user)
        token['username'] = user.username
        return token
    
