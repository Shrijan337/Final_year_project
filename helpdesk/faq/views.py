from rest_framework import generics
from .models import FAQ
from .serializers import FAQSerializer

class FAQList(generics.ListCreateAPIView):
    serializer_class = FAQSerializer
    
    def get_queryset(self):
        queryset = FAQ.objects.all()
        search_query = self.request.query_params.get('q')
        if search_query:
            queryset = queryset.filter(question__icontains=search_query)
        return queryset

class FAQDetail(generics.RetrieveUpdateDestroyAPIView):
    queryset = FAQ.objects.all()
    serializer_class = FAQSerializer