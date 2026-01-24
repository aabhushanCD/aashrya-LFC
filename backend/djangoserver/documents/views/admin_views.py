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
        document.save()

        return Response({
            "success": True,
            "document_id": document.document_id,
            "status": document.status
        })
        
        
        
        
class AdminPendingDocumentsView(APIView):
    authentication_classes = [CookieJWTAuthentication]
    permission_classes = [IsAuthenticated, IsAdminUserOnly]

    def get(self, request):
        documents = Document.objects.filter(status="pending")

        data = [
            {
                "document_id": doc.document_id,
                "user": doc.user.id,
                "role":doc.user.role,
                "document_type": doc.document_type,
                "file_url": doc.file_url,
                "uploaded_at": doc.uploaded_at,
                "status":doc.status,
            }
            for doc in documents
        ]

        return Response({"documents": data})