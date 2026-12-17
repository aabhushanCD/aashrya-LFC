from django.test import TestCase
from rest_framework.test import APIClient

from accounts.models import User
from agreement.models import AgreementTemplate


class AgreementTemplateApiTests(TestCase):
    def setUp(self):
        self.admin = User.objects.create_superuser(
            phone="9855555501",
            email="admin@templates.test",
            name="Template Admin",
            password="TestPass123!",
        )
        self.user = User.objects.create_user(
            phone="9855555502",
            email="user@templates.test",
            name="Template User",
            password="TestPass123!",
            role="careseeker",
        )
        self.admin_client = APIClient()
        self.admin_client.force_authenticate(user=self.admin)
        self.user_client = APIClient()
        self.user_client.force_authenticate(user=self.user)

    def test_admin_can_manage_templates(self):
        initial_active = AgreementTemplate.objects.create(
            title="Default template",
            body="Agreement between {careseeker_name} and {caretaker_name}",
            is_active=True,
        )

        listing = self.admin_client.get("/api/agreement/templates/")
        self.assertEqual(listing.status_code, 200)
        self.assertEqual(len(listing.data), 1)

        created = self.admin_client.post(
            "/api/agreement/templates/",
            {
                "title": "New template",
                "body": "Custom body for {vacancy_title}",
                "is_active": True,
            },
            format="json",
        )
        self.assertEqual(created.status_code, 201, created.data)
        template_id = created.data["template_id"]

        initial_active.refresh_from_db()
        self.assertFalse(initial_active.is_active)

        updated = self.admin_client.patch(
            f"/api/agreement/templates/{template_id}/",
            {"title": "Updated template"},
            format="json",
        )
        self.assertEqual(updated.status_code, 200)
        self.assertEqual(updated.data["title"], "Updated template")

        deleted = self.admin_client.delete(f"/api/agreement/templates/{template_id}/")
        self.assertEqual(deleted.status_code, 204)
        self.assertFalse(AgreementTemplate.objects.filter(template_id=template_id).exists())

    def test_non_admin_is_forbidden(self):
        template = AgreementTemplate.objects.create(title="Default", body="Body", is_active=True)

        self.assertEqual(
            self.user_client.get("/api/agreement/templates/").status_code,
            403,
        )
        self.assertEqual(
            self.user_client.post(
                "/api/agreement/templates/",
                {"title": "Nope", "body": "Body", "is_active": False},
                format="json",
            ).status_code,
            403,
        )
        self.assertEqual(
            self.user_client.patch(
                f"/api/agreement/templates/{template.template_id}/",
                {"title": "Nope"},
                format="json",
            ).status_code,
            403,
        )
        self.assertEqual(
            self.user_client.delete(f"/api/agreement/templates/{template.template_id}/").status_code,
            403,
        )
