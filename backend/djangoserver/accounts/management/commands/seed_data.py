from datetime import timedelta
from decimal import Decimal

from django.core.management.base import BaseCommand
from django.db import transaction
from django.utils import timezone

from accounts.models import User
from agreement.models import Agreement
from agreement.services import build_agreement_text
from applications.models import Application
from caretakers.models import UserProfile
from disputes.models import Dispute
from documents.models import Document
from location.models import Location
from payments.models import EscrowTransaction, Payment
from payments.services import calculate_platform_fee
from vacancy.models import Vacancy

SEED_PASSWORD = "Password@123"
ADMIN_PASSWORD = "Admin@12345"

DEMO_IMAGE_URL = "https://res.cloudinary.com/demo/image/upload/sample.jpg"


class Command(BaseCommand):
    help = (
        "Seed demo accounts, profiles, locations, vacancies, applications, "
        "an agreement, and verification documents. Safe to run more than once."
    )

    @transaction.atomic
    def handle(self, *args, **options):
        # ------------------------------------------------------------------
        # Accounts
        # ------------------------------------------------------------------
        admin = self._upsert_user(
            phone="9800000000",
            email="admin@aashrya.local",
            name="Aashrya Admin",
            role="admin",
            password=ADMIN_PASSWORD,
            is_verified=True,
            status="active",
            is_staff=True,
            is_superuser=True,
        )

        anisha = self._upsert_user(
            phone="9811111111",
            email="anisha@example.com",
            name="Anisha Sharma",
            role="careseeker",
            password=SEED_PASSWORD,
            is_verified=True,
            status="active",
        )

        ramesh = self._upsert_user(
            phone="9811111112",
            email="ramesh@example.com",
            name="Ramesh Thapa",
            role="careseeker",
            password=SEED_PASSWORD,
            is_verified=True,
            status="active",
        )

        sita = self._upsert_user(
            phone="9822222222",
            email="sita@example.com",
            name="Sita Gurung",
            role="caretaker",
            password=SEED_PASSWORD,
            is_verified=True,
            status="active",
        )

        bikash = self._upsert_user(
            phone="9822222223",
            email="bikash@example.com",
            name="Bikash Karki",
            role="caretaker",
            password=SEED_PASSWORD,
            is_verified=False,
            status="active",
        )

        # ------------------------------------------------------------------
        # Caretaker profiles and locations
        # ------------------------------------------------------------------
        sita_location = self._upsert_location(
            user=sita,
            address="Baneshwor, Kathmandu",
            latitude=27.6899,
            longitude=85.3444,
        )
        bikash_location = self._upsert_location(
            user=bikash,
            address="Lalitpur, Patan",
            latitude=27.6588,
            longitude=85.3247,
        )

        sita_profile = self._upsert_profile(
            user=sita,
            location=sita_location,
            experience_years=4,
            certifications="First aid, Elderly care training, CPR",
            bio=(
                "Patient and dependable caretaker with four years of experience "
                "supporting elderly people with daily routines, mobility, and medication reminders."
            ),
            hourly_rate=Decimal("550.00"),
            verification_status="verified",
            avg_rating=4.8,
            rating_count=12,
        )

        bikash_profile = self._upsert_profile(
            user=bikash,
            location=bikash_location,
            experience_years=2,
            certifications="Child care workshop",
            bio=(
                "Friendly caretaker focused on child care and companionship, "
                "with two years of experience supporting local families."
            ),
            hourly_rate=Decimal("400.00"),
            verification_status="rejected",
            avg_rating=4.2,
            rating_count=5,
        )

        # ------------------------------------------------------------------
        # Vacancies
        # ------------------------------------------------------------------
        elderly_care = self._upsert_vacancy(
            posted_by=anisha,
            title="Elderly caregiver for daily support",
            description=(
                "We are looking for a compassionate caregiver for my 78-year-old mother. "
                "Duties include help with morning routines, meal reminders, light mobility "
                "support, and accompanying her to nearby medical appointments."
            ),
            requirements=["2+ years experience", "First aid", "Elderly care knowledge"],
            location="Kathmandu",
            salary=25000,
            work_type="full-time",
            status="open",
        )

        child_care = self._upsert_vacancy(
            posted_by=anisha,
            title="Child care assistant (weekdays)",
            description=(
                "Support needed for two school-going children, ages 6 and 9. "
                "Help with school preparation, after-school snacks, homework supervision, "
                "and keeping the play area tidy. Monday to Friday, daytime."
            ),
            requirements=["Child care experience", "Patient and organised", "References preferred"],
            location="Lalitpur",
            salary=22000,
            work_type="part-time",
            status="open",
        )

        post_surgery = self._upsert_vacancy(
            posted_by=ramesh,
            title="Post-surgery home care for 3 weeks",
            description=(
                "Short-term support for my father after knee surgery. "
                "Assistance with walking exercises, medicine schedule, and personal care "
                "for approximately three weeks."
            ),
            requirements=["Mobility support experience", "Medication reminders", "Live-out"],
            location="Bhaktapur",
            salary=30000,
            work_type="contract",
            status="closed",
        )

        companion = self._upsert_vacancy(
            posted_by=ramesh,
            title="Part-time companion for a senior",
            description=(
                "Looking for a warm and conversational companion for my grandmother. "
                "Three afternoons per week: light conversation, reading, short walks, "
                "and help with tea and snacks."
            ),
            requirements=["Good communication", "Patience", "Available afternoons"],
            location="Kathmandu",
            salary=12000,
            work_type="part-time",
            status="open",
        )

        # ------------------------------------------------------------------
        # Applications and agreement
        # ------------------------------------------------------------------
        self._upsert_application(
            vacancy=elderly_care,
            caretaker=sita,
            message=(
                "Hello Anisha, I have four years of experience caring for elderly family members "
                "and I am trained in first aid. I live in Baneshwor and can start immediately."
            ),
            status="pending",
        )

        child_app = self._upsert_application(
            vacancy=child_care,
            caretaker=sita,
            message=(
                "I have experience supporting school-age children and can help with routines, "
                "homework, and after-school activities on weekdays."
            ),
            status="accepted",
        )

        post_surgery_app = self._upsert_application(
            vacancy=post_surgery,
            caretaker=sita,
            message=(
                "I can support your father's recovery routine, mobility exercises, and "
                "medication reminders during the three-week period."
            ),
            status="accepted",
        )

        self._upsert_application(
            vacancy=elderly_care,
            caretaker=bikash,
            message=(
                "I am interested in this role. I have two years of caregiving experience "
                "and I am comfortable supporting daily routines."
            ),
            status="pending",
        )

        self._upsert_application(
            vacancy=post_surgery,
            caretaker=bikash,
            message="I can help with mobility support and daily care during the recovery period.",
            status="rejected",
        )

        today = timezone.localdate()
        agreement_one = self._upsert_agreement(
            application=child_app,
            vacancy=child_care,
            caretaker=sita_profile,
            careseeker=anisha,
            agreed_price=Decimal("22000.00"),
            start_date=today,
            end_date=today + timedelta(days=90),
            work_schedule="Monday to Friday, 9:00 AM - 3:00 PM",
            tasks="School preparation, after-school snacks, homework supervision, and play area tidying.",
            special_terms="Public holidays are off unless both parties agree otherwise.",
            status="active",
            accepted=True,
            accepted_at=timezone.now(),
        )

        companion_app = self._upsert_application(
            vacancy=companion,
            caretaker=bikash,
            message=(
                "I am available on weekday afternoons and would be glad to keep your "
                "grandmother company, read with her, and support short walks."
            ),
            status="accepted",
        )

        agreement_two = self._upsert_agreement(
            application=companion_app,
            vacancy=companion,
            caretaker=bikash_profile,
            careseeker=ramesh,
            agreed_price=Decimal("12000.00"),
            start_date=today - timedelta(days=20),
            end_date=today + timedelta(days=40),
            work_schedule="Monday, Wednesday, Friday, 1:00 PM - 5:00 PM",
            tasks="Companionship, reading, short walks, and preparing tea and snacks.",
            special_terms="Notify the careseeker at least one day before any schedule change.",
            status="completed",
            accepted=True,
            accepted_at=timezone.now() - timedelta(days=20),
            completed_at=timezone.now() - timedelta(days=2),
        )

        self._upsert_agreement(
            application=post_surgery_app,
            vacancy=post_surgery,
            caretaker=sita_profile,
            careseeker=ramesh,
            agreed_price=Decimal("30000.00"),
            start_date=today + timedelta(days=2),
            end_date=today + timedelta(days=23),
            work_schedule="Daily, 8:00 AM - 4:00 PM",
            tasks="Mobility exercises, medication reminders, personal care, and recovery progress notes.",
            special_terms="Transport to the follow-up hospital visit is included.",
            status="pending",
            accepted=False,
        )

        self._upsert_funded_escrow(
            agreement_one,
            escrow_status="disputed",
            paid_at=timezone.now() - timedelta(days=5),
        )
        self._upsert_funded_escrow(
            agreement_two,
            escrow_status="held",
            paid_at=timezone.now() - timedelta(days=18),
        )

        # ------------------------------------------------------------------
        # Disputes
        # ------------------------------------------------------------------
        self._upsert_dispute(
            agreement=agreement_one,
            opened_by=anisha,
            category="payment",
            priority="high",
            issue_description=(
                "The weekly hours discussed after hiring differ from the original agreement. "
                "I would like the schedule and monthly amount reviewed."
            ),
            status="open",
        )
        self._upsert_dispute(
            agreement=agreement_one,
            opened_by=sita,
            category="schedule",
            priority="medium",
            issue_description=(
                "The requested start time changed without updating the agreement. "
                "I need clarification on the weekday schedule."
            ),
            status="under_review",
        )
        self._upsert_dispute(
            agreement=agreement_two,
            opened_by=bikash,
            category="care_quality",
            priority="low",
            issue_description=(
                "Both parties disagreed about the scope of afternoon tasks. "
                "Requesting a review of the agreed responsibilities."
            ),
            status="resolved",
            resolution=(
                "Both parties confirmed the task list by phone and agreed to keep the original "
                "afternoon scope. No further action required."
            ),
            resolved_by=admin,
            resolved_at=timezone.now(),
        )

        # ------------------------------------------------------------------
        # Verification documents
        # ------------------------------------------------------------------
        self._upsert_document(
            user=sita,
            document_type="id_proof",
            status="approved",
            reviewer=admin,
        )
        self._upsert_document(
            user=sita,
            document_type="certificate",
            status="approved",
            reviewer=admin,
        )
        self._upsert_document(
            user=bikash,
            document_type="id_proof",
            status="pending",
            reviewer=None,
        )
        self._upsert_document(
            user=bikash,
            document_type="address_proof",
            status="rejected",
            reviewer=admin,
            rejection_reason="The address is not clearly visible. Please upload a clearer photo.",
        )

        # ------------------------------------------------------------------
        # Output summary
        # ------------------------------------------------------------------
        self.stdout.write(self.style.SUCCESS("Seed data is ready."))
        self.stdout.write("")
        self.stdout.write("Accounts:")
        self.stdout.write(f"  Admin       {admin.phone} / {ADMIN_PASSWORD}")
        self.stdout.write(f"  Careseeker  {anisha.phone} / {SEED_PASSWORD}  ({anisha.name})")
        self.stdout.write(f"  Careseeker  {ramesh.phone} / {SEED_PASSWORD}  ({ramesh.name})")
        self.stdout.write(f"  Caretaker   {sita.phone} / {SEED_PASSWORD}  ({sita.name})")
        self.stdout.write(f"  Caretaker   {bikash.phone} / {SEED_PASSWORD}  ({bikash.name})")
        self.stdout.write("")
        self.stdout.write(
            "Created or updated: 5 users, 2 profiles, 2 locations, 4 vacancies, "
            "6 applications, 3 agreements (pending, active, completed), "
            "2 funded escrows, 3 disputes, 4 documents."
        )

    # ----------------------------------------------------------------------
    # Helpers
    # ----------------------------------------------------------------------
    def _upsert_user(
        self,
        *,
        phone,
        email,
        name,
        role,
        password,
        is_verified,
        status,
        is_staff=False,
        is_superuser=False,
    ):
        user, _ = User.objects.update_or_create(
            phone=phone,
            defaults={
                "email": email,
                "name": name,
                "role": role,
                "status": status,
                "is_verified": is_verified,
                "is_active": True,
                "is_staff": is_staff,
                "is_superuser": is_superuser,
            },
        )
        user.set_password(password)
        user.save(update_fields=["password"])
        return user

    def _upsert_location(self, *, user, address, latitude, longitude):
        location, _ = Location.objects.update_or_create(
            user=user,
            defaults={
                "address": address,
                "latitude": latitude,
                "longitude": longitude,
            },
        )
        return location

    def _upsert_profile(
        self,
        *,
        user,
        location,
        experience_years,
        certifications,
        bio,
        hourly_rate,
        verification_status,
        avg_rating,
        rating_count,
    ):
        profile, _ = UserProfile.objects.update_or_create(
            user=user,
            defaults={
                "location": location,
                "experience_years": experience_years,
                "certifications": certifications,
                "bio": bio,
                "hourly_rate": hourly_rate,
                "verification_status": verification_status,
                "avg_rating": avg_rating,
                "rating_count": rating_count,
            },
        )
        return profile

    def _upsert_vacancy(
        self,
        *,
        posted_by,
        title,
        description,
        requirements,
        location,
        salary,
        work_type,
        status,
    ):
        vacancy, _ = Vacancy.objects.update_or_create(
            posted_by=posted_by,
            title=title,
            defaults={
                "description": description,
                "requirements": requirements,
                "location": location,
                "salary": salary,
                "work_type": work_type,
                "status": status,
            },
        )
        return vacancy

    def _upsert_application(self, *, vacancy, caretaker, message, status):
        application, _ = Application.objects.update_or_create(
            vacancy=vacancy,
            caretaker=caretaker,
            defaults={"message": message, "status": status},
        )
        return application

    def _upsert_agreement(
        self,
        *,
        application,
        vacancy,
        caretaker,
        careseeker,
        agreed_price,
        start_date,
        end_date,
        work_schedule,
        tasks,
        special_terms,
        status,
        accepted,
        accepted_at=None,
        completed_at=None,
    ):
        agreement = Agreement.objects.filter(
            vacancy=vacancy,
            caretaker=caretaker,
            careseeker=careseeker,
        ).first()
        if agreement is None:
            agreement = Agreement(
                vacancy=vacancy,
                caretaker=caretaker,
                careseeker=careseeker,
            )

        agreement.application = application
        agreement.template = None
        agreement.agreed_price = agreed_price
        agreement.start_date = start_date
        agreement.end_date = end_date
        agreement.work_schedule = work_schedule
        agreement.tasks = tasks
        agreement.special_terms = special_terms
        agreement.final_text = build_agreement_text(
            vacancy=vacancy,
            careseeker=careseeker,
            caretaker_user=caretaker.user,
            agreed_price=agreed_price,
            start_date=start_date,
            end_date=end_date,
            work_schedule=work_schedule,
            tasks=tasks,
            special_terms=special_terms,
        )
        agreement.agreement_status = status
        agreement.caretaker_accepted = accepted
        agreement.accepted_at = accepted_at
        agreement.completion_requested_at = None
        agreement.completed_at = completed_at
        agreement.terminated_at = None
        agreement.termination_reason = ""
        agreement.save()
        return agreement

    def _upsert_funded_escrow(self, agreement, *, escrow_status, paid_at):
        escrow, _ = EscrowTransaction.objects.update_or_create(
            agreement=agreement,
            defaults={
                "total_amount": agreement.agreed_price,
                "platform_fee": calculate_platform_fee(agreement.agreed_price),
                "escrow_status": escrow_status,
            },
        )
        payment = Payment.objects.filter(
            escrow=escrow,
            gateway="sandbox",
            payment_method="sandbox",
        ).first()
        if payment is None:
            payment = Payment(escrow=escrow)
        payment.gateway = "sandbox"
        payment.payment_method = "sandbox"
        payment.amount = agreement.agreed_price
        payment.status = "completed"
        payment.provider_payment_id = f"seed_{agreement.agreement_id}"
        payment.provider_reference = f"seed_ref_{agreement.agreement_id}"
        payment.paid_at = paid_at
        payment.failure_reason = ""
        payment.save()
        return payment

    def _upsert_dispute(
        self,
        *,
        agreement,
        opened_by,
        category,
        priority,
        issue_description,
        status,
        resolution="",
        resolved_by=None,
        resolved_at=None,
    ):
        dispute, _ = Dispute.objects.update_or_create(
            agreement=agreement,
            opened_by=opened_by,
            category=category,
            defaults={
                "priority": priority,
                "issue_description": issue_description,
                "status": status,
                "resolution": resolution or None,
                "resolved_by": resolved_by,
                "resolved_at": resolved_at,
            },
        )
        return dispute

    def _upsert_document(
        self,
        *,
        user,
        document_type,
        status,
        reviewer,
        rejection_reason="",
    ):
        reviewed_at = timezone.now() if reviewer else None
        document, _ = Document.objects.update_or_create(
            user=user,
            document_type=document_type,
            defaults={
                "file_url": DEMO_IMAGE_URL,
                "status": status,
                "reviewed_at": reviewed_at,
                "reviewed_by": reviewer,
                "rejection_reason": rejection_reason if status == "rejected" else "",
            },
        )
        return document
