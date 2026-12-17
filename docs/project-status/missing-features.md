# Missing Features

This list covers functionality that is either absent from the codebase or represented only by models/placeholders. It excludes optional enhancements; items here are gaps relative to the workflows already implied by the application.

Last verified against the codebase after the reviews, notifications, messaging, payments gateway adapters, escrow work gating, earnings/payout workflow, availability, profile photo, admin actions, agreement templates, admin registration, auth refresh/blacklist, email verification, password reset/change, throttling/lockout, API schema/documentation tooling, expanded backend/frontend tests, password validation, and error boundary work.

## Core marketplace workflow

| Missing capability | Current state | Evidence |
|---|---|---|
| Careseeker manage-request flow | `CareRequest` exists as a model with no views, URLs, or UI; the workflow appears superseded by `Vacancy` + `Application` + `Agreement` | `accounts/models.py` (`CareRequest`) |

## Reviews, safety, and communication

| Missing capability | Current state | Evidence |
|---|---|---|
| Automated review visibility scheduling | Review APIs, UI, and ratings are live; visibility update view and management command exist, but nothing runs them on a schedule | `reviews/views.py`, `reviews/management/commands/update_review_visibility.py` |

## Payments

| Missing capability | Current state |
|---|---|
| Automated payout transfers | Earnings reporting, caretaker payout requests, and admin processing (processing/paid/rejected with audit logs) exist; actual transfer to eSewa/Khalti/bank is tracked manually by admins |
| Khalti/eSewa automated refunds | Refund adapter implemented for Stripe; Khalti/eSewa adapters raise unsupported and refunds must be handled in the provider dashboard |

## Platform and operations

| Missing capability | Current state |
|---|---|
| Real-time transport | No channels/websocket/SSE setup |
| Background job processing | No Celery/RQ/scheduler (needed for scheduled review visibility and future async work) |
| Automated tests | Backend covers marketplace, reviews, notifications, availability, profile photo, admin actions, search, agreement templates, auth, payments, location, vacancy, applications, documents, and schema generation; remaining empty stubs are disputes/services/search.services. Frontend has utility and ErrorBoundary tests (9 tests total) |
