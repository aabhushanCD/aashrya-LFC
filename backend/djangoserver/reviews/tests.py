from datetime import timedelta

from django.core.management import call_command
from django.test import TestCase, override_settings
from django.utils import timezone
from rest_framework.test import APIClient

from accounts.models import User
from agreement.models import Agreement
from caretakers.models import UserProfile
from notifications.models import Notification
from reviews.models import Message, Review
from vacancy.models import Vacancy


class ReviewFlowTests(TestCase):
    def setUp(self):
        self.careseeker = User.objects.create_user(
            phone="9811111101",
            email="seeker@reviews.test",
            name="Review Seeker",
            password="TestPass123!",
            role="careseeker",
        )
        self.caretaker = User.objects.create_user(
            phone="9811111102",
            email="caretaker@reviews.test",
            name="Review Caretaker",
            password="TestPass123!",
            role="caretaker",
        )
        self.caretaker_profile = UserProfile.objects.create(
            user=self.caretaker,
            hourly_rate=0,
        )
        self.admin = User.objects.create_superuser(
            phone="9811111103",
            email="admin@reviews.test",
            name="Review Admin",
            password="TestPass123!",
        )
        self.vacancy = Vacancy.objects.create(
            title="Elder care support",
            description="Help with daily care.",
            location="Kathmandu",
            salary=15000,
            posted_by=self.careseeker,
        )
        self.agreement = Agreement.objects.create(
            vacancy=self.vacancy,
            caretaker=self.caretaker_profile,
            careseeker=self.careseeker,
            final_text="Agreement text",
            agreed_price=15000,
            agreement_status="completed",
            completed_at=timezone.now(),
        )

    def client_for(self, user):
        client = APIClient()
        client.force_authenticate(user=user)
        return client

    def create_review(self, reviewer, reviewee, rating=5, comment="Great work."):
        return self.client_for(reviewer).post(
            "/api/reviews/",
            {
                "reviewee": reviewee.id,
                "job": self.vacancy.id,
                "rating": rating,
                "comment": comment,
            },
            format="json",
        )

    def test_delayed_visibility_command_and_rating_refresh(self):
        response = self.create_review(self.caretaker, self.careseeker)
        self.assertEqual(response.status_code, 201, response.data)
        self.assertFalse(response.data["is_visible"])

        review = Review.objects.get(pk=response.data["id"])
        hidden = self.client_for(self.caretaker).get(
            f"/api/reviews/user/{self.careseeker.id}/"
        )
        self.assertEqual(hidden.status_code, 200)
        self.assertEqual(hidden.data, [])

        admin_view = self.client_for(self.admin).get(
            f"/api/reviews/user/{self.careseeker.id}/"
        )
        self.assertEqual(len(admin_view.data), 1)

        mine = self.client_for(self.caretaker).get("/api/reviews/mine/?job=%s" % self.vacancy.id)
        self.assertEqual(mine.status_code, 200)
        self.assertEqual(len(mine.data), 1)
        self.assertFalse(mine.data[0]["is_visible"])

        seeker_profile = UserProfile.objects.get(user=self.careseeker)
        self.assertEqual(seeker_profile.rating_count, 0)

        Review.objects.filter(pk=review.pk).update(
            created_at=timezone.now() - timedelta(days=3)
        )
        call_command("update_review_visibility")

        review.refresh_from_db()
        self.assertTrue(review.is_visible)
        visible = self.client_for(self.caretaker).get(
            f"/api/reviews/user/{self.careseeker.id}/"
        )
        self.assertEqual(len(visible.data), 1)

        seeker_profile.refresh_from_db()
        self.assertEqual(seeker_profile.rating_count, 1)
        self.assertEqual(float(seeker_profile.avg_rating), 5.0)

    def test_mutual_reviews_visible_immediately(self):
        first = self.create_review(self.caretaker, self.careseeker, rating=4)
        self.assertEqual(first.status_code, 201, first.data)
        self.assertFalse(first.data["is_visible"])

        second = self.create_review(self.careseeker, self.caretaker, rating=5)
        self.assertEqual(second.status_code, 201, second.data)

        self.assertEqual(
            Review.objects.filter(job=self.vacancy, is_visible=True).count(),
            2,
        )
        self.caretaker_profile.refresh_from_db()
        self.assertEqual(self.caretaker_profile.rating_count, 1)
        self.assertEqual(float(self.caretaker_profile.avg_rating), 5.0)

        seeker_profile = UserProfile.objects.get(user=self.careseeker)
        self.assertEqual(seeker_profile.rating_count, 1)
        self.assertEqual(float(seeker_profile.avg_rating), 4.0)

    def test_requires_completed_agreement_and_open_window(self):
        self.agreement.agreement_status = "active"
        self.agreement.save(update_fields=["agreement_status"])
        response = self.create_review(self.caretaker, self.careseeker)
        self.assertEqual(response.status_code, 403)

        self.agreement.agreement_status = "completed"
        self.agreement.completed_at = timezone.now() - timedelta(days=3)
        self.agreement.save(update_fields=["agreement_status", "completed_at"])
        response = self.create_review(self.caretaker, self.careseeker)
        self.assertEqual(response.status_code, 403)

    def test_rejects_self_review_and_duplicates(self):
        self_review = self.create_review(self.caretaker, self.caretaker)
        self.assertEqual(self_review.status_code, 400)

        first = self.create_review(self.caretaker, self.careseeker)
        self.assertEqual(first.status_code, 201)
        duplicate = self.create_review(self.caretaker, self.careseeker)
        self.assertEqual(duplicate.status_code, 400)

    def test_update_and_delete_rules(self):
        created = self.create_review(self.caretaker, self.careseeker, rating=4)
        self.assertEqual(created.status_code, 201)
        review_id = created.data["id"]

        other_client = self.client_for(self.careseeker)
        forbidden = other_client.put(
            f"/api/reviews/{review_id}/update/",
            {"rating": 1},
            format="json",
        )
        self.assertEqual(forbidden.status_code, 403)

        owner_client = self.client_for(self.caretaker)
        bad_field = owner_client.put(
            f"/api/reviews/{review_id}/update/",
            {"reviewee": self.careseeker.id},
            format="json",
        )
        self.assertEqual(bad_field.status_code, 400)

        updated = owner_client.put(
            f"/api/reviews/{review_id}/update/",
            {"rating": 5, "comment": "Updated comment."},
            format="json",
        )
        self.assertEqual(updated.status_code, 200)
        self.assertEqual(updated.data["rating"], 5)

        Review.objects.filter(pk=review_id).update(
            created_at=timezone.now() - timedelta(hours=25)
        )
        expired = owner_client.put(
            f"/api/reviews/{review_id}/update/",
            {"rating": 3},
            format="json",
        )
        self.assertEqual(expired.status_code, 403)

        deleted = owner_client.delete(f"/api/reviews/{review_id}/delete/")
        self.assertEqual(deleted.status_code, 204)
        self.assertFalse(Review.objects.filter(pk=review_id).exists())


class MessageFlowTests(TestCase):
    def setUp(self):
        self.careseeker = User.objects.create_user(
            phone="9811111201",
            email="seeker@messages.test",
            name="Message Seeker",
            password="TestPass123!",
            role="careseeker",
        )
        self.caretaker = User.objects.create_user(
            phone="9811111202",
            email="caretaker@messages.test",
            name="Message Caretaker",
            password="TestPass123!",
            role="caretaker",
        )
        self.outsider = User.objects.create_user(
            phone="9811111203",
            email="outsider@messages.test",
            name="Message Outsider",
            password="TestPass123!",
            role="careseeker",
        )
        profile = UserProfile.objects.create(user=self.caretaker, hourly_rate=0)
        vacancy = Vacancy.objects.create(
            title="Daily care support",
            description="Support with daily routines.",
            location="Kathmandu",
            salary=15000,
            posted_by=self.careseeker,
        )
        self.agreement = Agreement.objects.create(
            vacancy=vacancy,
            caretaker=profile,
            careseeker=self.careseeker,
            final_text="Agreement text",
            agreed_price=15000,
            agreement_status="active",
        )
        self.thread_url = f"/api/messages/agreement/{self.agreement.agreement_id}/"

    def client_for(self, user):
        client = APIClient()
        client.force_authenticate(user=user)
        return client

    def test_participants_can_exchange_messages_and_receiver_is_notified(self):
        caretaker_client = self.client_for(self.caretaker)
        created = caretaker_client.post(
            self.thread_url,
            {"content": "Hello, I can start Monday morning."},
            format="json",
        )
        self.assertEqual(created.status_code, 201, created.data)
        self.assertEqual(created.data["sender"], self.caretaker.id)
        self.assertEqual(created.data["receiver"], self.careseeker.id)
        self.assertEqual(created.data["sender_name"], self.caretaker.name)
        self.assertTrue(
            Notification.objects.filter(
                user=self.careseeker,
                message__contains="New message from Message Caretaker",
            ).exists()
        )

        seeker_client = self.client_for(self.careseeker)
        reply = seeker_client.post(
            self.thread_url,
            {"content": "Great, see you then."},
            format="json",
        )
        self.assertEqual(reply.status_code, 201)

        thread = seeker_client.get(self.thread_url)
        self.assertEqual(thread.status_code, 200)
        self.assertEqual(len(thread.data), 2)
        self.assertEqual(
            [item["content"] for item in thread.data],
            ["Hello, I can start Monday morning.", "Great, see you then."],
        )
        first_message = Message.objects.get(message_id=thread.data[0]["message_id"])
        self.assertTrue(first_message.is_read)

    def test_outsider_cannot_read_or_send(self):
        outsider_client = self.client_for(self.outsider)
        self.assertEqual(outsider_client.get(self.thread_url).status_code, 403)
        response = outsider_client.post(
            self.thread_url,
            {"content": "Let me in."},
            format="json",
        )
        self.assertEqual(response.status_code, 403)

    @override_settings(SSE_MAX_DURATION_SECONDS=0, SSE_POLL_INTERVAL_SECONDS=0.01)
    def test_message_stream_participant_only(self):
        stream_url = f"/api/messages/agreement/{self.agreement.agreement_id}/stream/"
        caretaker_client = self.client_for(self.caretaker)
        self.client_for(self.caretaker).post(
            self.thread_url,
            {"content": "Hello stream"},
            format="json",
        )
        response = caretaker_client.get(stream_url)
        self.assertEqual(response.status_code, 200)
        self.assertTrue(response["Content-Type"].startswith("text/event-stream"))
        body = b"".join(response.streaming_content).decode("utf-8")
        self.assertIn("event: update", body)
        self.assertIn('"count": 1', body)

        outsider = self.client_for(self.outsider).get(stream_url)
        self.assertEqual(outsider.status_code, 403)

    def test_message_validation(self):
        caretaker_client = self.client_for(self.caretaker)
        empty = caretaker_client.post(
            self.thread_url,
            {"content": "   "},
            format="json",
        )
        self.assertEqual(empty.status_code, 400)

        too_long = caretaker_client.post(
            self.thread_url,
            {"content": "x" * 4001},
            format="json",
        )
        self.assertEqual(too_long.status_code, 400)


class ReviewTaskAndScheduleTests(TestCase):
    def setUp(self):
        from accounts.models import User
        from agreement.models import Agreement
        from caretakers.models import UserProfile
        from vacancy.models import Vacancy

        self.careseeker = User.objects.create_user(
            phone="9911000001",
            email="seeker@reviewtask.test",
            name="Task Seeker",
            password="TestPass123!",
            role="careseeker",
        )
        self.caretaker = User.objects.create_user(
            phone="9911000002",
            email="caretaker@reviewtask.test",
            name="Task Caretaker",
            password="TestPass123!",
            role="caretaker",
        )
        self.profile = UserProfile.objects.create(user=self.caretaker, hourly_rate=0)
        self.vacancy = Vacancy.objects.create(
            title="Review task role",
            description="Role for task tests.",
            location="Kathmandu",
            salary=12000,
            posted_by=self.careseeker,
        )
        Agreement.objects.create(
            vacancy=self.vacancy,
            caretaker=self.profile,
            careseeker=self.careseeker,
            final_text="Text",
            agreed_price=12000,
            agreement_status="completed",
            completed_at=timezone.now(),
        )

    def test_task_activates_visibility_and_refreshes_ratings(self):
        from django.utils import timezone
        from caretakers.models import UserProfile
        from reviews.models import Review
        from reviews.tasks import update_review_visibility_task

        review = Review.objects.create(
            reviewer=self.caretaker,
            reviewee=self.careseeker,
            job=self.vacancy,
            rating=4,
            comment="Delayed review",
        )
        Review.objects.filter(pk=review.pk).update(
            created_at=timezone.now() - timedelta(days=3)
        )

        processed = update_review_visibility_task()
        self.assertEqual(processed, 1)
        review.refresh_from_db()
        self.assertTrue(review.is_visible)
        profile = UserProfile.objects.get(user=self.careseeker)
        self.assertEqual(profile.rating_count, 1)
        self.assertEqual(float(profile.avg_rating), 4.0)
        self.assertEqual(update_review_visibility_task(), 0)

    def test_beat_schedule_is_configured(self):
        from django.conf import settings
        from reviews.tasks import update_review_visibility_task

        schedule_entry = settings.CELERY_BEAT_SCHEDULE["update-review-visibility"]
        self.assertEqual(
            schedule_entry["task"],
            "reviews.tasks.update_review_visibility_task",
        )
        self.assertEqual(update_review_visibility_task.name, schedule_entry["task"])
        self.assertGreater(float(schedule_entry["schedule"]), 0)
