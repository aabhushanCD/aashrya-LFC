# Setup and Installation

This document describes the commands and prerequisites implied by the repository configuration. The **frontend** install, lint, and production build have been verified in the current workspace. The **backend** clean install and startup remain unverified because of the blockers listed below.

## Prerequisites

| Requirement | Evidence | Notes |
|---|---|---|
| Python compatible with Django 6.0 | `Django==6.0` in `requirements.txt` | No Python version is pinned by the project. The analysis environment had Python 3.13.14 globally; no project virtual environment existed. |
| Node.js and npm compatible with Vite 7 | `vite ^7.2.4`, `package.json` | No `engines` field is declared. The analysis environment had Node.js 22.16.0. |
| PostgreSQL database reachable with SSL | `dj_database_url.parse(DATABASE_URL, ssl_require=True)` | No database URL, schema dump, seed data, or fixture is in the repository. |
| Cloudinary account and credentials | Document views call `cloudinary.uploader.upload` | No Cloudinary settings keys or environment variable names are referenced in code. Credential loading is **Needs Investigation**. |
| Backend `.env` file | `load_dotenv(BASE_DIR / ".env")` in `settings.py` | Located at `backend/djangoserver/.env`. It is currently tracked in Git with real-looking credentials; see the security warning in [Environment variables](environment-variables.md). |

## Current setup blockers

1. **Malformed and duplicated Python requirements.** `backend/djangoserver/requirements.txt` line 11 is `tzdata==2025.3asgiref==3.11.0`. Dependency installation from this file is expected to fail until the file is corrected. Duplicate pins also appear throughout the file.
2. **Exposed environment file / no template.** There is no `.env.example`. A tracked `.env` containing real-looking database and Cloudinary credentials exists; rotate and untrack it. Two variables cause an immediate `ValueError` at settings import if missing: `SECRET_KEY` and `DATABASE_URL`.
3. **No database bootstrap data.** There are no fixtures, seed scripts, data migrations, or registered Django admin models. A fresh database will have no roles, templates, or sample records beyond what commands create.
4. **`"services"` app entry has no source.** `INSTALLED_APPS` includes `"services"`, but the top-level `backend/djangoserver/services/` directory contains only stale `__pycache__` files in the inspected workspace. This may cause an app-loading error depending on import resolution; the exact startup result is **Needs Investigation** because dependencies were not installed.
5. **No test coverage to confirm behavior.** Backend test modules remain empty stubs and no frontend tests exist. Frontend lint and build pass, but runtime API flows require a running, migrated backend.

## Backend setup

Working directory for all backend commands: `backend/djangoserver/`.

### 1. Install Python dependencies

Documented command from the requirements file:

```powershell
python -m pip install -r requirements.txt
```

This command is **not expected to succeed as-is** because of the malformed line noted above. Fixing packaging is outside the scope of this documentation.

### 2. Configure environment variables

Use `backend/djangoserver/.env` (or provide equivalent environment variables) containing at minimum `SECRET_KEY` and `DATABASE_URL`. The existing tracked file contains live-looking credentials and should be rotated rather than reused. See [Environment variables](environment-variables.md) for exact behavior and validation. The database user must be able to run migrations and create tables. Because `ssl_require=True` is hard-coded, the connection must support SSL.

### 3. Apply database migrations

`manage.py` is the Django CLI entry point. Standard Django documented commands for the configured project are:

```powershell
python manage.py migrate
```

Migration files exist in `accounts`, `caretakers`, `vacancy`, `applications`, `agreement`, `documents`, `location`, `disputes`, `payments`, `notifications`, `reviews`, and `search`. There is no migration for `services` or `search.services`.

This command was **not executed**. Whether the migration graph applies cleanly to a fresh PostgreSQL database is **Needs Investigation**.

### 4. Seed demo data (recommended for local development)

An idempotent management command creates demo accounts, caretaker profiles, locations, vacancies, applications, one agreement, and verification documents:

```powershell
python manage.py seed_data
```

The command can be run repeatedly; it updates the seeded records by natural keys (phone, user + document type, vacancy owner + title, vacancy + applicant) and does not delete other users or records. It resets the passwords for the seeded phone numbers only.

| Role | Name | Phone | Password |
|---|---|---|---|
| Admin | Aashrya Admin | `9800000000` | `Admin@12345` |
| Careseeker | Anisha Sharma | `9811111111` | `Password@123` |
| Careseeker | Ramesh Thapa | `9811111112` | `Password@123` |
| Caretaker (verified) | Sita Gurung | `9822222222` | `Password@123` |
| Caretaker (verification pending/rejected document) | Bikash Karki | `9822222223` | `Password@123` |

Seeded data includes:

- 2 caretaker profiles and locations
- 4 vacancies across both careseekers (3 open, 1 closed)
- 4 applications (2 pending, 1 accepted, 1 rejected)
- 1 pending agreement for the accepted application
- 4 documents (2 approved, 1 pending, 1 rejected with a reason)

Seeded document records use Cloudinary's public demo sample image URL so previews work, but they are not real user uploads. These credentials are for local development only.

### 5. Start the development server

```powershell
python manage.py runserver
```

This serves the API at `http://localhost:8000/` by Django's default and is the origin expected by the frontend's hard-coded API base URL. Startup could not be verified in the analysis environment.

### 6. Create a Django admin user (optional)

No application models are registered in `admin.py` files and the custom user model is not registered, so this only provides access to Django's built-in group administration unless registrations are added. The command, if used, is the standard Django command:

```powershell
python manage.py createsuperuser
```

The custom manager uses `phone`, `email`, and `name` as required user fields; the interactive prompts may reflect `USERNAME_FIELD = 'phone'` and `REQUIRED_FIELDS = ['email', 'name']`. Because `create_superuser` does not set `role`, the created account keeps the default `role="careseeker"`; custom APIs that require `role == "admin"` will reject it until the role is updated in the database.

### 7. Run backend tests

```powershell
python manage.py test
```

The test command is implied by Django's `manage.py`; no custom test runner is configured. All discovered app test modules contain only placeholder `TestCase` imports with no test methods. See [Testing](development/testing.md).

## Frontend setup

Working directory for all frontend commands: `frontend/`.

### 1. Install dependencies

```powershell
npm install
```

`package-lock.json` is committed. Installation was executed successfully during the frontend rebuild; unused dependencies were pruned.

### 2. Start the development server

From `package.json` scripts:

```powershell
npm run dev
```

Vite's default dev port is 5173, which matches the backend's `CORS_ALLOWED_ORIGINS = ["http://localhost:5173"]`. The frontend calls `http://localhost:8000/api/`, so both servers must run with those origins.

### 3. Build for production

```powershell
npm run build
```

This runs `tsc -b && vite build`, typechecking the app and Vite config before creating the production bundle. No output directory customization is configured, so Vite's default `dist/` applies.

### 4. Preview the production build

```powershell
npm run preview
```

### 5. Lint

```powershell
npm run lint
```

This runs `eslint .` using the flat config in `eslint.config.js`, including TypeScript rules.

### 6. Typecheck

```powershell
npm run typecheck
```

This runs `tsc -b` against the app and Vite config projects. `npm run build` also runs this before building.

### 7. Run frontend tests

```powershell
npm test
```

This runs the Vitest suite.

### Available frontend scripts

| Script | Command | Verified source |
|---|---|---|
| `dev` | `vite` | `frontend/package.json` |
| `build` | `tsc -b && vite build` | `frontend/package.json` |
| `lint` | `eslint .` | `frontend/package.json` |
| `preview` | `vite preview` | `frontend/package.json` |
| `test` | `vitest run` | `frontend/package.json` |
| `typecheck` | `tsc -b` | `frontend/package.json` |

There is no `format` or `start` script.

## Environment-specific setup notes

- **Backend configuration:** `DEBUG`, `ALLOWED_HOSTS`, `CORS_ALLOWED_ORIGINS`, `CORS_ALLOW_ALL_ORIGINS`, `CSRF_TRUSTED_ORIGINS`, cookie security flags, and `DATABASE_SSL_REQUIRE` are environment-driven. Local defaults allow `127.0.0.1` and `localhost`; production should set explicit hosts, HTTPS, and secure cookies. See [Environment variables](environment-variables.md).
- **Frontend API URL:** `frontend/src/shared/services/apiEndpoints.ts` reads `VITE_API_BASE_URL` and falls back to `http://localhost:8000/api/`. Set `VITE_API_BASE_URL` in `frontend/.env.local` or the build environment to target another backend; include the `/api/` suffix.
- **CORS:** Defaults are restricted (`CORS_ALLOW_ALL_ORIGINS=False`, `CORS_ALLOWED_ORIGINS=http://localhost:5173`, credentials enabled). Set allowed origins through environment variables for deployed frontend domains.
- **No automatic setup:** There are no root npm scripts, Makefile, task runner, or setup script to start both applications together.
