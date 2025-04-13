from django.shortcuts import render
from django.http import JsonResponse
from django.contrib.auth.models import User, Group
from django.views.decorators.csrf import csrf_exempt
import json
from chat.models import Agent

from rest_framework_simplejwt.authentication import JWTAuthentication
from rest_framework_simplejwt.exceptions import InvalidToken, AuthenticationFailed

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

# @csrf_exempt
# def check_agent(request):
#     if not request.user.is_authenticated:
#         return JsonResponse({'error': 'Authentication required'}, status=401)
#     is_agent = Agent.objects.filter(user=request.user).exists()
#     return JsonResponse({'is_agent': is_agent})

@csrf_exempt
def check_agent(request):
    # JWT Authentication
    auth_header = request.headers.get('Authorization', '')
    if not auth_header.startswith('Bearer '):
        return JsonResponse({'error': 'Authentication required'}, status=401)
    
    try:
        jwt_auth = JWTAuthentication()
        token = auth_header.split(' ')[1]
        validated_token = jwt_auth.get_validated_token(token)
        user = jwt_auth.get_user(validated_token)
    except (IndexError, InvalidToken, AuthenticationFailed) as e:
        return JsonResponse({'error': 'Invalid token'}, status=401)

    is_agent = Agent.objects.filter(user=user).exists()
    return JsonResponse({
        'is_agent': is_agent,
        'is_admin': user.is_staff  # Check admin status
    })


