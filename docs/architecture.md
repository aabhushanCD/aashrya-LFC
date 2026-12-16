# Architecture

## High-level structure

Aashrya is a two-tier web application with no server-rendered business UI:

- The **browser** runs a React 19 SPA built by Vite.
- The **Django 6 server** exposes JSON APIs under `/api/`, plus the built-in Django admin under `/admin/` and a plain-text root response.
- The API persists relational data to **PostgreSQL** through `dj-database-url`.
- Document files are uploaded to **Cloudinary** using the Cloudinary Python SDK.

```mermaid
flowchart LR
    subgraph Browser["Browser"]
        UI["React SPA<br/>Vite + React Router"]
        AC["AuthContext<br/>user + loading"]
        RQ["TanStack Query<br/>caretaker queries only"]
        AX["axiosInstance<br/>baseURL /api/, cookies"]
        UI --> AC
        UI --> RQ
        AC --> AX
        RQ --> AX
        UI --> AX
    end

    subgraph Server["Django server"]
        URL["djangoserver.urls"]
        DRF["DRF APIViews / generics<br/>CookieJWTAuthentication"]
        FV["Django function views<br/>session auth (disputes)"]
        ADMIN["Django admin"]
        URL --> DRF
        URL --> FV
        URL --> ADMIN
    end

    AX -->|"JSON over HTTP<br/>HttpOnly cookies"| URL
    DRF --> DB[("PostgreSQL")]
    FV --> DB
    DRF --> CL["Cloudinary"]
    ADMIN --> DB
```

## Backend architecture

The backend is a single Django project, `djangoserver`, with domain apps. There is no separate service layer across most apps; views query models and serialize data directly. Only `reviews/service/` and parts of `search/` contain extracted business logic.

```mermaid
flowchart TB
    ROOT["djangoserver/urls.py"]
    ROOT --> AUTH["accounts<br/>User, auth, Availability,<br/>CareRequest, AdminActionLog"]
    ROOT --> CARETAKERS["caretakers<br/>UserProfile + profile APIs"]
    ROOT --> VACANCY["vacancy<br/>Vacancy CRUD"]
    ROOT --> APPS["applications<br/>Application workflow"]
    ROOT --> AGREE["agreement<br/>Agreement templates + agreements"]
    ROOT --> DOCS["documents<br/>Document upload + admin review"]
    ROOT --> LOC["location<br/>Location set endpoint"]
    ROOT --> SEARCH["search<br/>Caretaker search"]
    ROOT --> DISPUTES["disputes<br/>Dispute function views"]
    ROOT -. "commented out" .-> REVIEWS["reviews<br/>Review APIs (not mounted)"]
    ROOT --> ADMIN["Django admin site"]

    APPS --> VACANCY
    APPS --> AGREE
    AGREE --> VACANCY
    AGREE --> CARETAKERS
    REVIEWS --> AGREE
    REVIEWS --> VACANCY
    REVIEWS --> CARETAKERS
    DISPUTES --> AGREE
    DOCS --> CL["utils/cloudinaryService.py"]
    SEARCH --> LOC
    SEARCH --> CARETAKERS
    CARETAKERS --> LOC
    ACCOUNTS["accounts"] --> CARETAKERS
```

### Module responsibilities

| Module | Responsibility | Main entry points |
|---|---|---|
| `djangoserver` | Project settings, root URL routing, WSGI/ASGI, root text response | `settings.py`, `urls.py`, `views.py` |
| `accounts` | Custom user model, JWT cookie authentication, registration/login/logout/authme, availability, legacy locations, care requests, admin action logs | `accounts/views.py`, `accounts/models.py` |
| `caretakers` | Caretaker extended profile and profile read/update APIs, including admin profile views | `caretakers/views.py` |
| `vacancy` | Vacancy list/create/retrieve/update/delete with role-based filtering | `vacancy/views.py` |
| `applications` | Job applications and accept/reject actions intended to create agreements | `applications/views.py` |
| `agreement` | Agreement template and agreement records, agreement generation and caretaker acceptance | `agreement/views.py` |
| `documents` | Cloudinary-backed document upload, re-upload, deletion, admin pending list, and verification | `documents/views/` |
| `location` | One location per user and Haversine helper | `location/views.py`, `location/utils.py` |
| `search` | Authenticated caretaker search with rate, rating, availability, and radius filters | `search/views.py`, `search/filters.py`, `search/utils.py` |
| `reviews` | Review and message models, eligibility and visibility rules, rating aggregation, review CRUD views | `reviews/models.py`, `reviews/service/`, `reviews/views.py` |
| `disputes` | Dispute CRUD and admin resolution using plain Django views | `disputes/views.py` |
| `payments` | Escrow and payment models; no views or URLs | `payments/models.py` |
| `notifications` | Notification model; no views or URLs | `notifications/models.py` |
| `search.services` | Empty/partial nested app with a Geo helper that imports an unrelated legacy Location model | `search/services/` |
| `services` | Installed app name with no source files; only stale bytecode exists on disk | `settings.py` entry only |

### Cross-cutting backend design

- **Authentication:** DRF defaults to `accounts.authentication.CookieJWTAuthentication`. Some apps define and reference their own duplicate cookie authenticators. Disputes bypass DRF and use Django session authentication.
- **Permissions:** Most endpoints set `permission_classes = [IsAuthenticated]` or a custom role permission; many also rely on queryset filtering. Disputes use `@login_required` and `is_staff`.
- **Validation:** Authentication, document upload, and some agreement/application checks are hand-written in views. Most other endpoints rely on DRF serializer validation.
- **Error handling:** Mostly DRF default exception handling. Document views catch broad `Exception` and return `500` with the exception string. There is no centralized error envelope.
- **Background work:** No Celery, cron, queue, or scheduled task configuration. Review visibility has an admin-triggered endpoint in code but it is not routed.
- **Real-time:** No WebSocket, SSE, or channel layer. ASGI is configured only for the standard Django application.

## Frontend architecture

The frontend is a Vite React SPA. `main.jsx` mounts the app inside `QueryClientProvider`, `AuthProvider`, and `ToastContainer`. `App.jsx` owns the route table with `BrowserRouter`.

```mermaid
flowchart TB
    MAIN["main.jsx"] --> QC["QueryClientProvider"]
    QC --> AUTH["AuthProvider<br/>calls /auth/authme/ on mount"]
    AUTH --> APP["app/App.jsx routes"]
    APP --> PUBLIC["Public routes<br/>/, /sign-in, /sign-up"]
    APP --> SEEKER["/careseeker<br/>ProtectedRoute + AppLayout"]
    APP --> CARETAKER["/caretaker<br/>ProtectedRoute + AppLayout"]
    APP --> ADMIN["/admin<br/>ProtectedRoute + AppLayout"]
    APP --> NOTFOUND["* NotFoundPage"]
```

### Frontend feature organization

- `src/app/` contains route declarations, `ProtectedRoute`, and the 404 page.
- `src/features/<feature>/` groups feature pages, feature-only components, domain services, and feature context (`auth`).
- `src/shared/components/ui/` contains reusable UI components split by component and re-exported from `index.js`.
- `src/shared/components/layout/AppLayout.jsx` is the single authenticated shell for all roles; navigation configuration lives in `shared/constants/navigation.js`.
- `src/features/auth/context/AuthContext.jsx` is the only React context and holds the authenticated user.
- `src/features/*/services/` wrap Axios calls; `shared/services/apiClient.js` creates the credentialed Axios instance and `shared/services/apiEndpoints.js` holds the base URL and endpoint paths.
- `shared/utils/` contains error parsing, formatting, and validators.

### Frontend/backend communication

1. The browser loads the SPA and `AuthProvider` requests `GET /api/auth/authme/` with credentials.
2. Sign-in or registration calls `POST /api/auth/login/` or `/register/`; the backend sets `access_token` and `refresh_token` cookies.
3. Axios sends cookies on subsequent requests because `withCredentials: true` is configured on the base instance.
4. Feature services call endpoint paths relative to the API base URL.
5. React Query is used for all data queries; mutations invalidate affected query keys. Auth screens use event handlers and context directly.

The API base reads `VITE_API_BASE_URL` in `frontend/src/shared/services/apiEndpoints.js` and falls back to `http://localhost:8000/api/`, so the SPA and API run at matching local origins in development.

## Important design decisions and inconsistencies

| Decision visible in code | Consequence |
|---|---|
| Custom phone-based `User` as `AUTH_USER_MODEL` | Login is by phone, not email; email is still required on the model and by registration. |
| JWT tokens stored in HttpOnly cookies | JavaScript cannot read tokens; Axios must send credentials; CSRF posture depends on DRF authentication behavior. No CSRF token handling is configured in Axios. |
| One `CookieJWTAuthentication` in `accounts`, duplicates in `caretakers` and `documents` | Different endpoints accept tokens through slightly different implementations. |
| Domain-per-app Django structure | Clear app boundaries, but cross-app references (agreements, reviews, applications) have drifted from the models. |
| Two `Location` models | `accounts.Location` (`locations` table) and `location.Location` (`location_location` table) are independent. Profile, location API, and search do not agree on which one to use. |
| `accounts` imports `caretakers.UserProfile` while caretakers references the user setting | Circular dependency risk at import time; it exists in the committed code. |
| Reviews use a mix of direct foreign keys and agreement lookups | The review eligibility service queries `Agreement.status`, application links, and fields not present on the model. |
| Disputes implemented as plain Django views inside an API-prefixed URL | They require session login and CSRF handling unlike the rest of the SPA API. |
| Frontend pages are role-grouped but route guards are incomplete | Some role-specific pages are public or unguarded. |

## Data flow and external integrations

- **Primary datastore:** PostgreSQL only. `DATABASE_URL` is mandatory and parsed with `ssl_require=True`.
- **File storage:** Cloudinary via `utils/cloudinaryService.py`; settings do not contain explicit Cloudinary configuration keys.
- **Mail, SMS, maps, payments:** No provider integrations are present. Payments exist only as models; location uses client-supplied coordinates and a local Haversine formula.
- **Django admin:** Available at `/admin/`, but app `admin.py` files contain no model registrations.

See [Database data flow](database/data-flow.md) for record-level flows and [Backend business logic](backend/business-logic.md) for rule details.
