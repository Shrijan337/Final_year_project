from django.urls import path
from . import views

urlpatterns = [
    path('', views.FAQList.as_view()),  
    path('<int:pk>/', views.FAQDetail.as_view()),
]