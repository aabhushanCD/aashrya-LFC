# Deployment Guide

**Current status:** No production deployment configuration exists in the repository. This guide documents the build and runtime configuration that is present and the gaps that must be addressed before deployment.

## What exists

| Concern | Current configuration |
|---|---|
| Frontend build | Vite production build via `npm run build` → default `dist/` |
| Frontend runtime | Static SPA output; `npm run preview` exists for local preview only |
| Backend runtime | Standard Django WSGI (`djangoserver.wsgi.application`) and ASGI (`djangoserver.asgi.application`) entry points |
| Backend web server | None configured (`runserver` is development-only) |
| Static files | `STATIC_URL = 'static/'`; no `STATIC_ROOT`, `STATICFILES_DIRS`, or WhiteNoise/static server configuration |
| Media files | Not served locally; documents are stored in Cloudinary and URLs are saved in the database |
| Database | External PostgreSQL via mandatory `DATABASE_URL`, SSL required, `conn_max_age=600` |
| Containerization | No Dockerfile, Compose file, or image build |
| Process management | No Procfile, systemd unit, gunicorn/uvicorn dependency, or platform config |
| CI/CD | No workflow files |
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

No production WSGI/ASGI server dependency (gunicorn, uvicorn, etc.) is listed in `requirements.txt`, and no `collectstatic` configuration is provided. Deployment commands beyond the above would need to be chosen and verified separately.

## Production blockers

1. **Settings are development-only.** `DEBUG = True`, `ALLOWED_HOSTS` limited to localhost, no environment toggle for debug/hosts, and `AUTH_COOKIE_SECURE = False`.
2. **CORS is permissive.** `CORS_ALLOW_ALL_ORIGINS = True` with `CORS_ALLOW_CREDENTIALS = True`; `CORS_ALLOWED_ORIGINS` is localhost-only. This combination is unsuitable for a public deployment.
3. **Frontend API URL is hard-coded** to `http://localhost:8000/api/`, and the backend expects `http://localhost:8000`; a production SPA build would call the visitor's localhost.
4. **No SPA history fallback.** React Router uses `BrowserRouter` with paths such as `/admin/manage-user`; a static host must be configured to serve `index.html` for unknown paths, or use hash routing. No server configuration is provided.
5. **No static file serving for Django admin.** `STATIC_ROOT` is not set and no static-serving solution is included, so Django admin styling would not be served correctly by a production WSGI server without additional configuration.
6. **Dependency installation is broken.** `requirements.txt` contains a malformed line and duplicated pins (see [Setup and installation](../setup-and-installation.md)).
7. **Project startup risk.** The `"services"` app is installed without source files in the inspected tree. Startup must be verified on the target environment.
8. **Database migrations are unverified** against PostgreSQL and the schema has known source-level mismatches with views.
9. **Cloudinary configuration is implicit.** Settings contain no Cloudinary credential keys or explicit SDK configuration; the deployment mechanism is **Needs Investigation**.
10. **No logging, monitoring, health check, backup, or error reporting** configuration exists beyond Django defaults and the root text response.
11. **Tracked credentials:** `backend/djangoserver/.env` is tracked in Git and contains real-looking database and Cloudinary credentials. Rotate them, untrack the file, and supply deployment secrets through the hosting environment before deploying.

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
| CI/CD | Missing |
| Observability | Missing |
| Security hardening | Not ready |

A production deployment should be considered blocked until at least the critical items in the [Roadmap](../project-status/roadmap.md) are resolved and the documented setup has been executed successfully on a clean environment.
