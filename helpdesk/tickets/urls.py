from django.urls import path
from rest_framework_simplejwt.views import TokenObtainPairView
from . import views
from .serializers import CustomTokenObtainPairSerializer

class CustomTokenObtainPairView(TokenObtainPairView):
    serializer_class = CustomTokenObtainPairSerializer

urlpatterns = [
    path('api/tickets/', views.TicketListCreate.as_view(), name='ticket-list'),
    path('api/tickets/<int:pk>/', views.TicketDetail.as_view(), name='ticket-detail'),
    path('api/token/', CustomTokenObtainPairView.as_view(), name='token_obtain_pair'),
]

