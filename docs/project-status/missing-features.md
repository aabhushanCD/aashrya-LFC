# Missing Features

This list covers functionality that is either absent from the codebase or represented only by models/placeholders. It excludes optional enhancements; items here are gaps relative to the workflows already implied by the application.

Last verified against the codebase after the reviews, notifications, messaging, payments gateway adapters, availability, profile photo, admin actions, agreement templates, admin registration, auth refresh/blacklist, password validation, and error boundary work.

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
| Caretaker payouts and earnings reporting | No payout/transfer API or earnings reporting; escrow release marks funds released but no settlement/payout execution; caretaker dashboard shows live job/application stats only |
| Khalti/eSewa automated refunds | Refund adapter implemented for Stripe; Khalti/eSewa adapters raise unsupported and refunds must be handled in the provider dashboard |

## Platform and operations

| Missing capability | Current state |
|---|---|
| Password reset/change and email verification | No endpoints, templates, or UI |
| Rate limiting/lockout | No DRF throttling or login protection |
| API schema/documentation tooling | No OpenAPI/drf-spectacular configuration |
| Real-time transport | No channels/websocket/SSE setup |
| Background job processing | No Celery/RQ/scheduler (needed for scheduled review visibility and future async work) |
| Automated tests | Backend covers marketplace, reviews, notifications, availability, profile photo, admin actions, search, agreement templates, and auth rotation/blacklist; several app test files remain empty stubs. Frontend has a few utility/component tests only |
