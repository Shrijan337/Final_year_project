# chat/admin.py
from django.contrib import admin
from .models import Agent

@admin.register(Agent)
class AgentAdmin(admin.ModelAdmin):
    list_display = ('user', 'department', 'status')
    list_filter = ('department', 'status')
    search_fields = ('user__username', 'user__email')