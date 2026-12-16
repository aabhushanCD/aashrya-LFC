# Missing Features

This list covers functionality that is either absent from the codebase or represented only by models/placeholders. It excludes optional enhancements; items here are gaps relative to the workflows already implied by the application.

## Core marketplace workflow

| Missing capability | Current state | Evidence |
|---|---|---|
| Careseeker vacancy management UI | Backend CRUD exists; only vacancy creation UI exists | `CreatePost.jsx` is the only careseeker feature; no list/edit/delete screens |
| Careseeker applicant viewer | `ApplicationViewer.jsx` renders plain text; `/careseeker/applicants` route is guarded but empty | `applications/views.py` list endpoint is broken |
| Working accept/reject application actions | Backend views exist but use missing fields; no UI | `applications/views.py` |
| End-to-end agreement creation from an accepted application | Both accept and generate paths are broken/unlinked | `applications/views.py`, `agreement/views.py` |
| Agreement viewing and lifecycle management | No list/detail UI or API; no complete/terminate operations; the model has no start/end dates | `agreement/` |
| Job/vacancy detail page | `/care-request/:id` is a static mock; "View Details" buttons do nothing | `CareRequestDetails.jsx`, `VacancyCard.jsx` |
| Careseeker manage-request flow | Placeholder page and no API; `CareRequest` has no views | `ManageCareRequest.jsx`, `accounts/models.py` |
| Role-appropriate landing after login | No route for `/careseeker-dashboard`; careseeker lands on blank route | `SignIn.jsx`, `App.jsx` |

## Trust, verification, and profile

| Missing capability | Current state | Evidence |
|---|---|---|
| Caretaker profile viewing and editing | Form is UI-only; update serializer is invalid | `Proile.jsx`, `caretakers/serializers.py` |
| User document upload/status UI | Admin review UI exists; no caretaker/user upload page | Only admin document screens under `pages/admin` |
| Verification propagation | Approving a document does not mark user/profile verified or store reviewer metadata | `documents/views/admin_views.py` |
| Availability management | `Availability` model read by search; no write API/UI | `accounts/models.py`, `search/filters.py` |
| Profile picture upload | Input exists in profile form with no handling; no model field or API | `Proile.jsx` |
| Location capture UI and caretaker search UI | Location endpoint exists; no frontend usage | `location/urls.py` only |

## Reviews, safety, and communication

| Missing capability | Current state | Evidence |
|---|---|---|
| Exposed review APIs | URL include commented out; services mismatch models | `djangoserver/urls.py`, `reviews/` |
| Review UI and rating display from live data | No review components; caretaker profile rating is not shown from a review API | `frontend/src/features/caretaker/pages` |
| Scheduled review visibility activation | Helper and view exist but view not routed and no scheduler | `reviews/views.py` |
| Functional disputes | Backend only, session-only, ownership mismatch; no UI | `disputes/` |
| Notifications | Model only; bell badge is hard-coded | `notifications/models.py`, `CareTakerDashboard.jsx` |
| Messaging/chat | `Message` model only; message icon is hard-coded | `reviews/models.py`, `CareTakerDashboard.jsx` |
| Admin action audit logging | `AdminActionLog` model never written | `accounts/models.py` |

## Payments

| Missing capability | Current state |
|---|---|
| Payment/escrow APIs and UI | Models only (`EscrowTransaction`, `Payment`); no views, URLs, provider, or frontend |
| Payouts, refunds, fee handling, payment state transitions | No code |
| Earnings reporting | Hard-coded demo data in caretaker dashboard |

## Administration

| Missing capability | Current state |
|---|---|
| Real admin analytics | All chart/top-list data is hard-coded |
| User verification/suspension actions | Admin views are read-only except document status |
| Admin management of agreement templates | No API or Django admin registration |
| Admin domain model management | No app models registered in Django admin |
| Working admin navigation for Care Seekers, Services, Profile, and Dashboard logo | Links exist, routes do not |

## Platform and operations

| Missing capability | Current state |
|---|---|
| Refresh-token endpoint/flow | Refresh cookie issued but never used; no refresh URL |
| Token revocation/blacklist | Settings enabled but blacklist app not installed; logout only deletes cookies |
| Password reset/change and email verification | No endpoints, templates, or UI |
| Rate limiting/lockout | No DRF throttling or login protection |
| Server-side password validation | Validators configured in settings but not invoked during registration |
| API schema/documentation tooling | No OpenAPI/drf-spectacular configuration |
| Real-time transport | No channels/websocket/SSE setup |
| Background job processing | No Celery/RQ/scheduler |
| Automated tests | Only empty Django test stubs; no frontend tests |
| CI/CD and deployment configuration | No workflows, containers, process manager, or production settings |
| Environment template | No `.env.example`; Cloudinary configuration unspecified |
| Frontend environment configuration | API URL hard-coded |
| 404/not-found page and global error handling | No catch-all route or error boundary |
| Mobile admin navigation | Admin sidebar hidden below `lg` with no replacement |
