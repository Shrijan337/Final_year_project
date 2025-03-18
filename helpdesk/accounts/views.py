from django.shortcuts import render
from django.http import JsonResponse
from django.contrib.auth.models import User
from django.views.decorators.csrf import csrf_exempt
import json

from chat.models import Agent

def registration_page(request):
    return render(request, 'registration.html')

@csrf_exempt
def register_user(request):
    # print('data',request.data)
    print('body',request.body)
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
            agents = Agent.objects.create(user=user, department=department)
            #Dropdown in frontend
            return JsonResponse({'message': 'Registration successful'}, status=201)
            
        except Exception as e:
            return JsonResponse({'error': str(e)}, status=400)
    
    return JsonResponse({'error': 'Invalid request method'}, status=405)


