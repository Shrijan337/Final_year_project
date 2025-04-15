from django.http import JsonResponse
from rest_framework.decorators import api_view, permission_classes
from rest_framework.permissions import IsAuthenticated
from rest_framework.response import Response
from .models import Agent, ChatMessage
from .serializers import ChatMessageSerializer
from django.contrib.auth.models import User

@api_view(['GET'])
def agent_list(request):
    department = request.GET.get('department', 'all')
    agents = Agent.objects.all()
    if department != 'all':
        agents = agents.filter(department=department)
    
    data = []
    for agent in agents:
        # Handle avatar URL
        if agent.avatar and agent.avatar.url:
            avatar_url = request.build_absolute_uri(agent.avatar.url)
        else:
            # Use static file for default avatar
            static_default = ('agents/836.jpg')
            avatar_url = request.build_absolute_uri(static_default)
        
        data.append({
            'id': agent.id,
            'name': agent.user.get_full_name() or agent.user.username,
            'department': agent.department,
            'status': agent.status,
            'avatar': avatar_url  # Absolute URL
        })
    
    return JsonResponse(data, safe=False)

@api_view(['GET'])
@permission_classes([IsAuthenticated])
def chat_history(request):
    agent_id = request.GET.get('agent_id')
    user_id = request.GET.get('user_id')
    
    if not agent_id:
        return Response({'error': 'Agent ID is required'}, status=400)
    
    # For agents viewing user chats
    if request.user.agent and user_id:
        try:
            customer = User.objects.get(id=user_id)
            messages = ChatMessage.objects.filter(
                agent_id=agent_id, 
                customer=customer
            ).order_by('timestamp')
        except User.DoesNotExist:
            return Response({'error': 'User not found'}, status=404)
    # For customers chatting with agents
    else:
        messages = ChatMessage.objects.filter(
            agent_id=agent_id, 
            customer=request.user
        ).order_by('timestamp')
    
    serializer = ChatMessageSerializer(messages, many=True)
    return Response(serializer.data)