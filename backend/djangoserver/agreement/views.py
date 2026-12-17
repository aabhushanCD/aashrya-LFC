from django.db import transaction
from django.db.models import Q
from django.shortcuts import get_object_or_404
from django.utils import timezone
from drf_spectacular.utils import extend_schema
from rest_framework import status
from rest_framework.permissions import IsAuthenticated
from rest_framework.response import Response
from rest_framework.views import APIView

from .models import Agreement, AgreementTemplate
from .serializers import (
    AgreementDetailSerializer,
    AgreementListSerializer,
    AgreementTemplateSerializer,
    TerminationSerializer,
)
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

    @extend_schema(operation_id="agreement_list", responses=AgreementListSerializer(many=True))
    def get(self, request):
        queryset = agreement_queryset()
        if not is_admin(request.user):
            queryset = queryset.filter(
                Q(careseeker=request.user) | Q(caretaker__user=request.user)
            ).distinct()
        return Response(AgreementListSerializer(queryset, many=True).data, status=200)


class AgreementDetailView(APIView):
    permission_classes = [IsAuthenticated]

    @extend_schema(responses=AgreementDetailSerializer)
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
        agreement.agreement_status = "awaiting_payment"
        agreement.accepted_at = timezone.now()
        agreement.save(update_fields=["caretaker_accepted", "agreement_status", "accepted_at"])

        from notifications.services import notify
        from payments.services import ensure_escrow

        ensure_escrow(agreement)
        notify(
            agreement.careseeker,
            f'{agreement.caretaker.user.name} accepted the agreement for '
            f'"{agreement.vacancy.title}". Fund the escrow to let work begin.',
        )
        return Response(
            {
                "message": "Agreement accepted. Waiting for the careseeker to fund escrow.",
                "agreement": AgreementDetailSerializer(agreement).data,
            },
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

        from notifications.services import notify

        notify(
            agreement.careseeker,
            f'{agreement.caretaker.user.name} requested completion for '
            f'"{agreement.vacancy.title}". Please confirm.',
        )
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

        from notifications.services import notify

        notify(
            agreement.caretaker.user,
            f'"{agreement.vacancy.title}" was marked completed. You can now leave a review.',
        )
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
        if agreement.agreement_status not in {
            "pending",
            "awaiting_payment",
            "active",
            "completion_requested",
        }:
            return Response({"error": "This agreement can no longer be terminated."}, status=status.HTTP_400_BAD_REQUEST)

        serializer = TerminationSerializer(data=request.data)
        serializer.is_valid(raise_exception=True)
        agreement.agreement_status = "terminated"
        agreement.terminated_at = timezone.now()
        agreement.termination_reason = serializer.validated_data["reason"]
        agreement.save(update_fields=["agreement_status", "terminated_at", "termination_reason"])

        from notifications.services import notify
        from payments.services import cancel_pending_escrow

        cancel_pending_escrow(agreement)
        other_participant = (
            agreement.careseeker
            if request.user.id == agreement.caretaker.user_id
            else agreement.caretaker.user
        )
        notify(
            other_participant,
            f'"{agreement.vacancy.title}" agreement was terminated: '
            f'{agreement.termination_reason}',
        )
        return Response(
            {"message": "Agreement terminated.", "agreement": AgreementDetailSerializer(agreement).data},
            status=200,
        )


class AgreementTemplateListCreateView(APIView):
    permission_classes = [IsAuthenticated]

    @extend_schema(operation_id="agreement_template_list", responses=AgreementTemplateSerializer(many=True))
    def get(self, request):
        if not is_admin(request.user):
            return Response({"error": "Forbidden"}, status=status.HTTP_403_FORBIDDEN)
        templates = AgreementTemplate.objects.all().order_by("-created_at")
        return Response(AgreementTemplateSerializer(templates, many=True).data, status=200)

    def post(self, request):
        if not is_admin(request.user):
            return Response({"error": "Forbidden"}, status=status.HTTP_403_FORBIDDEN)
        serializer = AgreementTemplateSerializer(data=request.data)
        serializer.is_valid(raise_exception=True)
        with transaction.atomic():
            if serializer.validated_data.get("is_active"):
                AgreementTemplate.objects.filter(is_active=True).update(is_active=False)
            template = serializer.save()
        return Response(AgreementTemplateSerializer(template).data, status=201)


class AgreementTemplateDetailView(APIView):
    permission_classes = [IsAuthenticated]

    @extend_schema(operation_id="agreement_template_retrieve", responses=AgreementTemplateSerializer)
    def get(self, request, template_id):
        if not is_admin(request.user):
            return Response({"error": "Forbidden"}, status=status.HTTP_403_FORBIDDEN)
        template = get_object_or_404(AgreementTemplate, template_id=template_id)
        return Response(AgreementTemplateSerializer(template).data, status=200)

    def patch(self, request, template_id):
        return self._update(request, template_id, partial=True)

    def put(self, request, template_id):
        return self._update(request, template_id, partial=False)

    def _update(self, request, template_id, partial):
        if not is_admin(request.user):
            return Response({"error": "Forbidden"}, status=status.HTTP_403_FORBIDDEN)
        template = get_object_or_404(AgreementTemplate, template_id=template_id)
        serializer = AgreementTemplateSerializer(template, data=request.data, partial=partial)
        serializer.is_valid(raise_exception=True)
        with transaction.atomic():
            if serializer.validated_data.get("is_active"):
                AgreementTemplate.objects.filter(is_active=True).exclude(
                    template_id=template.template_id
                ).update(is_active=False)
            template = serializer.save()
        return Response(AgreementTemplateSerializer(template).data, status=200)

    def delete(self, request, template_id):
        if not is_admin(request.user):
            return Response({"error": "Forbidden"}, status=status.HTTP_403_FORBIDDEN)
        template = get_object_or_404(AgreementTemplate, template_id=template_id)
        template.delete()
        return Response(status=status.HTTP_204_NO_CONTENT)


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
    @extend_schema(operation_id="agreement_accept_legacy")
    def post(self, request, agreement_id):
        return super().post(request, agreement_id)
