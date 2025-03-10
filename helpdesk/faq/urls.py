from django.urls import path
from . import views

urlpatterns = [
    path('', views.FAQList.as_view()),  # Handles /api/faq/?q=...
    path('<int:pk>/', views.FAQDetail.as_view()),
]