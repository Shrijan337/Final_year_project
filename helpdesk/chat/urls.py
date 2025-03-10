from django.urls import path
from .views import AgentViewSet

from rest_framework.routers import DefaultRouter

router = DefaultRouter()

router.register(r'agents', AgentViewSet, basename='agents')


urlpatterns = [
] + router.urls