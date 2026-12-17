from django.test import TestCase
from rest_framework.test import APIClient

from accounts.models import AdminActionLog, User
from agreement.models import Agreement
from caretakers.models import UserProfile
from disputes.models import Dispute
from payments.models import EscrowTransaction
from vacancy.models import Vacancy


class DisputeApiTests(TestCase):
    def setUp(self):
        self.careseeker = User.objects.create_user(
            phone="9913000001",
            email="seeker@disputes.test",
            name="Dispute Seeker",
            password="TestPass123!",
            role="careseeker",
        )
        self.caretaker = User.objects.create_user(
            phone="9913000002",
            email="caretaker@disputes.test",
            name="Dispute Caretaker",
            password="TestPass123!",
            role="caretaker",
        )
        self.outsider = User.objects.create_user(
            phone="9913000003",
            email="outsider@disputes.test",
            name="Dispute Outsider",
            password="TestPass123!",
            role="careseeker",
        )
        self.admin = User.objects.create_superuser(
            phone="9913000004",
            email="admin@disputes.test",
            name="Dispute Admin",
            password="TestPass123!",
        )
        self.profile = UserProfile.objects.create(user=self.caretaker, hourly_rate=0)
        self.vacancy = Vacancy.objects.create(
            title="Dispute care role",
            description="Role for dispute tests.",
            location="Kathmandu",
            salary=15000,
            posted_by=self.careseeker,
        )
        self.agreement = Agreement.objects.create(
            vacancy=self.vacancy,
            caretaker=self.profile,
            careseeker=self.careseeker,
            final_text="Text",
            agreed_price=15000,
            agreement_status="active",
        )
        self.escrow = EscrowTransaction.objects.create(
            agreement=self.agreement,
            total_amount=15000,
            platform_fee=0,
            escrow_status="held",
        )
        self.seeker_client = APIClient()
        self.seeker_client.force_authenticate(user=self.careseeker)
        self.caretaker_client = APIClient()
        self.caretaker_client.force_authenticate(user=self.caretaker)
        self.outsider_client = APIClient()
        self.outsider_client.force_authenticate(user=self.outsider)
        self.admin_client = APIClient()
        self.admin_client.force_authenticate(user=self.admin)

    def test_dispute_ownership_escrow_sync_and_withdraw(self):
        created = self.caretaker_client.post(
            "/api/disputes/",
            {
                "agreement_id": str(self.agreement.agreement_id),
                "category": "schedule",
                "priority": "medium",
                "issue_description": "Schedule hours differ from the agreement.",
            },
            format="json",
        )
        self.assertEqual(created.status_code, 201, created.data)
        dispute_id = created.data["dispute_id"]
        self.escrow.refresh_from_db()
        self.assertEqual(self.escrow.escrow_status, "disputed")

        outsider_get = self.outsider_client.get(f"/api/disputes/{dispute_id}/")
        self.assertEqual(outsider_get.status_code, 403)
        outsider_patch = self.outsider_client.patch(
            f"/api/disputes/{dispute_id}/",
            {"issue_description": "Not mine."},
            format="json",
        )
        self.assertEqual(outsider_patch.status_code, 403)
        outsider_withdraw = self.outsider_client.post(
            f"/api/disputes/{dispute_id}/withdraw/"
        )
        self.assertEqual(outsider_withdraw.status_code, 403)

        owner_patch = self.caretaker_client.patch(
            f"/api/disputes/{dispute_id}/",
            {"issue_description": "Updated schedule details."},
            format="json",
        )
        self.assertEqual(owner_patch.status_code, 200)

        withdrawn = self.caretaker_client.post(f"/api/disputes/{dispute_id}/withdraw/")
        self.assertEqual(withdrawn.status_code, 200)
        self.assertEqual(Dispute.objects.get(dispute_id=dispute_id).status, "closed")
        self.escrow.refresh_from_db()
        self.assertEqual(self.escrow.escrow_status, "held")

    def test_admin_transitions_are_protected_and_audited(self):
        created = self.seeker_client.post(
            "/api/disputes/",
            {
                "agreement_id": str(self.agreement.agreement_id),
                "category": "payment",
                "priority": "high",
                "issue_description": "Payment amount mismatch.",
            },
            format="json",
        )
        dispute_id = created.data["dispute_id"]

        participant_admin_attempt = self.seeker_client.patch(
            f"/api/disputes/{dispute_id}/admin/",
            {"status": "under_review"},
            format="json",
        )
        self.assertEqual(participant_admin_attempt.status_code, 403)

        same_status = self.admin_client.patch(
            f"/api/disputes/{dispute_id}/admin/",
            {"status": "open"},
            format="json",
        )
        self.assertEqual(same_status.status_code, 400)

        under_review = self.admin_client.patch(
            f"/api/disputes/{dispute_id}/admin/",
            {"status": "under_review"},
            format="json",
        )
        self.assertEqual(under_review.status_code, 200)

        edit_after_review = self.seeker_client.patch(
            f"/api/disputes/{dispute_id}/",
            {"issue_description": "Cannot edit now."},
            format="json",
        )
        self.assertEqual(edit_after_review.status_code, 400)

        resolved = self.admin_client.patch(
            f"/api/disputes/{dispute_id}/admin/",
            {"status": "resolved", "resolution": "Refund processed."},
            format="json",
        )
        self.assertEqual(resolved.status_code, 200)
        self.assertTrue(
            AdminActionLog.objects.filter(
                admin=self.admin,
                action_type="dispute_resolve",
                target_entity=str(dispute_id),
            ).exists()
        )
        self.escrow.refresh_from_db()
        self.assertEqual(self.escrow.escrow_status, "held")

        finalised = self.admin_client.patch(
            f"/api/disputes/{dispute_id}/admin/",
            {"status": "under_review"},
            format="json",
        )
        self.assertEqual(finalised.status_code, 400)
