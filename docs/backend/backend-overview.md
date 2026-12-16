# Backend Overview

The backend is a Django 6 project named `djangoserver` in `backend/djangoserver/`. It exposes JSON APIs with Django REST Framework and a small number of plain Django views.

## Entry points and configuration

| Entry point | File | Purpose |
|---|---|---|
| WSGI application | `djangoserver/wsgi.py` | `application` object for WSGI servers |
| ASGI application | `djangoserver/asgi.py` | Standard Django ASGI application; no websocket routing |
| Management CLI | `manage.py` | Runs Django management commands with `DJANGO_SETTINGS_MODULE=djangoserver.settings` |
| Root URLconf | `djangoserver/urls.py` | Maps `/admin/`, `/api/...`, and `/` |
| Settings | `djangoserver/settings.py` | Env loading, apps, database, DRF, SimpleJWT, CORS |

`settings.py` loads `.env` from the directory containing `manage.py` and fails fast if `SECRET_KEY` or `DATABASE_URL` is missing. See [Environment variables](../environment-variables.md).

## Routing

Root routes in `djangoserver/urls.py`:

| Prefix | Included module | Notes |
|---|---|---|
| `admin/` | Django admin site | No app models registered |
| `api/vacancy/` | `vacancy.urls` | Vacancy list/create and detail |
| `api/auth/` | `accounts.urls` | Register, login, logout, authme |
| `api/document/` | `documents.urls` | Upload, reupload, delete, admin review |
| `api/search/` | `search.urls` | Caretaker search |
| `api/location/` | `location.urls` | Set location |
| `api/` | `caretakers.urls` | Profile and admin profile routes |
| `api/disputes/` | `disputes.urls` | Dispute views; child paths also start with `disputes/` |
| `api/agreement/` | `agreement.urls` | Generate and accept agreement |
| `api/application/` | `applications.urls` | Apply, list, accept/reject/delete |
| `reviews` | **not included** | `path('api/reviews/', include('reviews.urls'))` is commented out |
| payments, notifications | none | No URL modules exist |

`GET /` returns plain text `Welcome to the Caretaking API!` (`djangoserver/views.py`).

## Installed apps

`INSTALLED_APPS` contains Django contrib apps, third-party packages (`corsheaders`, `rest_framework`, `cloudinary`, `cloudinary_storage`), and the domain apps: `accounts`, `caretakers`, `agreement`, `disputes`, `documents`, `vacancy`, `notifications`, `payments`, `reviews`, `services`, `location`, `search`, `applications`.

`"services"` is listed, but no top-level `services` source package was tracked in the inspected workspace. The directory contained only `__pycache__` files. This is a startup risk; runtime result is **Needs Investigation**.

## Authentication and permission architecture

- `REST_FRAMEWORK["DEFAULT_AUTHENTICATION_CLASSES"]` is a single tuple containing `accounts.authentication.CookieJWTAuthentication`.
- `accounts.authentication.CookieJWTAuthentication` subclasses SimpleJWT's `JWTAuthentication`, copies the `access_token` cookie into a temporary `Authorization: Bearer` header, then validates normally.
- `caretakers.authentication.CookieJWTAuthentication` and `documents.authentication.CookieJWTAuthentication` are additional, slightly different implementations. Caretaker views explicitly use the duplicate; document admin views use the documents duplicate; the global default applies to the rest.
- `SIMPLE_JWT` sets a 1-day access token, 7-day refresh token, rotation/blacklist flags, and cookie names/flags. There is no refresh endpoint or blacklist app.
- Endpoints without `permission_classes` use DRF's default `AllowAny`, even though authentication is still attempted. Public examples are registration, login, logout, vacancy reads/listing, and the root view.
- No `DEFAULT_PERMISSION_CLASSES` is configured, so the default is `AllowAny`.
- Disputes are plain Django views decorated with `@login_required` and check `is_staff` directly. They use Django session authentication and are not DRF endpoints.

Full details and gaps are in [Authentication and authorization](authentication-and-authorization.md).

## Request handling patterns

### DRF views

- **Generic views:** `vacancy`, `applications` list/create/delete, and parts of the API use `ListCreateAPIView`, `RetrieveUpdateDestroyAPIView`, `CreateAPIView`, `ListAPIView`, and `DestroyAPIView`.
- **Manual `APIView`:** accounts, caretakers, agreements, documents, location, search, and reviews use `APIView` with explicit validation and response construction.
- **Queryset scoping:** vacancy views filter by role; applications filter by authenticated user; profile and document delete views scope by user.
- **Serializers:** `VacancySerializer`, `ApplicationSerializer`, `AgreementSerializer`, and `ReviewSerializer` are used. `UserProfileSerializer` and `DocumentSerializer` are inconsistent with their current models and are not used by active endpoints.

### Django function views

`disputes/views.py` uses `JsonResponse`, reads JSON manually with `json.loads(request.body)`, and returns status codes in JSON. `csrf_exempt` is applied to all non-GET dispute views.

## Validation and error handling

| Area | Current approach |
|---|---|
| Registration | Manual checks for presence, role membership, duplicate phone/email. Password strength validators exist in settings but are not called by the registration view or serializer. |
| Vacancy | DRF `ModelSerializer`; `requirements` is a list of strings, empty allowed. `status` and `work_type` are free strings with defaults. |
| Applications | Serializer validates field types; view checks duplicate application and raises `ValidationError` with a custom dict. |
| Agreements | No input validation; missing IDs lead to `get_object_or_404`; template formatting can raise uncaught errors. |
| Documents | Manual type/file checks; broad `except Exception` returns HTTP 500 with `str(e)`. |
| Location | Serializer validation; creation `get_or_create` executes before full validation and can fail on missing required coordinates. |
| Search | Query parameters cast with `float()` / `strptime` without catching conversion errors. |
| Disputes | Minimal checks for method, JSON parsing (uncaught errors), ownership, and `is_staff`. |

DRF validation errors use standard DRF dictionaries/lists. Many manual error responses use `{"error": "..."}`. There is no consistent error envelope or global exception handler.

## Services and domain logic modules

- `reviews/service/review_eligibility.py` — role, completed-agreement, and submission-window checks.
- `reviews/service/review_visibility.py` — mutual/delayed review visibility.
- `reviews/service/rating_update.py` — aggregates review ratings into `UserProfile`.
- `reviews/constants.py` — review window (2 days), update window (24 hours), visibility delay (2 days).
- `search/filters.py` — rate, rating, and availability queryset filters.
- `search/utils.py` — Haversine distance and distance result builder.
- `search/services/geo.py` — second distance implementation using `accounts.Location`; not used by active search.
- `location/utils.py` — Haversine function used by active search and old modules.
- `utils/cloudinaryService.py` — Cloudinary upload, delete, and public-ID extraction helpers.
- `middleware/documentValidation.py` and `documents/Opencv/photoQuality.py` — unused OpenCV image-quality helpers.

## Background jobs, real-time, and integrations

- No task queue, scheduled job framework, cron configuration, or management commands beyond Django defaults.
- Review visibility has an unmounted admin endpoint and a helper intended for delayed visibility, but no scheduler invokes it.
- No websocket/SSE/channel configuration; real-time notifications and messaging are absent.
- Cloudinary is the only external service integration implemented in code.
- No email, SMS, map, payment gateway, or analytics SDK is integrated.

## Admin site

`/admin/` is enabled. Every app's `admin.py` contains only the generated import/comment placeholder; none of the domain models are registered. Creating a superuser gives access to Django's built-in group administration only. The custom `User` is not registered, and the default Django `User` admin is not used because `AUTH_USER_MODEL` is swapped.

## Backend testing state

All app `tests.py` files contain only `from django.test import TestCase` and an empty `# Create your tests here.` comment. No pytest configuration or API test suite exists. See [Testing](../development/testing.md).
