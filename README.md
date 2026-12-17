# Aashrya — Care Marketplace

[![CI](https://github.com/aabhushanCD/aashram-LFC/actions/workflows/ci.yml/badge.svg?branch=main)](https://github.com/aabhushanCD/aashram-LFC/actions/workflows/ci.yml)

Aashrya is a full-stack care marketplace connecting **careseekers** who need care with **caretakers** who provide it. Careseekers publish care vacancies, review applicants, fund escrow, and manage agreements; caretakers apply, manage their professional profile and availability, communicate, complete agreements, and request payouts; administrators verify documents, resolve disputes, and monitor escrow/payments and payouts.

The repository contains a React single-page application in `frontend/` and a Django REST API in `backend/djangoserver/`.

## Screenshots

| Landing | Careseeker dashboard |
|---|---|
| ![Landing page](docs/screenshots/landing.png) | ![Careseeker dashboard](docs/screenshots/careseeker-dashboard.png) |

| Find caretakers | Caretaker dashboard |
|---|---|
| ![Find caretakers](docs/screenshots/find-caretakers.png) | ![Caretaker dashboard](docs/screenshots/caretaker-dashboard.png) |

| Caretaker earnings & payouts | Admin dashboard |
|---|---|
| ![Caretaker earnings](docs/screenshots/caretaker-earnings.png) | ![Admin dashboard](docs/screenshots/admin-dashboard.png) |

| Admin payments & escrow | Admin payouts |
|---|---|
| ![Admin payments and escrow](docs/screenshots/admin-payments.png) | ![Admin payouts](docs/screenshots/admin-payouts.png) |

## Features

### Careseeker

- Phone/password registration and login with email verification, role-based access, password reset, and account password change
- Live dashboard with vacancy, applicant, and status summaries
- Create, edit, open/close, and delete care vacancies
- Review applicants with profile summaries, contact details, ratings, and experience
- Find nearby caretakers by distance, hourly rate, rating, day, and time
- Accept an applicant and generate an agreement with terms (price, dates, schedule, tasks, special terms)
- Fund agreements through escrow using configured payment providers (Khalti, eSewa, Stripe, or local Sandbox)
- Track agreements, confirm completion, release escrow manually, terminate with a reason, and raise disputes
- Message the caretaker inside an agreement; receive live notifications and review requests
- Leave reviews after completed agreements
- Public profile, profile photo, account/location settings, and password change

### Caretaker

- Dashboard with open roles, applications, profile strength, and verification status
- Search and filter vacancies; view full vacancy and careseeker details; apply with a message
- Track or withdraw applications
- Agreements: review terms, accept (agreement moves to awaiting escrow funding), start work only after escrow is funded, request completion
- Message careseekers, receive live notifications, and leave reviews after completion
- Professional profile with experience, hourly rate, certifications, bio, profile photo, location, and weekly availability
- Upload, replace, and remove verification documents with rejection feedback
- Earnings and payout requests with available/released/held balance tracking and payout history
- Raise and track disputes

### Administrator

- Live platform overview with real user, vacancy, document, dispute, and escrow metrics
- User search/filter/list and detailed user profiles
- Account actions: suspend/reactivate and verify/unverify with audit logging
- Document review queue with previews, approval, rejection reasons, and verification propagation
- Dispute queue with review, resolution notes, closure, and audit logging
- Payments & escrow monitoring: filters, summary balances, payment attempt history, manual release and refund actions
- Payout management: review caretaker payout requests, mark processing/paid, reject with reason, audit logged
- Agreement template management with active-template selection
- Django admin registrations for domain models

### Payments, trust, and communication

- Pluggable payment gateway adapter architecture with Khalti, eSewa, Stripe, and a local Sandbox adapter for offline testing
- Escrow-gated workflow: caretaker accepts → agreement `awaiting_payment` → payment verified → escrow `held` and agreement `active`
- Payment verification, escrow release/refund, platform fee configuration, and admin audit logs
- Reviews and ratings with eligibility checks, edit/delete windows, and delayed/mutual visibility (Celery Beat scheduled task + management command)
- Notifications, in-agreement messaging, and disputes with admin resolution (SSE streams with polling fallback)
- Resend email delivery for verification and password reset, with DEBUG console fallback
- DRF throttling scopes and phone-based login lockout backed by configurable cache (LocMem or Redis)

### Shared platform

- Responsive role-based layout with navigation, notification bell, and account menu
- Reverse-geocoded current location detection
- Toast feedback, loading/error/empty states, confirmation modals, and global error boundary
- OpenAPI schema and Swagger/ReDoc docs via `drf-spectacular`
- Idempotent demo data seeding
- Feature-based frontend architecture and documented backend modules

## Tech Stack

| Layer | Technologies |
|---|---|
| Frontend | TypeScript 5, React 19, Vite 7, React Router 7, TanStack Query 5, Axios, Tailwind CSS 4, React Toastify, Lucide |
| Backend | Django 6, Django REST Framework, SimpleJWT cookie authentication, PostgreSQL, Cloudinary, WhiteNoise, Gunicorn |
| Background jobs | Celery 5 + Redis broker, Celery Beat |
| API docs | drf-spectacular (OpenAPI 3, Swagger UI, ReDoc) |
| Integrations | Cloudinary (documents/avatars), Resend (email), OpenStreetMap Nominatim (reverse geocoding), Khalti / eSewa / Stripe payment adapters |
| Testing | Django test runner, Vitest, Testing Library, jsdom |
| CI/CD | GitHub Actions, CodeQL, Dependabot, Docker, Nginx, GHCR |

## Getting Started

### Prerequisites

- Python 3.12+ (project targets Python 3.13)
- Node.js 20.19+ / 22+ and npm
- PostgreSQL database reachable over SSL for production-like setups (SQLite is supported for local development)
- Redis for Celery worker/beat and optional shared cache/throttling in multi-worker deployments
- Cloudinary account for document/photo uploads (optional for non-document flows)
- Resend API key for verification/reset emails (optional locally; DEBUG logs email content when unavailable)
- Payment provider credentials (optional; Sandbox provider is enabled automatically in `DEBUG`)

### 1. Backend

```powershell
cd backend
python -m venv venv
.\venv\Scripts\Activate.ps1        # Windows PowerShell
# source venv/bin/activate         # macOS/Linux

python -m pip install -r djangoserver/requirements.txt
cd djangoserver
Copy-Item .env.example .env        # cp .env.example .env on macOS/Linux
```

Edit `backend/djangoserver/.env` with at least `SECRET_KEY` and `DATABASE_URL`. Optional integrations are documented in `.env.example`: Cloudinary (`CLOUDINARY_URL` or `CLOUDINARY_NAME`/`API_KEY`/`API_SECRET`), Resend (`RESEND_API_KEY`, `EMAIL_FROM`, `FRONTEND_URL`), payment gateways (`KHALTI_*`, `ESEWA_*`, `STRIPE_*`, `SANDBOX_*`), Celery/Redis, and throttle/lockout settings.

Apply migrations and seed demo data:

```powershell
python manage.py migrate
python manage.py seed_data
python manage.py runserver
```

Backend runs at `http://localhost:8000/`. Health check: `http://localhost:8000/healthz/` (or `/health/`).

Optional background jobs (scheduled review visibility):

```powershell
celery -A djangoserver worker -l info
celery -A djangoserver beat -l info
```

See [Background Jobs](docs/development/background-jobs.md). Without a worker/beat, run `python manage.py update_review_visibility` manually.

### 2. Frontend

In a second terminal:

```powershell
cd frontend
npm ci
Copy-Item .env.example .env.local   # optional; defaults to http://localhost:8000/api/
npm run dev
```

Frontend runs at `http://localhost:5173/`.

### API documentation

With the backend running:

- OpenAPI schema: `http://localhost:8000/api/schema/`
- Swagger UI: `http://localhost:8000/api/schema/swagger-ui/`
- ReDoc: `http://localhost:8000/api/schema/redoc/`

## Demo Accounts

`python manage.py seed_data` creates these local-development accounts and related profiles, vacancies, applications, agreements (including funded escrow/payment records), disputes, and documents. The command is idempotent and safely updates seeded records.

| Role | Name | Phone | Password |
|---|---|---|---|
| Admin | Aashrya Admin | `9800000000` | `Admin@12345` |
| Careseeker | Anisha Sharma | `9811111111` | `Password@123` |
| Careseeker | Ramesh Thapa | `9811111112` | `Password@123` |
| Caretaker | Sita Gurung | `9822222222` | `Password@123` |
| Caretaker | Bikash Karki | `9822222223` | `Password@123` |

## Verification

### Backend

```powershell
cd backend/djangoserver
..\venv\Scripts\python.exe manage.py check
..\venv\Scripts\python.exe manage.py makemigrations --check --dry-run
..\venv\Scripts\python.exe manage.py spectacular --file schema.yml --validate
..\venv\Scripts\python.exe manage.py test
```

For local SQLite tests when PostgreSQL is not available, set `DATABASE_URL=sqlite:///...`, `DATABASE_SSL_REQUIRE=False`, and a test `SECRET_KEY` in the shell environment before running `manage.py test`.

### Frontend

```powershell
cd frontend
npm run typecheck
npm run lint
npm test
npm run build
```

## CI/CD

| Workflow | Purpose |
|---|---|
| [CI](.github/workflows/ci.yml) | PostgreSQL-backed backend checks/tests/schema validation, frontend lint/typecheck/tests/build, dependency audits, tracked-secret file check |
| [CD](.github/workflows/cd.yml) | Builds/pushes backend and frontend images to GHCR, optional Render deploy hooks, `/healthz/` smoke test |
| [CodeQL](.github/workflows/codeql.yml) | Static security analysis for Python and JavaScript/TypeScript |
| Dependabot | Weekly updates for npm, pip, GitHub Actions, and Docker |

`main` is protected: pull requests, conversation resolution, and required checks (`Backend`, `Frontend`, `Security`) must pass. CD deployment hooks are optional until configured through the `production` GitHub Environment:

- Secrets: `RENDER_BACKEND_DEPLOY_HOOK`, `RENDER_FRONTEND_DEPLOY_HOOK`
- Variables: `VITE_API_BASE_URL`, `BACKEND_HEALTH_URL`

See the [Deployment Guide](docs/deployment/deployment-guide.md) for production environment requirements.

## Project Structure

```text
.
├── .github/workflows/             # CI, CD, CodeQL, Dependabot, CODEOWNERS, PR template
├── backend/
│   ├── djangoserver/              # Django project, apps, tests, migrations, Dockerfile
│   │   ├── accounts/              # users, auth, email verification, password reset, throttling
│   │   ├── caretakers/            # profiles, availability, avatars, admin user actions
│   │   ├── vacancy/ applications/ agreement/ disputes/
│   │   ├── payments/              # gateways, escrow, payments, earnings, payouts
│   │   ├── reviews/               # reviews, messaging, Celery visibility task
│   │   ├── notifications/         # notifications + SSE stream
│   │   └── documents/ location/ search/ utils/
│   └── venv/                      # local virtual environment (ignored)
├── frontend/
│   ├── src/
│   │   ├── app/                   # routes, guards, error boundary, 404
│   │   ├── features/              # auth, landing, careseeker, caretaker, admin, agreements, disputes, payments, reviews, messages, notifications, search, profile, vacancies, applications
│   │   └── shared/                # UI components, layout, API client, constants, utilities
│   ├── Dockerfile / nginx.conf
│   └── package.json
├── docs/                          # full project documentation
│   └── screenshots/               # README UI screenshots
├── README.md
└── requirements*.txt (under backend/djangoserver)
```

## Documentation

Start with [docs/README.md](docs/README.md).

- [Project Overview](docs/project-overview.md)
- [Architecture](docs/architecture.md)
- [Setup and Installation](docs/setup-and-installation.md)
- [Environment Variables](docs/environment-variables.md)
- [API Reference](docs/backend/api-reference.md)
- [Payment Gateways & Escrow](docs/backend/payment-gateways.md)
- [Authentication & Authorization](docs/backend/authentication-and-authorization.md)
- [Real-time SSE](docs/backend/real-time-sse.md)
- [Background Jobs](docs/development/background-jobs.md)
- [Database Schema](docs/database/schema-and-relationships.md)
- [Frontend Overview](docs/frontend/frontend-overview.md)
- [Module Documentation](docs/modules/module-documentation.md)
- [Testing](docs/development/testing.md)
- [Deployment Guide](docs/deployment/deployment-guide.md)
- [Implementation Status](docs/project-status/implementation-status.md)
- [Known Issues](docs/project-status/known-issues.md)
- [Missing Features](docs/project-status/missing-features.md)
- [Roadmap](docs/project-status/roadmap.md)
- [Changelog](docs/CHANGELOG.md)

## Current Limitations

- **Payout transfers are manual:** caretakers request payouts and admins mark requests processing/paid/rejected; actual bank/eSewa/Khalti transfers are performed outside the app.
- **Khalti/eSewa refunds are manual:** Stripe refunds and Sandbox refunds are supported via API; Khalti/eSewa refunds must be completed in their dashboards.
- **SSE is used instead of WebSocket:** notifications and agreement messages use Server-Sent Events with polling fallback; long-lived streams occupy a sync WSGI worker.
- **Celery requires Redis + worker/beat processes:** scheduled review visibility only runs automatically when Beat and a worker run; `manage.py update_review_visibility` is available as a fallback.
- **End-to-end browser tests** are not yet part of CI; frontend coverage is focused on utilities and components.
- **Payment provider sandbox availability:** eSewa's test host `rc-epay.esewa.com.np` may be unreachable on some networks; use the local Sandbox gateway for offline testing.
- **Secrets:** never commit `.env` files; use `.env.example` and deployment environment variables. CI rejects tracked `.env`/`.sqlite3` files. Dev credentials previously found in history were removed from branch history; rotate any real credentials before public production use.

## License

No license file is currently included in this repository.
