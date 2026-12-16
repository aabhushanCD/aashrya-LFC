from django.utils import timezone
from rest_framework.views import APIView
from rest_framework.response import Response

from rest_framework import status
from ..models import Document
from ..permissions import IsAdminUserOnly
from django.shortcuts import get_object_or_404

from rest_framework.permissions import IsAuthenticated
from ..authentication import CookieJWTAuthentication

class AdminVerifyDocumentView(APIView):
    authentication_classes = [CookieJWTAuthentication]
    permission_classes = [IsAuthenticated, IsAdminUserOnly]

    def patch(self, request, document_id):
        """
        status: approved | rejected
        """
       
        document = get_object_or_404(Document, document_id=document_id)

        new_status = request.data.get("status")

        if new_status not in ["approved", "rejected"]:
            return Response(
                {"error": "Invalid status. Use 'approved' or 'rejected'"},
                status=status.HTTP_400_BAD_REQUEST
            )

        document.status = new_status
        document.reviewed_at = timezone.now()
        document.reviewed_by = request.user
        if new_status == "rejected":
            document.rejection_reason = (request.data.get("rejection_reason") or "").strip()
        else:
            document.rejection_reason = ""
        document.save()

        from caretakers.models import UserProfile

        profile, _ = UserProfile.objects.get_or_create(
            user=document.user,
            defaults={"hourly_rate": 0},
        )
        if new_status == "approved":
            document.user.is_verified = True
            document.user.save(update_fields=["is_verified"])
            profile.verification_status = "verified"
            profile.save(update_fields=["verification_status"])
        elif not Document.objects.filter(
            user=document.user,
            status="approved",
        ).exists():
            document.user.is_verified = False
            document.user.save(update_fields=["is_verified"])
            profile.verification_status = "rejected"
            profile.save(update_fields=["verification_status"])

        return Response({
            "success": True,
            "document_id": document.document_id,
            "status": document.status
        })
        
        
        
        
# class AdminPendingDocumentsView(APIView):
#     authentication_classes = [CookieJWTAuthentication]
#     permission_classes = [IsAuthenticated, IsAdminUserOnly]

#     def get(self, request):
#         documents = Document.objects.filter(status="pending")

#         data = [
#             {
#                 "document_id": doc.document_id,
#                 "user": doc.user.id,
#                 "name":doc.user.name,
#                 "role":doc.user.role,
#                 "document_type": doc.document_type,
#                 "file_url": doc.file_url,
#                 "uploaded_at": doc.uploaded_at,
#                 "status":doc.status,
#             }
#             for doc in documents
#         ]

#         return Response({"documents": data})



class AdminPendingDocumentsView(APIView):
    authentication_classes = [CookieJWTAuthentication]
    permission_classes = [IsAuthenticated, IsAdminUserOnly]

    def get(self, request):
        documents = Document.objects.select_related("user").filter(status="pending")

        data = []
        for doc in documents:
            data.append({
                "document": {
                    "id": str(doc.document_id),
                    "type": {
                        "value": doc.document_type,
                        "label": doc.get_document_type_display(),
                    },
                    "file_url": doc.file_url,
                    "status": doc.status,
                    "uploaded_at": doc.uploaded_at,
                },
                "user": {
                    "id": doc.user.id,
                    "name": doc.user.name,
                    "email": doc.user.email,
                    "phone": doc.user.phone,
                    "role": doc.user.role,
                    "account_status": doc.user.status,
                    "is_verified": doc.user.is_verified,
                    "joined_at": doc.user.created_at,
                },
                "review": {
                    "reviewed_at": doc.reviewed_at,
                    "reviewed_by": doc.reviewed_by.name if doc.reviewed_by else None,
                    "rejection_reason": doc.rejection_reason or None,
                },
                "actions": {
                    "can_approve": True,
                    "can_reject": True,
                    "can_view": True,
                }
            })

        return Response({
            "count": len(data),
            "documents": data
        })
