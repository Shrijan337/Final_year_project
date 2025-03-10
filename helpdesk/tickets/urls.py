from django.urls import path
from . import views

urlpatterns = [
    path('api/tickets/', views.TicketListCreate.as_view(), name='ticket-list'),
    path('api/tickets/<int:pk>/', views.TicketDetail.as_view(), name='ticket-detail'),
]