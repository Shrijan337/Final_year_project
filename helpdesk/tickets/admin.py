from django.contrib import admin
from .models import Ticket

@admin.register(Ticket)
class TicketAdmin(admin.ModelAdmin):
    list_display = ('subject', 'status', 'priority', 'customer', 'created_at', 'closed')
    list_filter = ('status', 'priority')
    search_fields = ('subject', 'customer')