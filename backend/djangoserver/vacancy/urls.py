from django.urls import path 
from .views import VacancyListCreateAPIView, VacancyRetrieveUpdateDestroyAPIView

urlpatterns = [
    path("vacancies/", VacancyListCreateAPIView.as_view(), name="vacancy-list-create"),
    path("vacancies/<int:pk>/", VacancyRetrieveUpdateDestroyAPIView.as_view(), name="vacancy-detail"),
]