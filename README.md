# Aashrya — Care Marketplace

[![CI](https://github.com/aabhushanCD/aashram-LFC/actions/workflows/ci.yml/badge.svg?branch=main)](https://github.com/aabhushanCD/aashram-LFC/actions/workflows/ci.yml)

Aashrya is a full-stack care marketplace connecting **careseekers** who need care with **caretakers** who provide it. Careseekers publish care vacancies and review applicants, caretakers apply and manage their professional profile and documents, and administrators verify documents and resolve disputes.

The repository contains a React single-page application in `frontend/` and a Django REST API in `backend/djangoserver/`.

## Features

### Careseeker

- Phone/password registration and login with role-based access
- Dashboard with vacancy, applicant, and status summaries
- Create, edit, open/close, and delete care vacancies
- Review applicants with profile summaries, contact details, and experience
- Accept an applicant and generate an agreement with terms (price, dates, schedule, tasks, special terms)
- Track agreements, confirm completion, terminate with a reason, and raise disputes
- Public user profile page and account/location settings

### Caretaker

- Dashboard with open roles, applications, profile strength, and verification status
- Search and filter vacancies; view full vacancy and careseeker details
- Apply with a message and track or withdraw applications
- Agreements: review terms, accept and start work, request completion
- Professional profile with experience, hourly rate, certifications, bio, and service location
- Upload, replace, and remove verification documents with rejection feedback
- Raise and track disputes

### Administrator

- Live dashboard with users, vacancies, documents, and active disputes
- User search/filter/list and detailed user profiles
- Document review queue with previews, approval, and rejection reasons
- Dispute queue with review, resolution notes, closure, and audit logging
- Verification status propagation to user profiles

### Shared

- Responsive role-based layout with navigation and account menu
- Reverse-geocoded current location detection
- Toast feedback, loading/error/empty states, confirmation modals
- Idempotent demo data seeding
- Feature-based frontend architecture and documented backend modules

## Tech Stack

| Layer | Technologies |
|---|---|
| Frontend | TypeScript 5, React 19, Vite 7, React Router 7, TanStack Query 5, Axios, Tailwind CSS 4, React Toastify, Lucide |
| Backend | Django 6, Django REST Framework, SimpleJWT cookie authentication, PostgreSQL, Cloudinary, WhiteNoise, Gunicorn |
| Testing | Django test runner, Vitest, Testing Library, jsdom |
| CI/CD | GitHub Actions, CodeQL, Dependabot, Docker, Nginx, GHCR |
| Integrations | Cloudinary for document storage, OpenStreetMap Nominatim for reverse geocoding |

## Getting Started

### Prerequisites

- Python 3.12+ (project targets Python 3.13)
- Node.js 20.19+ / 22+ and npm
- PostgreSQL database reachable over SSL for production-like setups
- Cloudinary account for document uploads (optional for non-document flows)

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

Edit `backend/djangoserver/.env` with `SECRET_KEY`, `DATABASE_URL`, and (for document uploads) Cloudinary credentials. For local development against plain HTTP, keep `DEBUG=True` and cookie security set to `False` as shown in the example.

Apply migrations and seed demo data:

```powershell
python manage.py migrate
python manage.py seed_data
python manage.py runserver
```

Backend runs at `http://localhost:8000/`. Health check: `http://localhost:8000/healthz/`.

### 2. Frontend

In a second terminal:

```powershell
cd frontend
npm ci
Copy-Item .env.example .env.local   # optional; defaults to http://localhost:8000/api/
npm run dev
```

Frontend runs at `http://localhost:5173/`.

## Demo Accounts

`python manage.py seed_data` creates these local-development accounts and related profiles, vacancies, applications, agreements, disputes, and documents. The command is idempotent and safely updates seeded records.

| Role | Name | Phone | Password |
|---|---|---|---|
| Admin | Aashrya Admin | `9800000000` | `Admin@12345` |
| Careseeker | Anisha Sharma | `9811111111` | `Password@123` |
| Careseeker | Ramesh Thapa | `9811111112` | `Password@123` |
| Caretaker | Sita Gurung | `9822222222` | `Password@123` |
| Caretaker | Bikash Karki | `9822222223` | `Password@123` |

Seeded data includes pending, active, and completed agreements, disputes in open/under-review/resolved states, and documents in approved/pending/rejected states.

## Verification

### Backend

```powershell
cd backend/djangoserver
..\venv\Scripts\python.exe manage.py check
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
| [CI](.github/workflows/ci.yml) | PostgreSQL-backed backend checks/tests, frontend lint/tests/build, dependency audits |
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
│   └── venv/                      # local virtual environment (ignored)
├── frontend/
│   ├── src/
│   │   ├── app/                   # TypeScript routes, guard, 404
│   │   ├── features/              # auth, landing, careseeker, caretaker, admin, agreements, disputes, location, profile, vacancies, applications
│   │   ├── features/*/types/      # feature-owned domain and API types
│   │   └── shared/                # typed UI components, layout, API client, generic API types, constants, utilities
│   ├── Dockerfile / nginx.conf
│   └── package.json
├── docs/                          # full project documentation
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
- [Database Schema](docs/database/schema-and-relationships.md)
- [Frontend Overview](docs/frontend/frontend-overview.md)
- [Module Documentation](docs/modules/module-documentation.md)
- [Testing](docs/development/testing.md)
- [Deployment Guide](docs/deployment/deployment-guide.md)
- [Implementation Status](docs/project-status/implementation-status.md)
- [Known Issues](docs/project-status/known-issues.md)
- [Roadmap](docs/project-status/roadmap.md)
- [Changelog](docs/CHANGELOG.md)

## Current Limitations

- Reviews are modeled and partly implemented but not exposed in the active API/UI.
- Payments/escrow, messaging, and notification UI are not implemented; notifications are currently stored for admins when disputes are created.
- Caretaker search remains incomplete and is not exposed in the frontend.
- End-to-end browser tests are not yet part of CI.
- `.env` must never be committed; use `.env.example` and deployment secrets.
- Previously committed credentials should be rotated before any public production deployment.

## License

No license file is currently included in this repository.
