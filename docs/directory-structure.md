# Directory Structure

The repository is a monorepo with one React frontend and one Django project. Generated caches, Python environments, `node_modules`, and build output are omitted.

```text
aashram-LFC/
├── .github/
│   └── modernize/.runtime/agent-hooks/   # tooling hooks/telemetry scripts, not application CI
├── .gitignore
├── README.md                             # one-line project name only
├── .vscode/settings.json                 # Python environment preference
├── docs/                                 # project documentation (see docs/README.md)
├── backend/
│   ├── .gitignore
│   └── djangoserver/
│       ├── manage.py                     # Django CLI entry point
│       ├── requirements.txt              # Python dependencies (still contains duplicates/malformed line)
│       ├── djangoserver/
│       │   ├── settings.py               # env loading, apps, JWT, CORS, database
│       │   ├── urls.py                   # root API/admin routing
│       │   ├── views.py                  # plain-text root response
│       │   └── asgi.py / wsgi.py         # deployment entry points
│       ├── accounts/                     # User, auth endpoints, Availability, legacy Location, CareRequest, AdminActionLog
│       ├── caretakers/                   # UserProfile model, serializers, profile/admin profile APIs
│       ├── vacancy/                      # Vacancy model, serializer, CRUD APIs
│       ├── applications/                 # Application model/APIs and accept/reject workflow
│       ├── agreement/                    # AgreementTemplate and Agreement models/APIs
│       ├── documents/                    # Document model, user upload/list/delete APIs, admin review APIs
│       │   └── Opencv/photoQuality.py    # unused quality helpers
│       ├── location/                     # location.Location model, set endpoint, Haversine helper
│       ├── search/                       # caretaker search views/filters
│       │   └── services/                 # nested legacy app with unused helpers
│       ├── reviews/                      # review/message models, services, unmounted APIs
│       ├── disputes/                     # dispute model and session-based function views
│       ├── payments/                     # escrow/payment models only
│       ├── notifications/                # notification model only
│       ├── services/                     # no source files; only __pycache__ locally
│       ├── middleware/documentValidation.py  # unused duplicate OpenCV helpers
│       └── utils/cloudinaryService.py    # upload/delete/public-ID helpers
└── frontend/
    ├── package.json / package-lock.json  # Vite scripts and dependencies
    ├── vite.config.js                    # React + Tailwind plugins, @ alias via fileURLToPath
    ├── index.html                        # SPA shell, title "Ashrya"
    ├── eslint.config.js
    ├── tsconfig.json                     # path alias only
    ├── components.json                   # leftover shadcn config (no local UI primitive folder remains)
    ├── README.md                         # default Vite template text
    └── src/
        ├── main.jsx                      # React root, QueryClient, AuthProvider, toasts
        ├── index.css                     # Tailwind import, theme, shared component classes
        ├── app/
        │   ├── App.jsx                   # Public and role-protected routes, redirects
        │   ├── ProtectedRoute.jsx        # Auth/role guard
        │   └── NotFoundPage.jsx          # Catch-all 404
        ├── shared/
        │   ├── components/
        │   │   ├── layout/AppLayout.jsx  # Authenticated sidebar/topbar shell
        │   │   └── ui/
        │   │       ├── Avatar.jsx, CardHeader.jsx, EmptyState.jsx, ErrorState.jsx,
        │   │       │   Field.jsx, LoadingState.jsx, Modal.jsx, PageHeader.jsx,
        │   │       │   StatCard.jsx, StatusBadge.jsx
        │   │       └── index.js          # Barrel exports for shared UI
        │   ├── constants/navigation.js   # Role-based sidebar navigation map
        │   ├── types/api.ts              # Generic API primitives only
        │   ├── services/
        │   │   ├── apiClient.js          # Axios instance + 401 event
        │   │   └── apiEndpoints.js       # API base URL and endpoint paths
        │   └── utils/
        │       ├── errors.js             # DRF/network error parsing
        │       ├── format.js             # Dates, currency, initials, role helpers
        │       └── validators.js         # Signup phone/password validators
        └── features/
            ├── <feature>/types/          # Feature-owned domain and API types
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

## Notable structural observations

- **Frontend is feature-based:** role and domain functionality lives under `src/features/`; only cross-feature code lives under `src/shared/` and routing/bootstrap code under `src/app/`.
- **Shared UI is split per component** and re-exported from `shared/components/ui/index.js`; feature screens import from the barrel.
- **Routing** is centralized in `app/App.jsx`; page modules are named with a `Page` suffix in feature `pages/` folders.
- **Backend `services/`** exists only as stale `__pycache__` while `"services"` remains in `INSTALLED_APPS`.
- **`search/services/`** remains a nested legacy app with empty modules and a geo helper importing `accounts.models.Location`.
- **OpenCV validation code is duplicated** in `documents/Opencv/photoQuality.py` and `middleware/documentValidation.py`; neither is wired into upload and OpenCV is not listed in `requirements.txt`.
- **Migrations exist per backend app** under each `migrations/` directory. There is no migration for `services` or `search.services`.
