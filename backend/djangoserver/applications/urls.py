from django.urls import path
from .views import ApplyVacancyView,MyApplicationsView,VacancyApplicationsView,AcceptApplicationView,RejectApplicationView,DeleteApplicationView

urlpatterns = [
    path("apply/", ApplyVacancyView.as_view()),
    path("my-applications/", MyApplicationsView.as_view()),
    path("vacancy-applications/", VacancyApplicationsView.as_view()),
    path("<int:pk>/accept/", AcceptApplicationView.as_view()),
    path("<int:pk>/reject/", RejectApplicationView.as_view()),
    path("<int:pk>/delete/", DeleteApplicationView.as_view()),
]