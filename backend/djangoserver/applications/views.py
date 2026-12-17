from datetime import date
from decimal import Decimal, InvalidOperation

from django.db import transaction
from django.shortcuts import get_object_or_404
from rest_framework import generics, status
from rest_framework.exceptions import PermissionDenied, ValidationError
from rest_framework.permissions import IsAuthenticated
from rest_framework.response import Response
from rest_framework.views import APIView

from agreement.models import Agreement, AgreementTemplate
from agreement.services import build_agreement_text
from caretakers.models import UserProfile
from vacancy.models import Vacancy

from .models import Application
from .serializers import ApplicationSerializer


class ApplyVacancyView(generics.CreateAPIView):
    serializer_class = ApplicationSerializer
    permission_classes = [IsAuthenticated]

    def perform_create(self, serializer):
        if self.request.user.role != "caretaker":
            raise PermissionDenied("Only caretakers can apply to vacancies.")

        vacancy_id = self.request.data.get("vacancy")
        vacancy = get_object_or_404(Vacancy, id=vacancy_id)

        if vacancy.status != "open":
            raise ValidationError({"message": "This vacancy is no longer accepting applications."})

        if Application.objects.filter(
            vacancy=vacancy,
            caretaker=self.request.user,
        ).exists():
            raise ValidationError({
                "message": "You have already applied for this vacancy.",
            })

        UserProfile.objects.get_or_create(
            user=self.request.user,
            defaults={"hourly_rate": 0},
        )

        serializer.save(
            caretaker=self.request.user,
            vacancy=vacancy,
        )


class MyApplicationsView(generics.ListAPIView):
    serializer_class = ApplicationSerializer
    permission_classes = [IsAuthenticated]

    def get_queryset(self):
        return (
            Application.objects.filter(caretaker=self.request.user)
            .select_related("vacancy", "caretaker", "caretaker__user_profile")
            .order_by("-applied_at")
        )


class VacancyApplicationsView(generics.ListAPIView):
    serializer_class = ApplicationSerializer
    permission_classes = [IsAuthenticated]

    def get_queryset(self):
        queryset = (
            Application.objects.filter(vacancy__posted_by=self.request.user)
            .select_related("vacancy", "caretaker", "caretaker__user_profile")
            .order_by("-applied_at")
        )
        vacancy_id = self.request.query_params.get("vacancy")
        if vacancy_id:
            queryset = queryset.filter(vacancy_id=vacancy_id)
        return queryset


class AcceptApplicationView(APIView):
    permission_classes = [IsAuthenticated]

    def post(self, request, pk):
        application = get_object_or_404(
            Application.objects.select_related("vacancy", "caretaker"),
            id=pk,
        )

        if application.vacancy.posted_by != request.user:
            return Response(
                {"error": "Not authorized."},
                status=status.HTTP_403_FORBIDDEN,
            )

        if application.status != "pending":
            return Response(
                {"error": "Application already processed."},
                status=status.HTTP_400_BAD_REQUEST,
            )

        profile, _ = UserProfile.objects.get_or_create(
            user=application.caretaker,
            defaults={"hourly_rate": 0},
        )

        try:
            agreed_price = Decimal(str(request.data.get("agreed_price", application.vacancy.salary)))
            start_date = date.fromisoformat(str(request.data.get("start_date", "")))
            end_date = date.fromisoformat(str(request.data.get("end_date", "")))
        except (InvalidOperation, TypeError, ValueError):
            return Response(
                {"error": "agreed_price, start_date, and end_date must be valid (dates as YYYY-MM-DD)."},
                status=status.HTTP_400_BAD_REQUEST,
            )

        if agreed_price < 0:
            return Response({"error": "agreed_price cannot be negative."}, status=status.HTTP_400_BAD_REQUEST)
        if end_date < start_date:
            return Response({"error": "end_date must be on or after start_date."}, status=status.HTTP_400_BAD_REQUEST)
        if Agreement.objects.filter(application=application).exists():
            return Response({"error": "An agreement already exists for this application."}, status=status.HTTP_400_BAD_REQUEST)

        work_schedule = (request.data.get("work_schedule") or "").strip()
        tasks = (request.data.get("tasks") or "").strip()
        special_terms = (request.data.get("special_terms") or "").strip()
        template = AgreementTemplate.objects.filter(is_active=True).first()

        with transaction.atomic():
            application.status = "accepted"
            application.save(update_fields=["status"])

            final_text = build_agreement_text(
                vacancy=application.vacancy,
                careseeker=request.user,
                caretaker_user=application.caretaker,
                agreed_price=agreed_price,
                start_date=start_date,
                end_date=end_date,
                work_schedule=work_schedule,
                tasks=tasks,
                special_terms=special_terms,
                template=template,
            )

            agreement = Agreement.objects.create(
                application=application,
                vacancy=application.vacancy,
                caretaker=profile,
                careseeker=request.user,
                template=template,
                final_text=final_text,
                agreed_price=agreed_price,
                start_date=start_date,
                end_date=end_date,
                work_schedule=work_schedule,
                tasks=tasks,
                special_terms=special_terms,
                agreement_status="pending",
            )

        from notifications.services import notify

        notify(
            application.caretaker,
            f'Your application for "{application.vacancy.title}" was accepted. '
            "An agreement is ready for you to review.",
        )

        return Response(
            {
                "message": "Application accepted & agreement created.",
                "agreement_id": str(agreement.agreement_id),
            },
            status=status.HTTP_200_OK,
        )


class RejectApplicationView(APIView):
    permission_classes = [IsAuthenticated]

    def post(self, request, pk):
        application = get_object_or_404(
            Application.objects.select_related("vacancy"),
            id=pk,
        )

        if application.vacancy.posted_by != request.user:
            return Response(
                {"error": "Not authorized."},
                status=status.HTTP_403_FORBIDDEN,
            )

        if application.status != "pending":
            return Response(
                {"error": "Application already processed."},
                status=status.HTTP_400_BAD_REQUEST,
            )

        application.status = "rejected"
        application.save(update_fields=["status"])

        from notifications.services import notify

        notify(
            application.caretaker,
            f'Your application for "{application.vacancy.title}" was declined.',
        )

        return Response(
            {"message": "Application rejected."},
            status=status.HTTP_200_OK,
        )


class DeleteApplicationView(generics.DestroyAPIView):
    serializer_class = ApplicationSerializer
    permission_classes = [IsAuthenticated]

    def get_queryset(self):
        return Application.objects.filter(caretaker=self.request.user)
