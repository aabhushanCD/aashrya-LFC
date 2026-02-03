import json
from django.http import JsonResponse
from django.views.decorators.csrf import csrf_exempt
from django.contrib.auth.decorators import login_required
from django.shortcuts import get_object_or_404
from .models import Dispute
from agreement.models import Agreement

# Ownership Check
def is_owner(user, dispute):
    return (
        dispute.agreement.caretaker == user or
        dispute.agreement.careseeker == user
    )

# CREATE Dispute (Caretaker / Careseeker)
@csrf_exempt
@login_required
def create_dispute(request):
    if request.method != 'POST':
        return JsonResponse({'error': 'POST required'}, status=405)

    data = json.loads(request.body)

    agreement = get_object_or_404(Agreement, id=data.get('agreement_id'))

    if request.user not in [agreement.caretaker, agreement.careseeker]:
        return JsonResponse({'error': 'Unauthorized'}, status=403)

    dispute = Dispute.objects.create(
        agreement=agreement,
        issue_description=data.get('issue_description')
    )

    return JsonResponse({
        'message': 'Dispute created',
        'dispute_id': str(dispute.dispute_id)
    }, status=201)


# LIST Disputes
@login_required
def list_disputes(request):
    if request.user.is_staff:
        disputes = Dispute.objects.all()
    else:
        disputes = Dispute.objects.filter(
            agreement__caretaker=request.user
        ) | Dispute.objects.filter(
            agreement__careseeker=request.user
        )

    data = [
        {
            'dispute_id': str(d.dispute_id),
            'agreement_id': d.agreement.id,
            'status': d.status,
            'issue_description': d.issue_description,
            'resolution': d.resolution
        }
        for d in disputes
    ]

    return JsonResponse(data, safe=False)


#GET Dispute Detail
@login_required
def dispute_detail(request, dispute_id):
    dispute = get_object_or_404(Dispute, dispute_id=dispute_id)

    if not request.user.is_staff and not is_owner(request.user, dispute):
        return JsonResponse({'error': 'Forbidden'}, status=403)

    return JsonResponse({
        'dispute_id': str(dispute.dispute_id),
        'agreement_id': dispute.agreement.id,
        'status': dispute.status,
        'issue_description': dispute.issue_description,
        'resolution': dispute.resolution
    })


#UPDATE Dispute (Owner Only)
@csrf_exempt
@login_required
def update_dispute(request, dispute_id):
    if request.method != 'PUT':
        return JsonResponse({'error': 'PUT required'}, status=405)

    dispute = get_object_or_404(Dispute, dispute_id=dispute_id)

    if not is_owner(request.user, dispute):
        return JsonResponse({'error': 'Forbidden'}, status=403)

    data = json.loads(request.body)
    dispute.issue_description = data.get('issue_description', dispute.issue_description)
    dispute.save()

    return JsonResponse({'message': 'Dispute updated'})


# DELETE Dispute (Owner Only)
@csrf_exempt
@login_required
def delete_dispute(request, dispute_id):
    if request.method != 'DELETE':
        return JsonResponse({'error': 'DELETE required'}, status=405)

    dispute = get_object_or_404(Dispute, dispute_id=dispute_id)

    if not is_owner(request.user, dispute):
        return JsonResponse({'error': 'Forbidden'}, status=403)

    dispute.delete()
    return JsonResponse({'message': 'Dispute deleted'})


# ADMIN: Update Status & Resolution
@csrf_exempt
@login_required
def admin_update_dispute(request, dispute_id):
    if not request.user.is_staff:
        return JsonResponse({'error': 'Admin only'}, status=403)

    if request.method != 'PATCH':
        return JsonResponse({'error': 'PATCH required'}, status=405)

    dispute = get_object_or_404(Dispute, dispute_id=dispute_id)
    data = json.loads(request.body)

    dispute.status = data.get('status', dispute.status)
    dispute.resolution = data.get('resolution', dispute.resolution)
    dispute.save()

    return JsonResponse({'message': 'Dispute updated by admin'})




