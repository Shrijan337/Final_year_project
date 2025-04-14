from rest_framework import generics
from django.db.models import Q
from .models import Ticket
from .serializers import TicketSerializer
from .models import DescriptionHistory
from rest_framework.permissions import IsAuthenticated
from rest_framework.response import Response
from rest_framework_simplejwt.authentication import JWTAuthentication

class TicketListCreate(generics.ListCreateAPIView):
    authentication_classes = [JWTAuthentication]
    permission_classes = [IsAuthenticated]
    serializer_class = TicketSerializer
    ordering_fields = ['created_at', 'priority', 'created_by']

    def get_queryset(self):
        user = self.request.user
        
        # Check if user is admin (assuming admin users have is_staff=True)
        if user.is_staff:
            # Admins can see all tickets
            queryset = Ticket.objects.all()
        else:
            # Regular users and agents can only see their tickets
            queryset = Ticket.objects.filter(created_by=user)
        
        # Apply filters
        status = self.request.query_params.get('status')
        priority = self.request.query_params.get('priority')
        search = self.request.query_params.get('search')
        
        if status:
            queryset = queryset.filter(status=status)
        if priority:
            queryset = queryset.filter(priority=priority)
        # Search functionality
        if search:
            queryset = queryset.filter(
                Q(subject__icontains=search) |
                Q(description__icontains=search) |
                Q(customer__icontains=search) |
                Q(id__icontains=search)
            )
            
        return queryset.order_by('-created_at')
    
    def perform_create(self, serializer):
        # Set created_by to the current authenticated user
        serializer.save(created_by=self.request.user)
    
class TicketDetail(generics.RetrieveUpdateDestroyAPIView):
    authentication_classes = [JWTAuthentication]
    permission_classes = [IsAuthenticated]
    serializer_class = TicketSerializer

    def get_queryset(self):
        user = self.request.user
        
        # Check if user is admin
        if user.is_staff:
            # Admins can access all tickets
            return Ticket.objects.all()
        else:
            # Regular users and agents can only access their tickets
            return Ticket.objects.filter(created_by=user)

    def update(self, request, *args, **kwargs):
        instance = self.get_object()
        old_description = instance.description
        
        serializer = self.get_serializer(instance, data=request.data, partial=True)
        serializer.is_valid(raise_exception=True)
        
        new_description = serializer.validated_data.get('description', instance.description)
        
        if new_description != old_description:
            DescriptionHistory.objects.create(
                ticket=instance,
                description=old_description,
                edited_by=request.user
            )
        
        self.perform_update(serializer)
        return Response(serializer.data)