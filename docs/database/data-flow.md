# Data Flow

This document traces how records move through the implemented code. Arrows marked **broken** identify points where the source references missing fields, routes, or client calls.

## Authentication flow

```mermaid
sequenceDiagram
    participant U as Browser
    participant A as accounts.views
    participant DB as PostgreSQL
    U->>A: POST /api/auth/register/ {phone,email,name,password,role}
    A->>DB: check unique phone/email, create User(password hash)
    A-->>U: 201 + Set-Cookie access_token, refresh_token
    U->>A: POST /api/auth/login/ {phone,password}
    A->>DB: authenticate(phone,password)
    A-->>U: 200 {message,user} + Set-Cookie tokens
    U->>A: GET /api/auth/authme/ (cookies)
    A->>DB: validate JWT, load User
    A-->>U: 200 {id,role,phone,email,name}
    U->>A: POST /api/auth/logout/
    A-->>U: 200 + delete cookies
```

- `User.status` and `is_verified` are stored but do not participate in login.
- The frontend calls `/authme/` on every full page load (`AuthContext`).
- Registration immediately sets cookies, but the frontend registration screen ignores that session, shows a toast, and navigates to `/sign-in`.

## Vacancy creation and browsing

```mermaid
sequenceDiagram
    participant CS as Careseeker UI (CreatePost)
    participant API as VacancyListCreateAPIView
    participant DB as PostgreSQL
    participant CT as Caretaker UI (VacancyCard)
    CS->>API: POST /api/vacancy/vacancies/ {title,description,location,salary,requirements}
    API->>DB: INSERT Vacancy(posted_by=request.user, defaults status=open, work_type=full-time)
    API-->>CS: 201 Vacancy JSON
    CT->>API: GET /api/vacancy/vacancies
    API->>DB: list vacancies (all for caretaker/admin/anonymous; own for careseeker)
    API-->>CT: 200 [Vacancy JSON]
```

- Careseekers only see their own vacancies in list and detail querysets; caretakers, admins, and anonymous clients see all.
- The frontend caretaker service calls `/vacancy/vacancies` without a trailing slash (the mounted route ends with `/`). Django `APPEND_SLASH` may redirect GET requests; this is runtime-dependent and unverified.

## Application flow

```mermaid
sequenceDiagram
    participant CT as Caretaker UI
    participant API as applications.views
    participant DB as PostgreSQL
    CT->>API: POST /api/application/apply/ {vacancy}
    API->>DB: check existing Application(vacancy, caretaker=request.user)
    API->>DB: INSERT Application(status=pending, message optional)
    API-->>CT: 201 Application JSON
    CT->>API: GET /api/application/my-applications/
    API-->>CT: 200 [Application JSON with vacancy_title, caretaker_name]
```

Intended careseeker side, as written in `applications/views.py`:

1. `GET /api/application/vacancy-applications/` should list applications for the careseeker's vacancies. It filters on `vacancy__careseeker`, a field that does not exist on `Vacancy`, so the query fails at source level.
2. `POST /api/application/<pk>/accept/` should mark the application accepted and create an `Agreement` using `vacancy`, `caretaker`, `careseeker`, `start_date`, and `end_date`. `Vacancy` has no `careseeker`, and `Agreement` has neither `start_date` nor `end_date`; the flow is broken.
3. `POST /api/application/<pk>/reject/` sets status to `rejected` after checking `application.vacancy.careseeker`, which also fails.

The caretaker frontend checks `res.status === 200` after apply, while DRF `CreateAPIView` returns `201`. The record is created, but no success toast is shown.

## Agreement flow

```mermaid
flowchart LR
    APP["Application accepted"] -. "broken field references" .-> AGR["Agreement row"]
    TP["AgreementTemplate"] --> GEN["POST /api/agreement/generate/"]
    GEN --> AGR
    AGR --> ACC["POST /api/agreement/accept/id/"]
    ACC --> ACTIVE["agreement_status=active, caretaker_accepted=True"]
```

- Generation reads `vacancy_id`, `caretaker_id`, `template_id`, `agreed_price`, `start_date`, `end_date`, `tasks`, `timing`.
- It looks up `UserProfile(caretaker_id=...)` although `UserProfile` has no `caretaker_id`.
- It formats `template.body` with the supplied values. Missing placeholders or unexpected braces in templates will raise errors; no validation exists.
- It creates an `Agreement` with `vacancy`, `caretaker` (a `UserProfile`), `careseeker=request.user`, `template`, `final_text`, and `agreed_price`. No `Application` is linked and no date fields are persisted.
- The caretaker acceptance endpoint sets `caretaker_accepted=True` and `agreement_status="active"` if `agreement.caretaker.user == request.user`.

There is no endpoint to complete or terminate an agreement, no agreement listing, and no frontend flow.

## Document verification flow

```mermaid
sequenceDiagram
    participant U as Authenticated user (API client)
    participant DV as documents user views
    participant CL as Cloudinary
    participant DB as PostgreSQL
    participant AD as Admin UI
    U->>DV: POST /api/document/upload/ multipart(document_type,file)
    DV->>CL: upload(file, folder=documents, resource_type=raw)
    CL-->>DV: secure_url
    DV->>DB: INSERT Document(status=pending)
    DV-->>U: 201 document
    AD->>DV: GET /api/document/admin/documents/pending/
    DV->>DB: SELECT pending documents + user
    DV-->>AD: 200 {count,documents}
    AD->>DV: PATCH /api/document/admin/documents/id/verify/ {status}
    DV->>DB: UPDATE Document.status
    DV-->>AD: 200 {success,document_id,status}
```

- Re-upload deletes the old Cloudinary file, uploads a new one, resets status to `pending`, and clears review metadata.
- Delete removes the Cloudinary asset and the row, scoped to the owning user.
- Verification does not update `User.is_verified`, `User.status`, `UserProfile.verification_status`, or document `reviewed_at`/`reviewed_by`.
- The pending-documents endpoint uses `IsAuthenticated` plus a custom `IsAdminUserOnly` permission that allows every safe method. Any authenticated user can therefore call the GET endpoint unless another layer intervenes.

## Location and search flow

1. An authenticated user posts `latitude`, `longitude`, and optional `address` to `/api/location/set/`. `get_or_create` creates or retrieves the `location.Location` row, then the serializer validates and updates it.
2. `GET /api/search/caretakers/` requires a location for the requesting user.
3. It starts from `UserProfile`, optionally filters rate, rating, and availability, then computes Haversine distance from the requester's `location.Location` to each caretaker's `location.Location`.

Current source-level failures in search and profile access:

- `filter_by_rating` filters `rating__gte`; `UserProfile` has `avg_rating`, not `rating` (triggered only when `min_rating` is supplied).
- Result construction reads `caretaker.caretaker_id` and `caretaker.rating`, neither of which exists on `UserProfile`.
- The serializer requires `caretaker_id`, `rating`, `hourly_rate`, `distance_km`, and `address`.
- Profile views read `Location.name` and `Location.latitude`/`longitude` from `location.Location`, which has `address`, `latitude`, and `longitude` but no `name`.

## Review flow (not mounted)

The code in `reviews/` describes the following intended flow, but `/api/reviews/` is not included in `djangoserver/urls.py`.

```mermaid
flowchart TD
    R["POST /api/reviews/reviews/"] --> S["Validate ReviewSerializer"]
    S --> ROLE["can_review_role: caretaker <-> careseeker"]
    ROLE --> ELIG["get_completed_agreement(reviewer,reviewee,job)"]
    ELIG --> WIN["can_submit_review: within 2 days of agreement.completed_at"]
    WIN --> SAVE["Save Review(reviewer=request.user, is_visible default False)"]
    SAVE --> VIS["update_review_visibility(job)"]
    SAVE --> RATE["update_user_rating(reviewee)"]
```

Source-level mismatches:

- `get_completed_agreement` filters `Agreement.status="completed"` and `application__vacancy`; the model has `agreement_status` and no `application` relation.
- `can_submit_review` reads `agreement.completed_at`, which does not exist.
- `update_user_rating` calls `UserProfile.objects.get_or_create(user=user)`; `hourly_rate` is required with no default, so creating a missing profile will fail.
- `ReviewCreateAPIView` calls `update_review_visibility(review.job)`, passing a `Vacancy`; the helper filters `Review.objects.filter(job=job)`, which is structurally acceptable, though it expects a job identifier in the admin-triggered view.

## Disputes, payments, notifications

- **Disputes:** `Dispute` links to `Agreement`. Function views read/write via Django session auth and JSON request bodies. Ownership compares `agreement.caretaker` (a `UserProfile`) to `request.user` (a `User`), so caretaker ownership will not match. No frontend caller exists.
- **Payments:** no code creates or updates `EscrowTransaction` or `Payment`.
- **Notifications:** no code creates, reads, or updates `Notification`.
- **Messages:** no code creates or reads `Message`.
