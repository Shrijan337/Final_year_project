from django.urls import path
from . import views

urlpatterns = [
    path('api/agents/', views.agent_list, name='agent_list'),
    path('api/chat_history/', views.chat_history, name='chat_history'),
]