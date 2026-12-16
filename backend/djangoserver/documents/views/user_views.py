from django.db import IntegrityError
from rest_framework.views import APIView
from rest_framework.response import Response
from rest_framework.permissions import IsAuthenticated
from rest_framework.parsers import MultiPartParser, FormParser
from rest_framework import status
from ..models import Document
from utils.cloudinaryService import (upload_file, delete_file, extract_public_id)

MAX_DOCUMENT_SIZE = 10 * 1024 * 1024
ALLOWED_DOCUMENT_TYPES = {"application/pdf", "image/jpeg", "image/png"}


class MyDocumentsView(APIView):
    permission_classes = [IsAuthenticated]

    def get(self, request):
        documents = Document.objects.filter(user=request.user).order_by("-uploaded_at")
        return Response(
            {
                "count": documents.count(),
                "documents": [
                    {
                        "document_id": str(doc.document_id),
                        "document_type": doc.document_type,
                        "document_type_label": doc.get_document_type_display(),
                        "file_url": doc.file_url,
                        "status": doc.status,
                        "uploaded_at": doc.uploaded_at,
                        "rejection_reason": doc.rejection_reason or None,
                    }
                    for doc in documents
                ],
            },
            status=status.HTTP_200_OK,
        )


class UploadDocumentView(APIView):
    permission_classes = [IsAuthenticated]
    parser_classes = [MultiPartParser, FormParser]

    def post(self, request):
        document_type = request.data.get("document_type")
        file = request.FILES.get("file")
        #  validations
        if not document_type:
            return Response(
                {"error": "document_type is required"},
                status=status.HTTP_400_BAD_REQUEST
            )

        if document_type not in dict(Document.DOCUMENT_TYPES):
            return Response(
                {"error": "Invalid document_type"},
                status=status.HTTP_400_BAD_REQUEST
            )

        if not file:
            return Response(
                {"error": "file is required"},
                status=status.HTTP_400_BAD_REQUEST
            )

        if file.size > MAX_DOCUMENT_SIZE:
            return Response(
                {"error": "File must be 10 MB or smaller"},
                status=status.HTTP_400_BAD_REQUEST
            )

        if file.content_type not in ALLOWED_DOCUMENT_TYPES:
            return Response(
                {"error": "Only PDF, JPG, and PNG files are supported"},
                status=status.HTTP_400_BAD_REQUEST
            )

        if Document.objects.filter(user=request.user, document_type=document_type).exists():
            return Response(
                {"error": "You already uploaded this document type. Re-upload it instead."},
                status=status.HTTP_400_BAD_REQUEST
            )

        try:
            #  upload to Cloudinary
            upload = upload_file(
                file=file,
                folder="documents",
                resource_type="raw"
            )

            document = Document.objects.create(
                user=request.user,
                document_type=document_type,
                file_url=upload["url"]
            )

            return Response(
                {
                    "success": True,
                    "message": "Document uploaded successfully",
                    "document": {
                        "document_id": document.document_id,
                        "document_type": document.document_type,
                        "file_url": document.file_url,
                        "status": document.status
                    }
                },
                status=status.HTTP_201_CREATED
            )

        except IntegrityError:
            return Response(
                {"error": "You already uploaded this document type. Re-upload it instead."},
                status=status.HTTP_400_BAD_REQUEST
            )
        except Exception as e:
            return Response(
                {"error": str(e)},
                status=status.HTTP_500_INTERNAL_SERVER_ERROR
            )


class ReuploadDocumentView(APIView):
    permission_classes = [IsAuthenticated]
    parser_classes = [MultiPartParser, FormParser]

    def put(self, request):
        document_type = request.data.get("document_type")
        file = request.FILES.get("file")

        # -------- Validations --------
        if not document_type:
            return Response(
                {"error": "document_type is required"},
                status=status.HTTP_400_BAD_REQUEST
            )

        if document_type not in dict(Document.DOCUMENT_TYPES):
            return Response(
                {"error": "Invalid document_type"},
                status=status.HTTP_400_BAD_REQUEST
            )

        if not file:
            return Response(
                {"error": "file is required"},
                status=status.HTTP_400_BAD_REQUEST
            )

        if file.size > MAX_DOCUMENT_SIZE:
            return Response(
                {"error": "File must be 10 MB or smaller"},
                status=status.HTTP_400_BAD_REQUEST
            )

        if file.content_type not in ALLOWED_DOCUMENT_TYPES:
            return Response(
                {"error": "Only PDF, JPG, and PNG files are supported"},
                status=status.HTTP_400_BAD_REQUEST
            )

        try:
            document = Document.objects.get(
                user=request.user,
                document_type=document_type
            )
        except Document.DoesNotExist:
            return Response(
                {"error": "Document does not exist. Upload first."},
                status=status.HTTP_404_NOT_FOUND
            )

        try:
            # -------- Delete old file --------
            old_public_id = extract_public_id(document.file_url)
            if old_public_id:
                delete_file(old_public_id, resource_type="raw")

            # -------- Upload new file --------
            upload = upload_file(
                file=file,
                folder="documents",
                resource_type="raw"
            )

            # -------- Update document --------
            document.file_url = upload["url"]
            document.status = "pending"
            document.reviewed_at = None
            document.reviewed_by = None
            document.rejection_reason = ""
            document.save()

            return Response(
                {
                    "success": True,
                    "message": "Document reuploaded successfully",
                    "document": {
                        "document_id": document.document_id,
                        "document_type": document.document_type,
                        "file_url": document.file_url,
                        "status": document.status
                    }
                },
                status=status.HTTP_200_OK
            )

        except Exception as e:
            return Response(
                {"error": str(e)},
                status=status.HTTP_500_INTERNAL_SERVER_ERROR
            )


class DeleteDocumentView(APIView):
    permission_classes = [IsAuthenticated]

    def delete(self, request, document_id):
        try:
            document = Document.objects.get(
                document_id=document_id,
                user=request.user  #  user can delete only own document
            )
        except Document.DoesNotExist:
            return Response(
                {"error": "Document not found"},
                status=status.HTTP_404_NOT_FOUND
            )

        try:
            public_id = extract_public_id(document.file_url)

            if public_id:
                delete_file(public_id, resource_type="raw")

            document.delete()

            return Response(
                {
                    "success": True,
                    "message": "Document deleted successfully"
                },
                status=status.HTTP_200_OK
            )

        except Exception as e:
            return Response(
                {"error": str(e)},
                status=status.HTTP_500_INTERNAL_SERVER_ERROR
            )

