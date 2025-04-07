from django.shortcuts import render
from django.http import JsonResponse
from django.contrib.auth.models import User, Group
from django.views.decorators.csrf import csrf_exempt
import json
from chat.models import Agent

def registration_page(request):
    return render(request, 'registration.html')

@csrf_exempt
def register_user(request):
    if request.method == 'POST':
        try:
            data = json.loads(request.body)
            username = data['username']
            email = data['email']
            password1 = data['password1']
            password2 = data['password2']
            department = data['department']

            if password1 != password2:
                return JsonResponse({'error': 'Passwords do not match'}, status=400)
                
            if User.objects.filter(username=username).exists():
                return JsonResponse({'error': 'Username already exists'}, status=400)
                
            user = User.objects.create_user(
                username=username,
                email=email,
                password=password1
            )
            if department != 'user':
                Agent.objects.create(user=user, department=department)
                
            return JsonResponse({'message': 'Registration successful'}, status=201)
            
        except Exception as e:
            return JsonResponse({'error': str(e)}, status=400)
    
    return JsonResponse({'error': 'Invalid request method'}, status=405)

@csrf_exempt
def check_agent(request):
    if not request.user.is_authenticated:
        return JsonResponse({'error': 'Authentication required'}, status=401)
    is_agent = Agent.objects.filter(user=request.user).exists()
    return JsonResponse({'is_agent': is_agent})


