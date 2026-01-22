from rest_framework import generics
from .models import Vacancy
from .serializers import VacancySerializer
from .permissions import VacancyGroupPermission

class VacancyListCreateAPIView(generics.ListCreateAPIView):
    queryset = Vacancy.objects.all()
    serializer_class = VacancySerializer
    permission_classes = [VacancyGroupPermission]

    def get_queryset(self):
        user = self.request.user
        
        if not user.is_authenticated:
            return Vacancy.objects.all()

        if user.role == 'admin':
            return Vacancy.objects.all()

        if user.role == 'careseeker':
            return Vacancy.objects.filter(posted_by=user)

        if user.role == 'caretaker':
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

        if not user.is_authenticated:
            return Vacancy.objects.all()
        
        if user.role == 'admin':
            return Vacancy.objects.all()

        if user.role == 'careseeker':
            return Vacancy.objects.filter(posted_by= user)
        
        if user.role == 'caretaker':
            return Vacancy.objects.all()

        return Vacancy.objects.none()