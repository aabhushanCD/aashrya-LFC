from django.db import transaction
from django.db.models import Q
from django.shortcuts import get_object_or_404
from django.utils import timezone
from drf_spectacular.utils import extend_schema
from rest_framework import status
from rest_framework.permissions import IsAuthenticated
from rest_framework.response import Response
from rest_framework.views import APIView

from accounts.models import AdminActionLog
from agreement.models import Agreement

from .models import Dispute
from .serializers import (
    DisputeAdminUpdateSerializer,
    DisputeCreateSerializer,
    DisputeSerializer,
    DisputeUpdateSerializer,
)


def is_admin(user):
    return bool(
        user
        and user.is_authenticated
        and (getattr(user, 'role', None) == 'admin' or user.is_staff)
    )


def is_agreement_participant(user, agreement):
    return user.id in {
        agreement.careseeker_id,
        agreement.caretaker.user_id,
    }


def is_dispute_participant(user, dispute):
    return is_agreement_participant(user, dispute.agreement)


def with_relations(queryset):
    return queryset.select_related(
        'agreement',
        'agreement__vacancy',
        'agreement__careseeker',
        'agreement__caretaker',
        'agreement__caretaker__user',
        'opened_by',
        'resolved_by',
    )


class DisputeListCreateView(APIView):
    permission_classes = [IsAuthenticated]

    @extend_schema(operation_id="dispute_list", responses=DisputeSerializer(many=True))
    def get(self, request):
        if is_admin(request.user):
            queryset = Dispute.objects.all()
        else:
            queryset = Dispute.objects.filter(
                Q(agreement__careseeker=request.user)
                | Q(agreement__caretaker__user=request.user)
            ).distinct()

        status_filter = request.query_params.get('status')
        category = request.query_params.get('category')
        priority = request.query_params.get('priority')
        agreement_id = request.query_params.get('agreement')

        if status_filter:
            queryset = queryset.filter(status=status_filter)
        if category:
            queryset = queryset.filter(category=category)
        if priority:
            queryset = queryset.filter(priority=priority)
        if agreement_id:
            queryset = queryset.filter(agreement_id=agreement_id)

        serializer = DisputeSerializer(
            with_relations(queryset).order_by('-created_at'),
            many=True,
        )
        return Response(serializer.data, status=status.HTTP_200_OK)

    def post(self, request):
        serializer = DisputeCreateSerializer(data=request.data)
        serializer.is_valid(raise_exception=True)

        agreement = get_object_or_404(
            Agreement.objects.select_related('caretaker', 'careseeker', 'vacancy'),
            agreement_id=serializer.validated_data['agreement_id'],
        )

        if not is_agreement_participant(request.user, agreement):
            return Response(
                {'error': 'You can only raise a dispute on your own agreements.'},
                status=status.HTTP_403_FORBIDDEN,
            )

        if agreement.agreement_status not in {'active', 'completion_requested', 'completed', 'terminated'}:
            return Response(
                {'error': 'The caretaker must accept the agreement before a dispute can be raised.'},
                status=status.HTTP_400_BAD_REQUEST,
            )

        active_exists = Dispute.objects.filter(
            agreement=agreement,
            opened_by=request.user,
            status__in=['open', 'under_review'],
        ).exists()
        if active_exists:
            return Response(
                {'error': 'You already have an active dispute for this agreement.'},
                status=status.HTTP_400_BAD_REQUEST,
            )

        dispute = Dispute.objects.create(
            agreement=agreement,
            opened_by=request.user,
            category=serializer.validated_data['category'],
            priority=serializer.validated_data['priority'],
            issue_description=serializer.validated_data['issue_description'],
        )

        from notifications.services import notify, notify_admins

        notify_admins(
            f"New {dispute.get_priority_display().lower()}-priority dispute on "
            f"'{agreement.vacancy.title}' raised by {request.user.name}."
        )
        other_participant = (
            agreement.careseeker
            if request.user.id == agreement.caretaker.user_id
            else agreement.caretaker.user
        )
        notify(
            other_participant,
            f"A dispute was raised on '{agreement.vacancy.title}' by {request.user.name}.",
        )

        from payments.services import mark_escrow_disputed

        mark_escrow_disputed(agreement)

        dispute = with_relations(Dispute.objects.filter(pk=dispute.pk)).get()
        return Response(DisputeSerializer(dispute).data, status=status.HTTP_201_CREATED)


class DisputeDetailView(APIView):
    permission_classes = [IsAuthenticated]

    def get_object(self, request, dispute_id):
        return get_object_or_404(
            with_relations(Dispute.objects.all()),
            dispute_id=dispute_id,
        )

    @extend_schema(operation_id="dispute_retrieve", responses=DisputeSerializer)
    def get(self, request, dispute_id):
        dispute = self.get_object(request, dispute_id)
        if not is_admin(request.user) and not is_dispute_participant(request.user, dispute):
            return Response({'error': 'Forbidden'}, status=status.HTTP_403_FORBIDDEN)
        return Response(DisputeSerializer(dispute).data, status=status.HTTP_200_OK)

    def patch(self, request, dispute_id):
        dispute = self.get_object(request, dispute_id)
        if dispute.opened_by_id != request.user.id:
            return Response(
                {'error': 'Only the person who raised the dispute can edit it.'},
                status=status.HTTP_403_FORBIDDEN,
            )
        if dispute.status != 'open':
            return Response(
                {'error': 'This dispute can no longer be edited.'},
                status=status.HTTP_400_BAD_REQUEST,
            )

        serializer = DisputeUpdateSerializer(dispute, data=request.data, partial=True)
        serializer.is_valid(raise_exception=True)
        serializer.save()
        dispute.refresh_from_db()
        return Response(DisputeSerializer(dispute).data, status=status.HTTP_200_OK)


class DisputeWithdrawView(APIView):
    permission_classes = [IsAuthenticated]

    def post(self, request, dispute_id):
        dispute = get_object_or_404(with_relations(Dispute.objects.all()), dispute_id=dispute_id)
        if dispute.opened_by_id != request.user.id:
            return Response(
                {'error': 'Only the person who raised the dispute can withdraw it.'},
                status=status.HTTP_403_FORBIDDEN,
            )
        if dispute.status != 'open':
            return Response(
                {'error': 'Only open disputes can be withdrawn.'},
                status=status.HTTP_400_BAD_REQUEST,
            )

        dispute.status = 'closed'
        dispute.resolution = 'Withdrawn by reporter.'
        dispute.resolved_by = request.user
        dispute.resolved_at = timezone.now()
        dispute.save(update_fields=['status', 'resolution', 'resolved_by', 'resolved_at', 'updated_at'])

        from notifications.services import notify

        agreement = dispute.agreement
        other_participant = (
            agreement.careseeker
            if request.user.id == agreement.caretaker.user_id
            else agreement.caretaker.user
        )
        notify(
            other_participant,
            f"The dispute on '{agreement.vacancy.title}' was withdrawn by {request.user.name}.",
        )

        from payments.services import restore_escrow_held_if_clear

        restore_escrow_held_if_clear(agreement)
        return Response(DisputeSerializer(dispute).data, status=status.HTTP_200_OK)


class DisputeAdminUpdateView(APIView):
    permission_classes = [IsAuthenticated]

    @transaction.atomic
    def patch(self, request, dispute_id):
        if not is_admin(request.user):
            return Response({'error': 'Admin only.'}, status=status.HTTP_403_FORBIDDEN)

        dispute = get_object_or_404(with_relations(Dispute.objects.all()), dispute_id=dispute_id)
        if dispute.status in {'resolved', 'closed'}:
            return Response(
                {'error': 'This dispute is already finalised.'},
                status=status.HTTP_400_BAD_REQUEST,
            )

        serializer = DisputeAdminUpdateSerializer(data=request.data)
        serializer.is_valid(raise_exception=True)
        target_status = serializer.validated_data['status']
        resolution = serializer.validated_data.get('resolution', '')

        if dispute.status == 'open' and target_status == 'open':
            return Response({'error': 'Invalid status transition.'}, status=status.HTTP_400_BAD_REQUEST)
        if dispute.status == 'under_review' and target_status == 'under_review':
            return Response(
                {'error': 'This dispute is already under review.'},
                status=status.HTTP_400_BAD_REQUEST,
            )

        dispute.status = target_status
        if resolution:
            dispute.resolution = resolution
        if target_status in {'resolved', 'closed'}:
            dispute.resolved_by = request.user
            dispute.resolved_at = timezone.now()
            AdminActionLog.objects.create(
                admin=request.user,
                action_type='dispute_resolve',
                target_entity=str(dispute.dispute_id),
            )
        dispute.save()

        from notifications.services import notify_many

        agreement = dispute.agreement
        message = (
            f"Dispute on '{agreement.vacancy.title}' is now "
            f"{dispute.get_status_display().lower()}."
        )
        if resolution:
            message = f"{message} Resolution: {resolution}"
        notify_many([agreement.careseeker, agreement.caretaker.user], message)

        from payments.services import restore_escrow_held_if_clear

        restore_escrow_held_if_clear(agreement)
        return Response(DisputeSerializer(dispute).data, status=status.HTTP_200_OK)
