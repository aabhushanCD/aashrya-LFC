from unittest.mock import patch

from django.core.files.uploadedfile import SimpleUploadedFile
from django.test import TestCase
from rest_framework.test import APIClient

from accounts.models import Availability, User
from caretakers.models import UserProfile


class AvailabilityApiTests(TestCase):
    def setUp(self):
        self.caretaker = User.objects.create_user(
            phone="9833333301",
            email="caretaker@availability.test",
            name="Available Caretaker",
            password="TestPass123!",
            role="caretaker",
        )
        self.careseeker = User.objects.create_user(
            phone="9833333302",
            email="seeker@availability.test",
            name="Seeking User",
            password="TestPass123!",
            role="careseeker",
        )
        UserProfile.objects.create(user=self.caretaker, hourly_rate=0)
        self.client_caretaker = APIClient()
        self.client_caretaker.force_authenticate(user=self.caretaker)
        self.client_seeker = APIClient()
        self.client_seeker.force_authenticate(user=self.careseeker)

    def test_list_is_initially_empty(self):
        response = self.client_caretaker.get("/api/profile/availability/")
        self.assertEqual(response.status_code, 200)
        self.assertEqual(response.data, [])

    def test_replace_availability_slots(self):
        payload = [
            {"day_of_week": "monday", "start_time": "09:00", "end_time": "17:00"},
            {"day_of_week": "wednesday", "start_time": "10:00", "end_time": "14:00"},
        ]
        response = self.client_caretaker.put(
            "/api/profile/availability/",
            payload,
            format="json",
        )
        self.assertEqual(response.status_code, 200, response.data)
        self.assertEqual(len(response.data), 2)
        self.assertEqual(Availability.objects.count(), 2)

        replacement = [
            {"day_of_week": "friday", "start_time": "08:00", "end_time": "12:00"},
        ]
        response = self.client_caretaker.put(
            "/api/profile/availability/",
            replacement,
            format="json",
        )
        self.assertEqual(response.status_code, 200)
        self.assertEqual(len(response.data), 1)
        self.assertEqual(Availability.objects.get().day_of_week, "friday")

    def test_rejects_invalid_slots(self):
        invalid_time = self.client_caretaker.put(
            "/api/profile/availability/",
            [{"day_of_week": "monday", "start_time": "17:00", "end_time": "09:00"}],
            format="json",
        )
        self.assertEqual(invalid_time.status_code, 400)

        duplicate = self.client_caretaker.put(
            "/api/profile/availability/",
            [
                {"day_of_week": "monday", "start_time": "09:00", "end_time": "12:00"},
                {"day_of_week": "monday", "start_time": "09:00", "end_time": "15:00"},
            ],
            format="json",
        )
        self.assertEqual(duplicate.status_code, 400)

        not_list = self.client_caretaker.put(
            "/api/profile/availability/",
            {"day_of_week": "monday"},
            format="json",
        )
        self.assertEqual(not_list.status_code, 400)

    def test_non_caretaker_is_forbidden(self):
        response = self.client_seeker.get("/api/profile/availability/")
        self.assertEqual(response.status_code, 403)


class ProfileAvatarTests(TestCase):
    def setUp(self):
        self.user = User.objects.create_user(
            phone="9833333399",
            email="avatar@test.local",
            name="Avatar User",
            password="TestPass123!",
            role="careseeker",
        )
        self.client = APIClient()
        self.client.force_authenticate(user=self.user)

    def test_upload_validation(self):
        missing = self.client.post("/api/profile/avatar/", {}, format="multipart")
        self.assertEqual(missing.status_code, 400)

        wrong_type = SimpleUploadedFile(
            "avatar.gif",
            b"fake-image",
            content_type="image/gif",
        )
        invalid = self.client.post(
            "/api/profile/avatar/",
            {"file": wrong_type},
            format="multipart",
        )
        self.assertEqual(invalid.status_code, 400)

    @patch("utils.cloudinaryService.upload_file")
    def test_upload_and_remove_avatar(self, mock_upload):
        mock_upload.return_value = {
            "url": "https://res.cloudinary.com/demo/image/upload/avatar.png",
            "public_id": "avatars/avatar",
            "resource_type": "image",
        }
        image = SimpleUploadedFile(
            "avatar.png",
            b"fake-image",
            content_type="image/png",
        )
        response = self.client.post(
            "/api/profile/avatar/",
            {"file": image},
            format="multipart",
        )
        self.assertEqual(response.status_code, 200, response.data)
        self.user.refresh_from_db()
        self.assertEqual(
            self.user.avatar_url,
            "https://res.cloudinary.com/demo/image/upload/avatar.png",
        )

        me = self.client.get("/api/profile/me/")
        self.assertEqual(me.status_code, 200)
        self.assertEqual(
            me.data["avatar_url"],
            "https://res.cloudinary.com/demo/image/upload/avatar.png",
        )

        deleted = self.client.delete("/api/profile/avatar/")
        self.assertEqual(deleted.status_code, 200)
        self.user.refresh_from_db()
        self.assertEqual(self.user.avatar_url, "")


class AdminUserActionTests(TestCase):
    def setUp(self):
        self.admin = User.objects.create_superuser(
            phone="9833333381",
            email="admin@actions.test",
            name="Action Admin",
            password="TestPass123!",
        )
        self.target = User.objects.create_user(
            phone="9833333382",
            email="caretaker@actions.test",
            name="Action Caretaker",
            password="TestPass123!",
            role="caretaker",
        )
        self.profile = UserProfile.objects.create(user=self.target, hourly_rate=500)
        self.admin_client = APIClient()
        self.admin_client.force_authenticate(user=self.admin)
        self.target_client = APIClient()
        self.target_client.force_authenticate(user=self.target)

    def action_url(self):
        return f"/api/admin/users/profile/{self.target.id}/"

    def test_non_admin_is_forbidden(self):
        response = self.target_client.patch(
            self.action_url(),
            {"action": "verify"},
            format="json",
        )
        self.assertEqual(response.status_code, 403)

    def test_suspend_and_reactivate_with_audit_log(self):
        from accounts.models import AdminActionLog

        suspended = self.admin_client.patch(
            self.action_url(),
            {"action": "suspend"},
            format="json",
        )
        self.assertEqual(suspended.status_code, 200, suspended.data)
        self.target.refresh_from_db()
        self.assertEqual(self.target.status, "suspended")
        self.assertFalse(self.target.is_active)
        self.assertTrue(
            AdminActionLog.objects.filter(
                admin=self.admin,
                action_type="user_suspend",
                target_entity=str(self.target.id),
            ).exists()
        )

        reactivated = self.admin_client.patch(
            self.action_url(),
            {"action": "reactivate"},
            format="json",
        )
        self.assertEqual(reactivated.status_code, 200)
        self.target.refresh_from_db()
        self.assertEqual(self.target.status, "active")
        self.assertTrue(self.target.is_active)

    def test_verify_and_unverify_updates_profile(self):
        from accounts.models import AdminActionLog

        verified = self.admin_client.patch(
            self.action_url(),
            {"action": "verify"},
            format="json",
        )
        self.assertEqual(verified.status_code, 200)
        self.target.refresh_from_db()
        self.profile.refresh_from_db()
        self.assertTrue(self.target.is_verified)
        self.assertEqual(self.profile.verification_status, "verified")
        self.assertTrue(
            AdminActionLog.objects.filter(
                admin=self.admin,
                action_type="user_verify",
                target_entity=str(self.target.id),
            ).exists()
        )

        unverified = self.admin_client.patch(
            self.action_url(),
            {"action": "unverify"},
            format="json",
        )
        self.assertEqual(unverified.status_code, 200)
        self.target.refresh_from_db()
        self.profile.refresh_from_db()
        self.assertFalse(self.target.is_verified)
        self.assertEqual(self.profile.verification_status, "pending")

    def test_invalid_and_self_actions_rejected(self):
        invalid = self.admin_client.patch(
            self.action_url(),
            {"action": "explode"},
            format="json",
        )
        self.assertEqual(invalid.status_code, 400)

        self_suspend = self.admin_client.patch(
            f"/api/admin/users/profile/{self.admin.id}/",
            {"action": "suspend"},
            format="json",
        )
        self.assertEqual(self_suspend.status_code, 400)
