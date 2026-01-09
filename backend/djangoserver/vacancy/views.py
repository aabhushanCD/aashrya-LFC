from rest_framework import generics, permissions
from .models import Vacancy
from .serializers import VacancySerializer
from .permissions import VacancyGroupPermission

class VacancyListCreateAPIView(generics.ListCreateAPIView):
    queryset = Vacancy.objects.all()
    serializer_class = VacancySerializer
    permission_classes = [VacancyGroupPermission]

    def get_queryset(self):
        user = self.request.user

        if user.groups.filter(name='Admin').exists():
            return Vacancy.objects.all()

        if user.groups.filter(name='Recruiter').exists():
            return Vacancy.objects.filter(posted_by=user)

        if user.groups.filter(name='Caretaker').exists():
            return Vacancy.objects.all()

        return Vacancy.objects.none()  # anonymous or other users

    def perform_create(self, serializer):
        serializer.save(posted_by=self.request.user)  # automatically set user

class VacancyRetrieveUpdateDestroyAPIView(generics.RetrieveUpdateDestroyAPIView):
    serializer_class = VacancySerializer
    permission_classes = [VacancyGroupPermission]
    queryset = Vacancy.objects.all()
    
    def get_queryset(self):
        user = self.request.user

        if user.groups.filter(name='Admin').exists():
            return Vacancy.objects.all()

        if user.groups.filter(name='Recruiter').exists():
            return Vacancy.objects.filter(posted_by= user)
        
        if user.groups.filter(name='Caretaker').exists():
            return Vacancy.objects.all()

        return Vacancy.objects.none()
