# Deployment Guide

**Current status:** CI, container builds, and a provider-neutral CD pipeline now exist under `.github/workflows/` with Dockerfiles for both applications. A production hosting provider still needs to be configured through GitHub Environments and deploy hooks.

## Automated CI/CD

| Workflow | Trigger | Purpose |
|---|---|---|
| `.github/workflows/ci.yml` | Pull requests, pushes to `main`, manual | Backend checks/tests against PostgreSQL 16; frontend lint/tests/build + artifact; dependency audits |
| `.github/workflows/cd.yml` | Successful CI on `main` or manual | Builds/pushes backend and frontend images to GHCR; triggers optional Render deploy hooks; post-deploy health smoke test |
| `.github/workflows/codeql.yml` | PRs, `main`, weekly | CodeQL analysis for JavaScript/TypeScript and Python |
| `.github/dependabot.yml` | Weekly | Updates npm, pip, GitHub Actions, and Docker dependencies |

### Required GitHub configuration for CD

GitHub Environment: `production` (recommended with required reviewers).

Secrets:

- `RENDER_BACKEND_DEPLOY_HOOK` — optional Render deploy hook URL for the backend service.
- `RENDER_FRONTEND_DEPLOY_HOOK` — optional Render deploy hook URL for the frontend service.

Variables:

- `VITE_API_BASE_URL` — public API base URL baked into the frontend image at build time (include `/api/`).
- `BACKEND_HEALTH_URL` — public URL of `/healthz/` used for post-deploy smoke checks.

If deploy-hook secrets or the health URL are not configured, the CD job safely skips those deployment steps while still publishing images to GHCR (`ghcr.io/<owner>/aashrya-backend:<sha>` and `ghcr.io/<owner>/aashrya-frontend:<sha>`).

Container builds:

- `backend/djangoserver/Dockerfile` runs migrations and Gunicorn, serves collected static files through WhiteNoise, and exposes `/healthz/`.
- `frontend/Dockerfile` builds with Vite and serves the SPA through Nginx with history fallback.

Backend production environment must include `SECRET_KEY`, `DATABASE_URL`, `DEBUG=False`, `ALLOWED_HOSTS`, `CORS_ALLOWED_ORIGINS`, `CSRF_TRUSTED_ORIGINS`, `COOKIE_SECURE=True`, `SESSION_COOKIE_SECURE=True`, `CSRF_COOKIE_SECURE=True`, and Cloudinary credentials.

## Original baseline deployment gaps

## What exists

| Concern | Current configuration |
|---|---|
| Frontend build | Vite production build via `npm run build` → default `dist/` |
| Frontend runtime | Nginx container serving the Vite build with SPA fallback (`frontend/Dockerfile`, `frontend/nginx.conf`) |
| Backend runtime | Standard Django WSGI (`djangoserver.wsgi.application`) and ASGI (`djangoserver.asgi.application`) entry points |
| Backend web server | Gunicorn via `backend/djangoserver/Dockerfile` |
| Static files | `STATIC_ROOT` set and WhiteNoise middleware added; collected during image build |
| Media files | Not served locally; documents are stored in Cloudinary and URLs are saved in the database |
| Database | External PostgreSQL via mandatory `DATABASE_URL`, SSL required, `conn_max_age=600` |
| Containerization | Backend and frontend Dockerfiles; images built/pushed by CD workflow |
| Process management | No Procfile, systemd unit, gunicorn/uvicorn dependency, or platform config |
| CI/CD | GitHub Actions workflows for CI, CD, CodeQL; images published to GHCR |
| Reverse proxy / TLS | No configuration or documentation |

## Build and run commands present in the repository

Backend (from `backend/djangoserver/`):

```powershell
python manage.py migrate
python manage.py runserver
```

Frontend (from `frontend/`):

```powershell
npm run build
npm run preview
```

Backend production dependencies now include Gunicorn and WhiteNoise with `collectstatic` run in the Docker image build. The container command runs migrations before starting Gunicorn.

## Production blockers

1. **Production environment values:** settings now read `DEBUG`, hosts, CORS, cookies, and DB SSL from environment variables, but each hosting environment must set them correctly; defaults are secure (`DEBUG=False`, secure cookies) while local `.env.example` documents development overrides.
2. **Hosting deployment target:** GHCR images are built, but Render deploy hooks/production environment secrets and variables must be configured to deploy automatically.
3. **Reverse proxy/TLS and domain setup:** configure HTTPS, `CSRF_TRUSTED_ORIGINS`, CORS, and `VITE_API_BASE_URL` for the real hosts.
4. **Cloudinary configuration:** `.env.example` uses `CLOUDINARY_URL`; confirm the deployed SDK reads the configured credentials before enabling uploads.
5. **Backend startup static check:** the `"services"` app entry remains in `INSTALLED_APPS` without tracked source; verify container startup logs in the target environment.
6. **Credentials hygiene:** rotate the credentials that were previously committed in `.env` and keep `.env` untracked; use GitHub/hosting secrets.
7. **Observability:** `/healthz/` exists, but logging, monitoring, backups, and error reporting still need production configuration.

## Security hardening required before exposure

- Require secret values from a secure environment store; rotate any development secret.
- Set `DEBUG = False`, configure allowed hosts explicitly, and serve over HTTPS.
- Set `AUTH_COOKIE_SECURE = True`; evaluate `SameSite` and CSRF posture for the chosen origins.
- Restrict CORS to the deployed frontend origin only; remove allow-all origins.
- Fix the authorization issues in [Authentication and authorization](../backend/authentication-and-authorization.md), especially admin self-registration and pending document access.
- Add rate limiting to authentication and upload endpoints.
- Ensure document upload validation (size, type, content) and safe handling of Cloudinary URLs before public use.
- Do not deploy payment features until they are implemented and reviewed.

## Deployment readiness summary

| Area | Ready? |
|---|---|
| Source control | Yes; repository is under Git |
| Build manifests | Present for frontend; backend requirements need correction |
| Environment configuration | No template; Cloudinary unclear |
| Database setup | Configuration path exists; unverified migrations and no seed/admin setup |
| Production server configuration | Missing |
| CI/CD | Workflows and images ready; hosting deployment target/secrets still needed |
| Observability | Health check exists; logging/monitoring still missing |
| Security hardening | Environment-driven settings, secure defaults, `/healthz/`, tests, and audits added; rotate exposed credentials |

A production deployment should be considered blocked until at least the critical items in the [Roadmap](../project-status/roadmap.md) are resolved and the documented setup has been executed successfully on a clean environment.
