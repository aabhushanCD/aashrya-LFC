# Frontend Overview

The frontend is a React 19 SPA built with Vite in `frontend/`. It implements a role-based care marketplace for careseekers, caretakers, and administrators, from public landing/sign-up through daily task dashboards.

## Feature-based architecture

The frontend is a TypeScript project: all source and test files are `.ts`/`.tsx` (the tree below is illustrative of paths, not file extensions). Domain/API types live with their owning feature under `features/<feature>/types/` (`auth`, `profile`, `location`, `vacancies`, `applications`, `agreements`, `disputes`, `documents`, `admin`). Only generic API primitives (`ApiErrorData`, `ApiFieldErrors`, `NumericValue`) remain in `src/shared/types/api.ts`. The source is organized around product features, with cross-feature building blocks under `shared/`.

```text
src/
├── main.jsx                         # React entry, QueryClient, AuthProvider, toasts
├── index.css                        # Tailwind 4 import, theme, shared component classes
├── app/
│   ├── App.jsx                      # Public and role-protected route tree
│   ├── ProtectedRoute.jsx           # Auth/role guard
│   └── NotFoundPage.jsx             # 404 page
├── shared/
│   ├── components/
│   │   ├── layout/AppLayout.jsx     # Sidebar/topbar shell for authenticated roles
│   │   └── ui/                      # Reusable UI components + barrel index.js
│   ├── constants/navigation.js      # Sidebar navigation map by role
│   ├── services/
│   │   ├── apiClient.js             # Credentialed Axios client + 401 event
│   │   └── apiEndpoints.js          # VITE_API_BASE_URL and endpoint paths
│   └── utils/
│       ├── errors.js                # DRF/network error extraction
│       ├── format.js                # Dates, currency, initials, role helpers
│       └── validators.js            # Phone/password validators
└── features/
    ├── landing/pages/LandingPage.jsx
    ├── auth/
    │   ├── context/AuthContext.jsx
    │   ├── pages/SignInPage.jsx, SignUpPage.jsx
    │   └── services/authService.js
    ├── account/pages/AccountPage.jsx
    ├── location/
    │   ├── components/LocationForm.jsx
    │   └── services/locationService.js
    ├── profile/
    │   ├── pages/UserProfilePage.jsx
    │   └── services/profileService.js
    ├── vacancies/services/vacancyService.js
    ├── applications/services/applicationService.js
    ├── agreements/services/agreementService.js
    ├── disputes/
    │   ├── components/DisputeCard.jsx, NewDisputeModal.jsx
    │   ├── pages/DisputesPage.jsx, DisputeDetailPage.jsx
    │   └── services/disputeService.js
    ├── careseeker/
    │   ├── components/VacancyForm.jsx
    │   └── pages/CareSeekerDashboardPage.jsx, CreateVacancyPage.jsx,
    │             EditVacancyPage.jsx, ManageVacanciesPage.jsx, ApplicantsPage.jsx
    ├── caretaker/pages/CaretakerDashboardPage.jsx, FindJobsPage.jsx,
    │                 VacancyDetailPage.jsx, MyApplicationsPage.jsx,
    │                 CaretakerProfilePage.jsx
    └── admin/
        ├── pages/AdminDashboardPage.jsx, ManageUsersPage.jsx,
        │         UserDetailPage.jsx, DocumentReviewPage.jsx
        └── services/adminService.js
```

### Organization rules

- **Feature-owned code** lives under `features/<feature>/`:
  - `pages/` — route-level screens
  - `components/` — components used only by that feature
  - `services/` — API wrappers for that domain
  - `context/` — feature state provider (currently authentication)
- **Shared code** lives under `shared/` only when used by more than one feature:
  - UI primitives, layout shell, navigation config, API client/endpoints, error/format utilities, validators.
- **Domain services** that serve multiple role features (vacancies, applications, profile, admin, auth) live in their own feature folders and are imported by the screens that need them.
- **Routing** stays in `app/` (`App.jsx`, `ProtectedRoute.jsx`, `NotFoundPage.jsx`); route pages are imported from features.

## Runtime and providers

`src/main.jsx` mounts:

- `QueryClientProvider` with `retry: 1`, `refetchOnWindowFocus: false`, `staleTime: 15_000`
- `AuthProvider` from `features/auth/context/AuthContext.jsx`
- `ToastContainer`
- `App` from `app/App.jsx`

`AuthProvider` calls `GET /api/auth/authme/` on mount and listens for the global `auth:expired` event emitted by the API client.

## Shared UI components

`shared/components/ui/index.js` exports:

| Component | Responsibility |
|---|---|
| `PageHeader` | Eyebrow, title, description, actions |
| `StatCard` | Dashboard metric card with icon and tone |
| `StatusBadge` | Semantic status pill |
| `EmptyState` | Empty state with icon, text, optional action |
| `LoadingState` | Spinner with label |
| `ErrorState` | Error panel with retry |
| `Field` | Label, required marker, hint/error |
| `Modal` | Overlay dialog with Escape handling and footer |
| `Avatar` | Initials avatar |
| `CardHeader` | Card title/description/action header |

`shared/components/layout/AppLayout.jsx` provides the responsive authenticated shell. `shared/constants/navigation.js` defines `ROLE_NAVIGATION` for careseeker, caretaker, and admin.

## API communication

- `shared/services/apiEndpoints.ts` reads `VITE_API_BASE_URL`, normalizes the trailing slash, falls back to `http://localhost:8000/api/`, and centralizes endpoint paths.
- `shared/services/apiClient.js` creates the Axios instance with `withCredentials: true` and dispatches `auth:expired` on HTTP 401.
- Feature services:
  - `features/auth/services/authService.js` — register, login, logout, current user
  - `features/vacancies/services/vacancyService.js` — list, retrieve, create, patch, delete
  - `features/applications/services/applicationService.js` — apply, own list, applications for my vacancies, accept, reject, withdraw
  - `features/profile/services/profileService.js` — profile, location, documents
  - `features/admin/services/adminService.js` — users, user detail, pending documents, verification

## UX conventions

- Tailwind CSS 4 with shared classes in `index.css`: `.card`, `.btn-*`, `.input`, `.select`, `.textarea`, `.label`, `.nav-item`.
- Every data screen handles loading, error-with-retry, and empty states; mutations use toast feedback and disabled pending buttons.
- Destructive or decision actions use the shared modal.
- No demo/hard-coded dashboard data remains in routed screens.

## Verification

```powershell
npm ci
npm run typecheck
npm run lint
npm test
npm run build
```

All five checks pass. `build` runs `tsc -b && vite build`; TypeScript uses strict mode with `noUncheckedIndexedAccess` and `verbatimModuleSyntax`.
