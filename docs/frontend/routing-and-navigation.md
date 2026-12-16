# Routing and Navigation

Routes are declared in `frontend/src/app/App.jsx`. Every authenticated role uses the shared `shared/components/layout/AppLayout.jsx`, which renders a role-specific sidebar from `shared/constants/navigation.js`, an account menu, and nested `<Outlet />`.

## Public routes

| Path | Component | Behaviour |
|---|---|---|
| `/` | `LandingPage` | Role-aware landing page with sign-in/get-started or dashboard actions |
| `/sign-in` | `SignInPage` | Phone/password login; redirects authenticated users to their role home |
| `/sign-up` | `SignUpPage` | Account creation with role preselect via `?role=careseeker|caretaker`; auto-signs in after registration |
| `/find-careseekers` | Redirect | Redirects to `/caretaker`, which is guarded |
| `/careseeker-dashboard` | Redirect | Redirects to `/careseeker` |
| `/login` | Redirect | Redirects to `/sign-in` |
| `*` | `NotFoundPage` | 404 page with links home and to the dashboard when signed in |

## Careseeker routes (`/careseeker`)

Guarded by `ProtectedRoute requiredRole="careseeker"` and rendered inside `AppLayout`.

| Path | Component | Purpose |
|---|---|---|
| `/careseeker` | `CareSeekerDashboardPage` | Stats, recent vacancies, latest applicants |
| `/careseeker/post-create` | `CreateVacancyPage` | Publish a new vacancy |
| `/careseeker/vacancies` | `ManageVacanciesPage` | List own vacancies, filter, edit, delete |
| `/careseeker/vacancies/:id` | `VacancyDetailPage` (careseeker) | Vacancy detail, open/close toggle, delete, applicant stats and list, accept/decline, applicant profile links |
| `/careseeker/vacancies/:id/edit` | `EditVacancyPage` | Edit vacancy and toggle open/closed |
| `/careseeker/applicants` | `ApplicantsPage` | Review applications, filter by vacancy/status, accept with agreed price, decline |
| `/careseeker/agreements` | `AgreementsPage` | List agreements, status summary/filters, open detail |
| `/careseeker/disputes` | `DisputesPage` | Participant dispute list, filters, raise-dispute modal |
| `/careseeker/profile` | `AccountPage` | Account details and location settings |

Sidebar: Dashboard, Post a vacancy, My vacancies, Applicants, Disputes, Account.

## Caretaker routes (`/caretaker`)

Guarded by `ProtectedRoute requiredRole="caretaker"` and rendered inside `AppLayout`.

| Path | Component | Purpose |
|---|---|---|
| `/caretaker` | `CaretakerDashboardPage` | Stats, recommended roles, profile strength, recent applications |
| `/caretaker/jobs` | `FindJobsPage` | Search/filter open roles, apply with an optional message, see applied status |
| `/caretaker/jobs/:id` | `VacancyDetailPage` | Full job detail, poster summary with link to poster profile, apply modal, application status |
| `/caretaker/applications` | `MyApplicationsPage` | Filter applications by status and withdraw pending applications |
| `/caretaker/agreements` | `AgreementsPage` | Review agreements, accept & start work, request completion |
| `/caretaker/disputes` | `DisputesPage` | Participant dispute list, filters, raise-dispute modal |
| `/caretaker/profile` | `CaretakerProfilePage` | Edit professional profile, location, and verification documents |

Sidebar: Dashboard, Find jobs, My applications, Disputes, Profile & documents.

## Shared authenticated routes

These routes use `ProtectedRoute` and `AppLayout` for any authenticated role.

| Path | Component | Purpose |
|---|---|---|
| `/users/:userId` | `UserProfilePage` | Role-aware public user detail: caretaker professional profile/rating/verification or careseeker stats/location; own profile shows contact details and an Edit action |
| `/agreements/:agreementId` | `AgreementDetailPage` | Shared agreement detail: generated document, status steps, terms, caretaker accept/start, request completion, careseeker confirm completion, terminate, related disputes, raise-dispute link |
| `/disputes/:disputeId` | `DisputeDetailPage` | Shared dispute detail: status steps, agreement summary, issue, resolution, reporter edit/withdraw, admin review/resolve/close actions |

Entry points to `/users/:userId`:

- Account menu → **View my profile** (own profile, any role)
- Caretaker profile page → **View public profile**
- Careseeker/admin Account page → **View my public profile**
- Vacancy cards and vacancy detail → poster (careseeker) profile
- Applicant cards → **View full profile** (caretaker profile)

## Admin routes (`/admin`)

Guarded by `ProtectedRoute requiredRole="admin"` and rendered inside `AppLayout`.

| Path | Component | Purpose |
|---|---|---|
| `/admin` | `AdminDashboardPage` | Live user/vacancy/document stats, newest accounts, pending queue |
| `/admin/manage-user` | `ManageUsersPage` | Search/filter users by role and account status |
| `/admin/view-user/:id` | `UserDetailPage` | Account, contact, professional profile, and verification details |
| `/admin/document-requests` | `DocumentReviewPage` | Preview pending files, approve, or reject with a reason |
| `/admin/disputes` | `DisputesPage` | All disputes, filters, resolution summary |
| `/admin/profile` | `AccountPage` | Admin account details and location |

Sidebar: Overview, Users, Document reviews, Disputes, Account.

## Guard behaviour

- `app/ProtectedRoute.jsx` waits for the initial `/authme/` check and shows a loading screen.
- Unauthenticated users are redirected to `/sign-in`.
- Users with the wrong role are redirected to their own role home (`/admin`, `/caretaker`, or `/careseeker`) rather than the landing page.
- Login and registration redirect by role through `roleHome()`.
- If a request returns HTTP 401, Axios emits `auth:expired`; `AuthContext` clears the user and the guard redirects to sign-in.
- Sign-up links carry the chosen role from the landing page into `SignUpPage` via query string.

## Navigation behaviour

- Active sidebar items are highlighted with `NavLink`; selecting one closes the mobile drawer and account menu.
- The account dropdown offers sign-out, which calls the backend logout, clears local state, and returns to `/`.
- The landing page adapts its calls to action for anonymous vs authenticated users and for careseeker vs caretaker cards.
- Unknown legacy paths are handled by explicit redirects or the 404 page.
