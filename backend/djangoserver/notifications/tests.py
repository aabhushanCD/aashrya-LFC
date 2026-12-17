from django.test import TestCase, override_settings
from rest_framework.test import APIClient

from accounts.models import User
from applications.models import Application
from notifications.models import Notification
from notifications.services import notify
from vacancy.models import Vacancy


class NotificationApiTests(TestCase):
    def setUp(self):
        self.user = User.objects.create_user(
            phone="9822222201",
            email="user@notifications.test",
            name="Notify User",
            password="TestPass123!",
            role="caretaker",
        )
        self.other = User.objects.create_user(
            phone="9822222202",
            email="other@notifications.test",
            name="Other User",
            password="TestPass123!",
            role="careseeker",
        )
        self.client_user = APIClient()
        self.client_user.force_authenticate(user=self.user)

    def test_list_unread_count_and_mark_read(self):
        first = notify(self.user, "First notification")
        notify(self.user, "Second notification")
        notify(self.other, "Someone else's notification")

        listing = self.client_user.get("/api/notifications/")
        self.assertEqual(listing.status_code, 200)
        self.assertEqual(len(listing.data), 2)

        unread = self.client_user.get("/api/notifications/unread-count/")
        self.assertEqual(unread.status_code, 200)
        self.assertEqual(unread.data["count"], 2)

        mark = self.client_user.post(
            f"/api/notifications/{first.notification_id}/read/"
        )
        self.assertEqual(mark.status_code, 200)
        self.assertTrue(mark.data["is_read"])

        unread_after = self.client_user.get("/api/notifications/unread-count/")
        self.assertEqual(unread_after.data["count"], 1)

        unread_only = self.client_user.get("/api/notifications/?unread=1")
        self.assertEqual(len(unread_only.data), 1)
        self.assertFalse(unread_only.data[0]["is_read"])

        mark_all = self.client_user.post("/api/notifications/read-all/")
        self.assertEqual(mark_all.status_code, 200)
        self.assertEqual(mark_all.data["updated"], 1)

        final_count = self.client_user.get("/api/notifications/unread-count/")
        self.assertEqual(final_count.data["count"], 0)

    def test_cannot_mark_other_users_notification(self):
        other_notification = notify(self.other, "Private notification")
        response = self.client_user.post(
            f"/api/notifications/{other_notification.notification_id}/read/"
        )
        self.assertEqual(response.status_code, 404)
        other_notification.refresh_from_db()
        self.assertFalse(other_notification.is_read)

    def test_rejecting_application_notifies_caretaker(self):
        vacancy = Vacancy.objects.create(
            title="Child care",
            description="After school care.",
            location="Lalitpur",
            salary=12000,
            posted_by=self.other,
        )
        application = Application.objects.create(
            vacancy=vacancy,
            caretaker=self.user,
            message="I can help.",
        )
        seeker_client = APIClient()
        seeker_client.force_authenticate(user=self.other)

        response = seeker_client.post(f"/api/application/{application.id}/reject/")
        self.assertEqual(response.status_code, 200)
        notification = Notification.objects.filter(user=self.user).first()
        self.assertIsNotNone(notification)
        self.assertIn("declined", notification.message.lower())
        self.assertIn(vacancy.title, notification.message)


class NotificationStreamTests(TestCase):
    def setUp(self):
        self.user = User.objects.create_user(
            phone="9912000001",
            email="stream@notifications.test",
            name="Stream User",
            password="TestPass123!",
            role="caretaker",
        )
        notify(self.user, "First notification")
        notify(self.user, "Second notification")
        self.client_user = APIClient()
        self.client_user.force_authenticate(user=self.user)

    @override_settings(SSE_MAX_DURATION_SECONDS=0, SSE_POLL_INTERVAL_SECONDS=0.01)
    def test_notification_stream_requires_auth_and_emits_unread_count(self):
        unauthorized = APIClient().get("/api/notifications/stream/")
        self.assertEqual(unauthorized.status_code, 401)

        response = self.client_user.get("/api/notifications/stream/")
        self.assertEqual(response.status_code, 200)
        self.assertTrue(response["Content-Type"].startswith("text/event-stream"))
        body = b"".join(response.streaming_content).decode("utf-8")
        self.assertIn("event: unread", body)
        self.assertIn('"count": 2', body)
