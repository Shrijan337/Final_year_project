
from .models import Agent
from rest_framework.serializers import ModelSerializer
from rest_framework import serializers


class AgentSerializer(ModelSerializer):
    department_display = serializers.CharField(source='get_department_display')
    name = serializers.SerializerMethodField()
    
    class Meta:
        model = Agent
        fields = ['id','name','department','department_display','user','avatar']

    def get_name(self, instance):
        return instance.user.get_full_name()