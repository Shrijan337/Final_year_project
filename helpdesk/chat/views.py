# chat/views.py
from django.http import JsonResponse
from .models import Agent

from rest_framework.viewsets import ModelViewSet
from rest_framework.serializers import ModelSerializer

from .serializers import AgentSerializer

def agent_list(request):
    department = request.GET.get('department', 'all')
    
    agents = Agent.objects.all()
    if department != 'all':
        agents = agents.filter(department=department)
    
    data = [{
        'id': agent.id,
        'name': agent.user.get_full_name(),
        'department': agent.get_department_display(),
        'status': agent.status,
        'avatar': agent.avatar
    } for agent in agents]
    
    return JsonResponse(data, safe=False)


class AgentViewSet(ModelViewSet):
    queryset = Agent.objects.all()
    serializer_class = AgentSerializer
