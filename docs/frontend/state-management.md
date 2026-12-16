# State Management

The frontend uses one authentication context, TanStack Query for server state on every data screen, and local component state for forms and filters.

## Authentication state

`src/features/auth/context/AuthContext.jsx` owns:

| Value | Behaviour |
|---|---|
| `user` | Current user from `/authme/`, login, or `null` |
| `loading` | `true` during the initial `/authme/` request only |
| `isAuthenticated` | Derived from `user` |
| `login(credentials)` | Calls login, stores returned user, returns it |
| `logout()` | Calls backend logout in `try/finally`, always clears local user |
| `refreshUser()` | Re-fetches `/authme/` and updates user |

Additional behaviour:

- On mount, the provider calls `GET /api/auth/authme/` once and clears loading in `finally`.
- The Axios 401 interceptor dispatches `auth:expired`; the provider listens and clears `user`, so protected pages return to sign-in.
- Tokens remain in HttpOnly cookies; there is no client-side token storage.
- `SignIn` and `SignUp` redirect already-authenticated users to their role home.

## Server state with TanStack Query

`main.jsx` configures defaults: `retry: 1`, `refetchOnWindowFocus: false`, `staleTime: 15_000`.

| Query key | Fetcher | Used by | Invalidated after |
|---|---|---|---|
| `my-vacancies` | `vacancyService.list` | Careseeker dashboard, ManageVacancies, Applicants, VacancyEdit | Vacancy create/update/delete, accept/reject |
| `careseeker-applications` | `applicationService.forMyVacancies` | Careseeker dashboard, ManageVacancies, Applicants | Vacancy delete, accept/reject |
| `vacancies` | `vacancyService.list` | Caretaker dashboard, FindJobs | — |
| `vacancy` | `vacancyService.get(id)` | EditVacancyPage, VacancyDetailPage | Vacancy update |
| `user-profile` | `profileService.byId(userId)` | UserProfilePage, VacancyDetailPage poster card | — |
| `my-applications` | `applicationService.mine` | Caretaker dashboard, FindJobs, MyApplications | Apply, withdraw |
| `account-me` | `profileService.me` | Caretaker dashboard/profile, AccountPage | Profile/location update, document upload/delete, verification effects |
| `my-documents` | `profileService.documents` | Caretaker dashboard/profile | Document upload/replace/delete |
| `admin-users` | `adminService.users` | Admin dashboard, ManageUsers | Document decisions |
| `admin-pending-documents` | `adminService.pendingDocuments` | Admin dashboard, DocumentReview | Document decision |
| `admin-vacancies` | `vacancyService.list` | Admin dashboard | — |
| `admin-user` | `adminService.user(id)` | UserDetail | — |
| `disputes` | `disputeService.list()` | DisputesPage, dispute creation/actions | Dispute create, edit, withdraw, admin update |
| `dispute` | `disputeService.get(id)` | DisputeDetailPage | Dispute edit, withdraw, admin update |
| `agreements` | `agreementService.list()` | DisputesPage new-dispute modal | — |

Mutations are performed in event handlers using service functions; successful mutations invalidate the relevant query keys so lists and counts refresh without a full page reload.

## Local state

- **Forms:** SignIn, SignUp, VacancyForm, AccountPage location, CaretakerProfile forms, Apply modal, Accept/Reject decisions, Reject-document reason, and search/filter controls use `useState`.
- **Modals:** Confirmation targets are held in local state (`deleteTarget`, `decision`, `applyTarget`, `withdrawTarget`, `rejectTarget`, `deleteTarget` for documents).
- **Loading flags:** Mutation handlers track `submitting`, `processing`, `deleting`, `uploadingType`, etc., to disable buttons and show progress text.
- **Form initialization:** `VacancyForm` initializes from `initialData` once and is keyed by vacancy ID in `VacancyEdit`; profile/account forms synchronize from server data when the query result changes.

## Error handling

- `shared/utils/errors.js` provides `getErrorMessage()` and `getFieldErrors()` for DRF error shapes (`error`, `message`, `detail`, field arrays, non-field errors, network failure).
- Query errors render `ErrorState` with a retry action.
- Mutation errors display toast notifications; form field errors are shown inline where applicable.
- There is no global error boundary; unexpected render errors are not caught.
- There is no token refresh flow; an expired access token produces a 401, clears auth, and the guard returns the user to sign-in.
