from django.http import JsonResponse
from rest_framework.decorators import api_view, permission_classes
from rest_framework.permissions import IsAuthenticated
from rest_framework.response import Response
from .models import Agent, ChatMessage
from .serializers import ChatMessageSerializer

@api_view(['GET'])
def agent_list(request):
    department = request.GET.get('department', 'all')
    agents = Agent.objects.all()
    if department != 'all':
        agents = agents.filter(department=department)
    
    data = [{
        'id': agent.id,
        'name': agent.user.get_full_name(),
        'department': agent.department,
        'status': agent.status,
        'avatar': agent.avatar.url if agent.avatar else '/media/agents/default-avatar.png'
    } for agent in agents]
    
    return JsonResponse(data, safe=False)

@api_view(['GET'])
@permission_classes([IsAuthenticated])
def chat_history(request):
    agent_id = request.GET.get('agent_id')
    if not agent_id:
        return Response({'error': 'Agent ID is required'}, status=400)
    
    messages = ChatMessage.objects.filter(agent_id=agent_id, customer=request.user).order_by('timestamp')
    serializer = ChatMessageSerializer(messages, many=True)
    return Response(serializer.data)