from django.db.models import Q
from django.shortcuts import get_object_or_404
from django.utils import timezone
from rest_framework import status
from rest_framework.permissions import IsAuthenticated
from rest_framework.response import Response
from rest_framework.views import APIView

from .models import Agreement
from .serializers import AgreementDetailSerializer, AgreementListSerializer, TerminationSerializer
from .services import build_agreement_text


def is_admin(user):
    return bool(user and (user.role == "admin" or user.is_staff))


def is_participant(user, agreement):
    return user.id in {agreement.careseeker_id, agreement.caretaker.user_id}


def agreement_queryset():
    return Agreement.objects.select_related(
        "application",
        "vacancy",
        "caretaker",
        "caretaker__user",
        "careseeker",
        "template",
    ).prefetch_related("disputes")


def get_agreement_for_user(request, agreement_id):
    agreement = get_object_or_404(agreement_queryset(), agreement_id=agreement_id)
    if not is_admin(request.user) and not is_participant(request.user, agreement):
        return None
    return agreement


class AgreementListView(APIView):
    permission_classes = [IsAuthenticated]

    def get(self, request):
        queryset = agreement_queryset()
        if not is_admin(request.user):
            queryset = queryset.filter(
                Q(careseeker=request.user) | Q(caretaker__user=request.user)
            ).distinct()
        return Response(AgreementListSerializer(queryset, many=True).data, status=200)


class AgreementDetailView(APIView):
    permission_classes = [IsAuthenticated]

    def get(self, request, agreement_id):
        agreement = get_agreement_for_user(request, agreement_id)
        if not agreement:
            return Response({"error": "Forbidden"}, status=status.HTTP_403_FORBIDDEN)
        return Response(AgreementDetailSerializer(agreement).data, status=200)


class AgreementAcceptView(APIView):
    permission_classes = [IsAuthenticated]

    def post(self, request, agreement_id):
        agreement = get_agreement_for_user(request, agreement_id)
        if not agreement:
            return Response({"error": "Forbidden"}, status=status.HTTP_403_FORBIDDEN)
        if agreement.caretaker.user_id != request.user.id:
            return Response({"error": "Only the caretaker can accept this agreement."}, status=status.HTTP_403_FORBIDDEN)
        if agreement.agreement_status != "pending":
            return Response({"error": "Only pending agreements can be accepted."}, status=status.HTTP_400_BAD_REQUEST)

        agreement.caretaker_accepted = True
        agreement.agreement_status = "active"
        agreement.accepted_at = timezone.now()
        agreement.save(update_fields=["caretaker_accepted", "agreement_status", "accepted_at"])
        return Response(
            {"message": "Agreement accepted. Work can begin.", "agreement": AgreementDetailSerializer(agreement).data},
            status=200,
        )


class AgreementRequestCompletionView(APIView):
    permission_classes = [IsAuthenticated]

    def post(self, request, agreement_id):
        agreement = get_agreement_for_user(request, agreement_id)
        if not agreement:
            return Response({"error": "Forbidden"}, status=status.HTTP_403_FORBIDDEN)
        if agreement.caretaker.user_id != request.user.id:
            return Response({"error": "Only the caretaker can request completion."}, status=status.HTTP_403_FORBIDDEN)
        if agreement.agreement_status != "active":
            return Response({"error": "Only active agreements can be marked for completion."}, status=status.HTTP_400_BAD_REQUEST)

        agreement.agreement_status = "completion_requested"
        agreement.completion_requested_at = timezone.now()
        agreement.save(update_fields=["agreement_status", "completion_requested_at"])
        return Response(
            {"message": "Completion requested. Waiting for careseeker confirmation.", "agreement": AgreementDetailSerializer(agreement).data},
            status=200,
        )


class AgreementConfirmCompletionView(APIView):
    permission_classes = [IsAuthenticated]

    def post(self, request, agreement_id):
        agreement = get_agreement_for_user(request, agreement_id)
        if not agreement:
            return Response({"error": "Forbidden"}, status=status.HTTP_403_FORBIDDEN)
        if agreement.careseeker_id != request.user.id:
            return Response({"error": "Only the careseeker can confirm completion."}, status=status.HTTP_403_FORBIDDEN)
        if agreement.agreement_status != "completion_requested":
            return Response({"error": "This agreement is not waiting for completion confirmation."}, status=status.HTTP_400_BAD_REQUEST)

        agreement.agreement_status = "completed"
        agreement.completed_at = timezone.now()
        agreement.save(update_fields=["agreement_status", "completed_at"])
        return Response(
            {"message": "Agreement completed.", "agreement": AgreementDetailSerializer(agreement).data},
            status=200,
        )


class AgreementTerminateView(APIView):
    permission_classes = [IsAuthenticated]

    def post(self, request, agreement_id):
        agreement = get_agreement_for_user(request, agreement_id)
        if not agreement:
            return Response({"error": "Forbidden"}, status=status.HTTP_403_FORBIDDEN)
        if not is_participant(request.user, agreement):
            return Response({"error": "Only agreement participants can terminate it."}, status=status.HTTP_403_FORBIDDEN)
        if agreement.agreement_status not in {"pending", "active", "completion_requested"}:
            return Response({"error": "This agreement can no longer be terminated."}, status=status.HTTP_400_BAD_REQUEST)

        serializer = TerminationSerializer(data=request.data)
        serializer.is_valid(raise_exception=True)
        agreement.agreement_status = "terminated"
        agreement.terminated_at = timezone.now()
        agreement.termination_reason = serializer.validated_data["reason"]
        agreement.save(update_fields=["agreement_status", "terminated_at", "termination_reason"])
        return Response(
            {"message": "Agreement terminated.", "agreement": AgreementDetailSerializer(agreement).data},
            status=200,
        )


# Legacy endpoints retained for compatibility with existing routes/docs.
class AgreementListViewLegacy(AgreementListView):
    pass


class GenerateAgreementView(APIView):
    permission_classes = [IsAuthenticated]

    def post(self, request):
        return Response(
            {"error": "Agreements are generated when a careseeker accepts an application."},
            status=status.HTTP_410_GONE,
        )


class AcceptAgreementView(AgreementAcceptView):
    def post(self, request, agreement_id):
        return super().post(request, agreement_id)
