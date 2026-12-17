# Components

The frontend is feature-based: route screens live in `features/<feature>/pages`, feature-only components in `features/<feature>/components`, and cross-feature components in `shared/components`.

## App and shared components

### App layer

| File | Responsibility |
|---|---|
| `src/app/App.jsx` | Declares public routes, role-protected route trees, legacy redirects, and the catch-all 404 |
| `src/app/ProtectedRoute.jsx` | Waits for auth loading, redirects anonymous users to `/sign-in`, redirects wrong roles to their role home, renders children when authorised |
| `src/app/NotFoundPage.jsx` | 404 page with home/dashboard links |
| `src/main.jsx` | React root with `QueryClientProvider`, `AuthProvider`, toast container, and `App` |

### Shared layout

**`shared/components/layout/AppLayout.jsx`**

- Reads role navigation from `shared/constants/navigation.js`.
- Renders fixed desktop sidebar, mobile slide-over sidebar with overlay, role indicator, user card, sticky top bar, account menu, sign-out.
- Closes mobile navigation and menus on route selection.
- Computes active section label from the current pathname.
- Renders nested feature pages through `<Outlet />`.

### Shared UI components

`shared/components/ui/index.js` re-exports:

| Component | File | Purpose |
|---|---|---|
| `PageHeader` | `shared/components/ui/PageHeader.jsx` | Eyebrow, title, description, optional actions |
| `StatCard` | `shared/components/ui/StatCard.jsx` | Dashboard metric with label, value, hint, icon, tone |
| `StatusBadge` | `shared/components/ui/StatusBadge.jsx` | Semantic status pill |
| `EmptyState` | `shared/components/ui/EmptyState.jsx` | Empty panel with icon, title, description, optional action |
| `LoadingState` | `shared/components/ui/LoadingState.jsx` | Centered spinner and label |
| `ErrorState` | `shared/components/ui/ErrorState.jsx` | Error panel with optional retry |
| `Field` | `shared/components/ui/Field.jsx` | Label, required marker, hint/error wrapper |
| `Modal` | `shared/components/ui/Modal.jsx` | Accessible overlay dialog with Escape-to-close, title, description, footer |
| `Avatar` | `shared/components/ui/Avatar.jsx` | Initials avatar with size variants |
| `CardHeader` | `shared/components/ui/CardHeader.jsx` | Card title, description, action |

Screens import these from `@/shared/components/ui`.

## Feature pages and components

### Landing and auth

| Component | File | Responsibility |
|---|---|---|
| `LandingPage` | `features/landing/pages/LandingPage.jsx` | Public header, hero, steps, role-focused cards, footer, role-aware CTAs |
| `SignInPage` | `features/auth/pages/SignInPage.jsx` | Split-screen login, validation, error display, redirect by role |
| `SignUpPage` | `features/auth/pages/SignUpPage.jsx` | Role cards, name/phone/email/password, validation, registration then automatic login |
| `AuthProvider` / `useAuth` | `features/auth/context/AuthContext.jsx` | User state, `/authme/` bootstrap, login/logout, refreshUser, 401 listener |

### Account and location

| Component | File | Responsibility |
|---|---|---|
| `AccountPage` | `features/account/pages/AccountPage.jsx` | Account summary from `/profile/me/`, renders shared `LocationForm` |
| `LocationForm` | `features/location/components/LocationForm.jsx` | Shared address/coordinate form: browser geolocation, loading state, backend reverse geocoding that fills address/area/city automatically, manual edit, save |
| `locationService` | `features/location/services/locationService.js` | Calls `/location/resolve/` and `/location/set/` |

`LocationForm` is reused by `AccountPage` and `CaretakerProfilePage`. The parent supplies `initialLocation`, `onSave`, `saving`, and an `idPrefix`; the component is keyed by saved location values so refreshed server data resets the form.

### Careseeker

| Component | File | Responsibility |
|---|---|---|
| `CareSeekerDashboardPage` | `features/careseeker/pages/CareSeekerDashboardPage.jsx` | Own-vacancy and application stats, recent vacancies with applicant counts, latest applicants |
| `VacancyForm` | `features/careseeker/components/VacancyForm.jsx` | Feature component shared by create/edit pages: validation, salary, work type, status, requirement tags |
| `CreateVacancyPage` | `features/careseeker/pages/CreateVacancyPage.jsx` | Creates a vacancy and navigates to My vacancies |
| `EditVacancyPage` | `features/careseeker/pages/EditVacancyPage.jsx` | Loads one vacancy, submits edits, toggles status |
| `ManageVacanciesPage` | `features/careseeker/pages/ManageVacanciesPage.jsx` | Status-filtered vacancy cards, applicant counts, edit links, delete modal |
| `ApplicantsPage` | `features/careseeker/pages/ApplicantsPage.jsx` | Vacancy/status filters, applicant contact/profile summary, accept-with-price modal, decline confirmation |

### Caretaker

| Component | File | Responsibility |
|---|---|---|
| `CaretakerDashboardPage` | `features/caretaker/pages/CaretakerDashboardPage.jsx` | Vacancies, applications, profile, and documents overview; stats, recommended roles, profile strength |
| `FindJobsPage` | `features/caretaker/pages/FindJobsPage.jsx` | Search/filter jobs, apply modal, applied/status indicators, links to vacancy details and poster profile |
| `VacancyDetailPage` | `features/caretaker/pages/VacancyDetailPage.jsx` | Caretaker-facing job detail: full vacancy info, poster card with profile link/stats, apply modal, applied status |
| `VacancyDetailPage` | `features/careseeker/pages/VacancyDetailPage.jsx` | Careseeker-facing vacancy detail: open/close, delete, applicant stats, applicant list with profile links and accept/decline actions |
| `UserProfilePage` | `features/profile/pages/UserProfilePage.jsx` | Shared role-aware user detail page: hero, stats, caretaker about/qualifications/trust or careseeker info, contact visibility, share/copy link, own-profile edit action |
| `MyApplicationsPage` | `features/caretaker/pages/MyApplicationsPage.jsx` | Status filters, application cards, accepted/rejected guidance, withdraw modal |
| `CaretakerProfilePage` | `features/caretaker/pages/CaretakerProfilePage.jsx` | Professional profile, service location, document upload/replace/remove with status/rejection reason |

### Agreements and disputes

| Component | File | Responsibility |
|---|---|---|
| `AgreementFormModal` | `features/agreements/components/AgreementFormModal.jsx` | Careseeker acceptance form: price, dates, schedule, tasks, special terms; creates pending agreement |
| `AgreementsPage` | `features/agreements/pages/AgreementsPage.jsx` | Role-aware agreement list with status stats/filters and active-dispute indicators |
| `AgreementDetailPage` | `features/agreements/pages/AgreementDetailPage.jsx` | Generated document, lifecycle steps, terms, role-based start/request/confirm/terminate actions, related disputes, raise-dispute link |
| `DisputesPage` | `features/disputes/pages/DisputesPage.jsx` | Shared role-aware list: stats, search/status filters, cards, raise-dispute action for participants |
| `DisputeDetailPage` | `features/disputes/pages/DisputeDetailPage.jsx` | Shared detail page: lifecycle steps, issue/resolution, agreement sidebar, reporter edit/withdraw, admin start-review/resolve/close modals |
| `DisputeCard` | `features/disputes/components/DisputeCard.jsx` | Dispute list card with status/priority/category, parties, opener, excerpt |
| `NewDisputeModal` | `features/disputes/components/NewDisputeModal.jsx` | Agreement selector, category/priority selectors, validated description, submit |
| `disputeService` | `features/disputes/services/disputeService.js` | List, get, create, update, withdraw, admin update |
| `agreementService` | `features/agreements/services/agreementService.js` | Lists current participant agreements for dispute creation |

`StatusBadge` now supports `under_review` and `resolved` in addition to `open`/`closed`.

### Admin

| Component | File | Responsibility |
|---|---|---|
| `AdminDashboardPage` | `features/admin/pages/AdminDashboardPage.jsx` | Live users/vacancies/document queue stats, newest accounts, pending preview |
| `ManageUsersPage` | `features/admin/pages/ManageUsersPage.jsx` | Search and role/status filters, responsive user table/cards, profile links |
| `UserDetailPage` | `features/admin/pages/UserDetailPage.jsx` | Account/contact details, professional profile, verification state |
| `DocumentReviewPage` | `features/admin/pages/DocumentReviewPage.jsx` | Pending documents with image/PDF preview, approve, reject-with-reason modal, queue refresh |

## Domain services

| Service | File | Consumers |
|---|---|---|
| `authService` | `features/auth/services/authService.js` | Auth context, sign-up |
| `vacancyService` | `features/vacancies/services/vacancyService.js` | Careseeker pages, caretaker dashboard/jobs, admin overview |
| `applicationService` | `features/applications/services/applicationService.js` | Careseeker dashboard/vacancies/applicants, caretaker dashboard/jobs/applications |
| `profileService` | `features/profile/services/profileService.js` | Account page, caretaker dashboard/profile |
| `adminService` | `features/admin/services/adminService.js` | Admin dashboard/users/detail/document review |

Shared API plumbing lives in `shared/services/apiClient.ts` and `shared/services/apiEndpoints.ts`; shared helpers live in `shared/utils/` (`errors.ts`, `format.ts`, `validators.ts`).
