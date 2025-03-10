
from .models import Agent
from rest_framework.serializers import ModelSerializer
from rest_framework import serializers


class AgentSerializer(ModelSerializer):
    name = serializers.SerializerMethodField()
    class Meta:
        model = Agent
        fields = ['id','name','department','user','avatar']

    def get_name(self, instance):
        return instance.user.get_full_name()