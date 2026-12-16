# Business Logic

This document records rules that are actually present in backend code. Rules marked **intended/broken** are described in views or services but cannot execute correctly against the current models.

## 1. Registration and authentication rules

- Phone, email, name, and password are required by `RegisterView`; missing values return `400 {"error": "All fields are required"}`.
- `role` defaults to `careseeker` when omitted.
- Role must be `caretaker` or `careseeker`; `admin` is rejected on public registration.
- Phone and email must each be unique; duplicate values return specific `400` errors.
- Registering as a caretaker also creates a `UserProfile` with `hourly_rate=0`; superusers created via the manager receive `role="admin"`.
- No password-strength validation is invoked despite settings validators.
- Login authenticates by phone and password. Inactive users are rejected by Django's auth backend; `status` and `is_verified` do not affect login.
- Access tokens expire after 1 day; refresh tokens after 7 days. No refresh flow is implemented.
- Logout only clears cookies.
- Frontend sign-up validation (`frontend/src/shared/utils/validators.js`) is stricter than backend: it validates Nepal mobile format and password length/character classes. This validation is client-side only.

## 2. Vacancy rules

From `vacancy/views.py` and `vacancy/permissions.py`:

| Operation | Rule |
|---|---|
| List/read | Public. Anonymous, caretaker, and admin users receive all vacancies. A careseeker receives only vacancies where `posted_by=request.user`. |
| Create | Only authenticated `careseeker` or `admin` via permission. `posted_by` is always set to the requesting user. |
| Update/delete | Admin can modify any vacancy. A careseeker can modify only their own vacancy. Caretakers and other roles are denied by `has_object_permission`. |
| Defaults | `status="open"`, `work_type="full-time"`, `requirements=[]`. No transition rules exist for status values. |

There is no uniqueness, date, salary-range, or status-choice validation beyond DRF field types. Any authenticated careseeker/admin may create a vacancy regardless of verification status.

## 3. Application rules

From `applications/views.py` and `applications/serializers.py`:

- Only authenticated users with role `caretaker` may apply.
- Applying requires a valid `vacancy` ID (404 if missing) and the vacancy must have `status == "open"`.
- Duplicate prevention: if an `Application` with the same `vacancy` and `caretaker=request.user` exists, the view rejects it with HTTP 400 and message "You have already applied for this vacancy."
- The view ensures a `UserProfile` exists for the applicant before saving.
- `message` is optional in the serializer, overriding the model's required `TextField`.
- `caretaker`, `status`, and `applied_at` are read-only; status starts as `pending`.
- `my-applications/` returns the requester's applications newest first, with applicant profile details.
- `vacancy-applications/` returns applications for vacancies where `posted_by=request.user`; optional query parameter `vacancy` filters to one vacancy.
- Delete is restricted to the requester's own applications via queryset filtering.
- **Accept rule:** only the vacancy owner may accept; the application must be `pending`. The owner may send `agreed_price` (defaults to vacancy salary). In a transaction, status becomes `accepted` and an `Agreement` is created with the applicant's `UserProfile`, the requesting careseeker, a generated `final_text`, status `pending`, and the agreed price.
- **Reject rule:** only the vacancy owner may reject; the application must be `pending`; status becomes `rejected`.

## 4. Agreement rules

From `applications/views.py`, `agreement/views.py`, `agreement/services.py`:

- Accepting an application requires `agreed_price`, `start_date`, `end_date`, `work_schedule`, and `tasks`; `special_terms` is optional. Dates must be valid and `end_date >= start_date`; price must be non-negative. Acceptance creates the application's one-to-one Agreement transactionally with generated `final_text` from an active template (if present) or a built-in agreement layout. Duplicate agreements are blocked.
- Lifecycle: `pending` (generated, awaiting caretaker) → `active` (caretaker accepts and starts work, `caretaker_accepted=True`, `accepted_at`) → `completion_requested` (caretaker requests completion) → `completed` (careseeker confirms, `completed_at`).
- Either participant can terminate an agreement in `pending`, `active`, or `completion_requested` with a required reason (min 5 chars); status becomes `terminated` with timestamp/reason.
- Participants can view own agreements; admins can view all. Only the caretaker can accept or request completion; only the careseeker can confirm completion; admins cannot mutate agreements.
- Legacy `POST /api/agreement/generate/` returns `410 Gone`; old `/accept/<uuid>/` aliases the new accept action.

## 5. Document verification rules

From `documents/views/` and `documents/models.py`:

- Document types are `id_proof`, `address_proof`, `certificate`, `other`; statuses are `pending`, `approved`, `rejected`.
- A user may have at most one document per type (database unique constraint). Uploading a type that already exists is rejected with HTTP 400 before any Cloudinary call; the UI offers replace/re-upload instead.
- Upload requires authentication, a valid `document_type`, a file of 10 MB or less, and content type `application/pdf`, `image/jpeg`, or `image/png`. The file is uploaded to Cloudinary folder `documents` as resource type `raw`; the `secure_url` is stored in `file_url`.
- First upload creates status `pending`.
- Re-upload requires an existing document of that type for the user and applies the same size/type checks. The old Cloudinary object is deleted (using a public ID extracted from the URL), the new file is uploaded, and status is reset to `pending` with review fields cleared.
- Delete removes the Cloudinary object and the database row, scoped to the owner.
- `GET /api/document/my/` lists the caller's documents with type label, URL, status, upload date, and rejection reason.
- Admin pending list returns all documents with status `pending`, with user and review metadata, and requires the admin role.
- Admin verification accepts only `approved` or `rejected`; anything else returns 400. It stores `status`, `reviewed_at`, `reviewed_by`, and `rejection_reason` (for rejections).
- Approving a document sets `User.is_verified=True` and the user's `UserProfile.verification_status="verified"` (creating a profile if needed). Rejecting sets them to unverified/rejected only when the user has no other approved document.
- OpenCV blur/brightness/contrast helpers exist but are not called by the upload endpoints.

## 6. Location and caretaker search rules

From `location/views.py`, `search/views.py`, `search/filters.py`:

- Each user has at most one `location.Location` row. `POST /api/location/set/` creates or updates it with `latitude`, `longitude`, and optional `address`.
- Search requires the requester to have a location; otherwise it returns `400 {"error": "Please set your location first"}`.
- Query parameters and defaults:
  - `radius`: default `20` (km)
  - `min_rate`, `max_rate`: optional hourly-rate bounds
  - `min_rating`: optional minimum rating
  - `day`: optional; defaults to current day name lowercased in server local time (`datetime.now()`)
  - `time`: optional `HH:MM` (24-hour)
- Availability filter matches a `UserProfile` with any availability row on the day and, when time is supplied, `start_time <= time <= end_time`.
- Rate filter uses `hourly_rate`; rating filter uses the non-existent `rating` field instead of `avg_rating`.
- Distance is calculated with the Haversine formula using `location.Location` latitude/longitude and filtered by `radius`.
- Results are intended to be sorted nearest first. Current construction references `caretaker_id` and `rating`, which do not exist on `UserProfile`, so search cannot return a normal result set.
- No role filter limits results to caretakers, and no pagination is implemented.

## 7. Review rules (implemented in code, not exposed)

From `reviews/service/` and `reviews/views.py`:

| Rule | Constant / function | Current validity |
|---|---|---|
| Reviewers and reviewees must be opposite roles `caretaker` ↔ `careseeker` | `can_review_role` | Executable |
| Self-review is blocked in serializer validation | `ReviewSerializer.validate` | Executable |
| A completed agreement must exist between the two users for the job | `get_completed_agreement` | Broken: filters `Agreement.status` and `application__vacancy` |
| Review must be submitted within 2 days of agreement completion | `can_submit_review`, `REVIEW_WINDOW` | Broken: reads `agreement.completed_at` |
| Reviews can be edited within 24 hours by the reviewer; admins exempt | `ReviewUpdateAPIView`, `UPDATE_WINDOW` | Executable in isolation |
| Only the reviewer or an admin can update/delete | `IsReviewerPermission` | Executable |
| A review is hidden initially | `Review.is_visible=False` | Executable |
| Both parties reviewing the same job makes both visible immediately | `update_review_visibility` | Executable if called |
| A single review becomes visible after 2 days | `REVIEW_VISIBILITY_DELAY`, admin-triggered update endpoint | Endpoint not routed, no scheduler |
| Non-admin users see only visible reviews; admins see all | `ReviewListAPIView`, `ReviewDetailAPIView` | Code exists, not mounted |
| Ratings are averaged into review counts on `UserProfile` | `update_user_rating` | Incomplete: aggregates all reviews for the reviewee regardless of `is_visible`; `UserProfile` required fields make `get_or_create(user=...)` fail when profile is absent |

The review URLconf exists (`reviews/urls.py`) but is not included in the root routing. `ReviewVisibilityUpdateAPIView` is defined but not listed even in `reviews/urls.py`.

## 8. Dispute rules

From `disputes/views.py`, `disputes/serializers.py`, and `disputes/models.py`:

- All dispute endpoints use DRF cookie JWT authentication and JSON responses under `/api/disputes/`.
- Participants are the agreement's careseeker or the caretaker (`agreement.caretaker.user`); admins are users with `role == "admin"` or `is_staff`.
- Create: participant only; requires `agreement_id`, `category`, `priority`, and `issue_description` (10–3000 chars). The agreement must be `active`, `completion_requested`, `completed`, or `terminated` (pending agreements cannot be disputed). Only one active (`open`/`under_review`) dispute per agreement per reporter is allowed. Creating a dispute creates `Notification` rows for admin users.
- List/detail: participants see disputes for their agreements; admins see all. Supports status/category/priority/agreement filters.
- Edit: reporter only, and only while status is `open`.
- Withdraw: reporter only, only while `open`; sets status `closed`, resolution "Withdrawn by reporter.", resolver and timestamp.
- Admin transitions: `open → under_review/resolved/closed`; `under_review → resolved/closed`; final states cannot change. Resolution is required when resolving or closing. Resolving/closing records resolver, timestamp, and an `AdminActionLog` (`dispute_resolve`).
- No hard delete; dispute history is retained.
- Agreement listing `GET /api/agreement/` is scoped to the participant and supplies the agreement selector for the dispute form.

## 9. Payment and notification logic

None. The models exist, but no code defines payment state transitions, escrow release rules, notification creation, read markers, or delivery behavior.

## 10. Frontend-side business rules

- Sign-up validates Nepal mobile format (`^(?:\+977)?9[678]\d{8}$` after removing spaces/hyphens) and password minimum 8 characters with lower, upper, and digit. It does not validate email format.
- Careseeker vacancy form requires title, description, location, and salary (HTML `required`); salary is converted with `Number()`; requirements are added as tags.
- Caretaker dashboard statistics, pending requests, recent earnings, performance figures, and job detail page are hard-coded demo content. They do not reflect API data.
