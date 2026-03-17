from rest_framework.exceptions import ValidationError
from rest_framework import generics, status
from rest_framework.views import APIView
from rest_framework.response import Response
from rest_framework.permissions import IsAuthenticated
from django.shortcuts import get_object_or_404

from .models import Application
from .serializers import ApplicationSerializer
from vacancy.models import Vacancy
from agreement.models import Agreement


class ApplyVacancyView(generics.CreateAPIView):
    serializer_class = ApplicationSerializer
    permission_classes = [IsAuthenticated]

    def perform_create(self, serializer):
        vacancy_id = self.request.data.get("vacancy")
        vacancy = get_object_or_404(Vacancy, id=vacancy_id)

        # Prevent duplicate application
        if Application.objects.filter(
            vacancy=vacancy,
            caretaker=self.request.user
        ).exists():
            raise ValidationError({
            "success": False,
            "message": "You have already applied for this vacancy."})

        serializer.save(
            caretaker=self.request.user,
            vacancy=vacancy
        )
        
   # Caretaker View Their Applications

class MyApplicationsView(generics.ListAPIView):
    serializer_class = ApplicationSerializer
    permission_classes = [IsAuthenticated]

    def get_queryset(self):
        return Application.objects.filter(
            caretaker=self.request.user
        ).order_by("-applied_at")
        
        
        # Careseeker View Applications for Their Vacancy
class VacancyApplicationsView(generics.ListAPIView):
    serializer_class = ApplicationSerializer
    permission_classes = [IsAuthenticated]

    def get_queryset(self):
        return Application.objects.filter(
            vacancy__careseeker=self.request.user
        ).order_by("-applied_at")
        

# Careseeker Accept Application (Create Agreement)
class AcceptApplicationView(APIView):
    permission_classes = [IsAuthenticated]

    def post(self, request, pk):
        application = get_object_or_404(Application, id=pk)

        # Only vacancy owner can accept
        if application.vacancy.careseeker != request.user:
            return Response(
                {"error": "Not authorized."},
                status=status.HTTP_403_FORBIDDEN
            )

        if application.status != "pending":
            return Response(
                {"error": "Application already processed."},
                status=status.HTTP_400_BAD_REQUEST
            )

        application.status = "accepted"
        application.save()

        # Create Agreement
        Agreement.objects.create(
            vacancy=application.vacancy,
            caretaker=application.caretaker,
            careseeker=application.vacancy.careseeker,
            start_date=request.data.get("start_date"),
            end_date=request.data.get("end_date"),
        )

        return Response(
            {"message": "Application accepted & agreement created."},
            status=status.HTTP_200_OK
        )
    
    # Careseeker Reject Application    
class RejectApplicationView(APIView):
    permission_classes = [IsAuthenticated]

    def post(self, request, pk):
        application = get_object_or_404(Application, id=pk)

        if application.vacancy.careseeker != request.user:
            return Response(
                {"error": "Not authorized."},
                status=status.HTTP_403_FORBIDDEN
            )

        if application.status != "pending":
            return Response(
                {"error": "Application already processed."},
                status=status.HTTP_400_BAD_REQUEST
            )

        application.status = "rejected"
        application.save()

        return Response(
            {"message": "Application rejected."},
            status=status.HTTP_200_OK
        )
    
    # Delete Application (Caretaker can delete own)    
class DeleteApplicationView(generics.DestroyAPIView):
    serializer_class = ApplicationSerializer
    permission_classes = [IsAuthenticated]

    def get_queryset(self):
        return Application.objects.filter(
            caretaker=self.request.user
        )