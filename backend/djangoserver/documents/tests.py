from unittest.mock import patch

from django.core.files.uploadedfile import SimpleUploadedFile
from django.test import TestCase
from rest_framework.test import APIClient

from accounts.models import User
from caretakers.models import UserProfile
from documents.models import Document


class DocumentApiTests(TestCase):
    def setUp(self):
        self.caretaker = User.objects.create_user(
            phone="9900000041",
            email="caretaker@documents.test",
            name="Document Caretaker",
            password="TestPass123!",
            role="caretaker",
        )
        self.admin = User.objects.create_superuser(
            phone="9900000042",
            email="admin@documents.test",
            name="Document Admin",
            password="TestPass123!",
        )
        self.caretaker_client = APIClient()
        self.caretaker_client.force_authenticate(user=self.caretaker)
        self.admin_client = APIClient()
        self.admin_client.force_authenticate(user=self.admin)

    def pdf_file(self, name="id.pdf"):
        return SimpleUploadedFile(name, b"%PDF-1.4 fake", content_type="application/pdf")

    @patch("documents.views.user_views.extract_public_id", return_value="documents/id")
    @patch("documents.views.user_views.delete_file")
    @patch("documents.views.user_views.upload_file")
    def test_upload_reupload_and_delete_document(self, mock_upload, mock_delete_file, mock_extract):
        mock_upload.return_value = {
            "url": "https://res.cloudinary.com/demo/raw/upload/id.pdf",
            "public_id": "documents/id",
            "resource_type": "raw",
        }
        uploaded = self.caretaker_client.post(
            "/api/document/upload/",
            {"document_type": "id_proof", "file": self.pdf_file()},
            format="multipart",
        )
        self.assertEqual(uploaded.status_code, 201, uploaded.data)
        document = Document.objects.get(user=self.caretaker)
        self.assertEqual(document.status, "pending")

        listing = self.caretaker_client.get("/api/document/my/")
        self.assertEqual(listing.status_code, 200)
        self.assertEqual(listing.data["count"], 1)

        mock_upload.return_value = {
            "url": "https://res.cloudinary.com/demo/raw/upload/id2.pdf",
            "public_id": "documents/id2",
            "resource_type": "raw",
        }
        reuploaded = self.caretaker_client.put(
            "/api/document/reupload/",
            {"document_type": "id_proof", "file": self.pdf_file("id2.pdf")},
            format="multipart",
        )
        self.assertEqual(reuploaded.status_code, 200, reuploaded.data)
        document.refresh_from_db()
        self.assertEqual(document.status, "pending")
        mock_delete_file.assert_called_once()

        deleted = self.caretaker_client.delete(
            f"/api/document/delete/{document.document_id}/"
        )
        self.assertEqual(deleted.status_code, 200)
        self.assertFalse(Document.objects.filter(document_id=document.document_id).exists())

    def test_upload_validation(self):
        missing_type = self.caretaker_client.post(
            "/api/document/upload/",
            {"file": self.pdf_file()},
            format="multipart",
        )
        self.assertEqual(missing_type.status_code, 400)

        invalid_type = self.caretaker_client.post(
            "/api/document/upload/",
            {
                "document_type": "not_a_type",
                "file": self.pdf_file(),
            },
            format="multipart",
        )
        self.assertEqual(invalid_type.status_code, 400)

    @patch("documents.views.user_views.extract_public_id", return_value="documents/id")
    @patch("documents.views.user_views.delete_file")
    @patch("documents.views.user_views.upload_file")
    def test_admin_review_propagates_verification(self, mock_upload, mock_delete_file, mock_extract):
        mock_upload.return_value = {
            "url": "https://res.cloudinary.com/demo/raw/upload/id.pdf",
            "public_id": "documents/id",
            "resource_type": "raw",
        }
        uploaded = self.caretaker_client.post(
            "/api/document/upload/",
            {"document_type": "id_proof", "file": self.pdf_file()},
            format="multipart",
        )
        document_id = uploaded.data["document"]["document_id"]

        pending = self.admin_client.get("/api/document/admin/documents/pending/")
        self.assertEqual(pending.status_code, 200)
        self.assertEqual(pending.data["count"], 1)

        forbidden = self.caretaker_client.patch(
            f"/api/document/admin/documents/{document_id}/verify/",
            {"status": "approved"},
            format="json",
        )
        self.assertEqual(forbidden.status_code, 403)

        invalid = self.admin_client.patch(
            f"/api/document/admin/documents/{document_id}/verify/",
            {"status": "bogus"},
            format="json",
        )
        self.assertEqual(invalid.status_code, 400)

        approved = self.admin_client.patch(
            f"/api/document/admin/documents/{document_id}/verify/",
            {"status": "approved"},
            format="json",
        )
        self.assertEqual(approved.status_code, 200, approved.data)
        self.caretaker.refresh_from_db()
        self.assertTrue(self.caretaker.is_verified)
        profile = UserProfile.objects.get(user=self.caretaker)
        self.assertEqual(profile.verification_status, "verified")
        document = Document.objects.get(document_id=document_id)
        self.assertEqual(document.reviewed_by_id, self.admin.id)
        self.assertIsNotNone(document.reviewed_at)
