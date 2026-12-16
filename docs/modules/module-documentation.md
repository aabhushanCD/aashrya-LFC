# Module Documentation

Each module below is classified using the status labels defined in the [documentation index](../README.md). “Static” means the code path appears coherent on reading; it was not executed against a configured database. “Broken” means source-level mismatches prevent the flow from completing.

> **Update — 2026-12-16:** The detailed sections below describe the original baseline. The frontend rebuild and backend compatibility pass changed modules 1–12:
>
> | Module | Current status after update |
> |---|---|
> | 1. Authentication and registration | Public admin registration removed; caretaker profile auto-created; role redirects and auto-login fixed. Refresh/reset/rate limiting still missing. |
> | 2. Authorization and route protection | All role workspaces guarded by `ProtectedRoute`; admin document permissions fixed; apply role enforced. Agreement generation and disputes still need ownership/auth fixes. |
> | 3. Careseeker vacancy management | **Implemented** in frontend: live dashboard, create, edit, open/close, delete, sidebar navigation. |
> | 4. Caretaker vacancy browsing and applications | **Implemented**: live dashboard, search/filter jobs, apply with message, track/withdraw applications, query invalidation. |
> | 5. Application review and acceptance | **Implemented**: applicant list with profile details, filters, accept with agreed price (creates agreement), decline. |
> | 6. Agreements | Application acceptance creates a valid pending agreement; generation/listing/completion UI and endpoints still incomplete. |
> | 7. Caretaker profile | **Implemented**: profile form, location, geolocation helper, document upload/replace/remove/status. |
> | 8. Location and caretaker search | Location upsert/profile integration fixed; search endpoint still broken and has no frontend. Duplicate Location models remain. |
> | 9. Document verification | **Implemented** for caretaker upload and admin review: list own docs, size/type validation, reviewer metadata/reason, verification propagation, admin-only queue, rejection feedback. |
> | 10. Admin user management | **Implemented** for live list/search/filter and detail; no suspend/edit actions yet. |
> | 11. Admin dashboard | **Implemented** with live user/vacancy/document data; demo chart/lists removed. |
> | 12. Reviews and ratings | Unchanged; still not mounted and services still mismatch models. |
> | 13. Disputes | **Implemented** end-to-end: DRF cookie-JWT API, participant/admin scoping, categories/priority/timestamps/resolution, edit/withdraw, admin transitions with audit log, agreement list, seeded disputes, participant/admin pages and actions. |
>
> Modules 14–17 are unchanged from the baseline descriptions below. See the [changelog](../CHANGELOG.md) for verification notes.

## 1. Authentication and registration

**Status:** Partially implemented

| Aspect | Detail |
|---|---|
| Related files | `backend/djangoserver/accounts/models.py`, `accounts/views.py`, `accounts/authentication.py`, `accounts/urls.py`; `caretakers/authentication.py`; `documents/authentication.py`; `frontend/src/features/auth/context/AuthContext.jsx`, `features/auth/services/authService.js`, `features/auth/pages/SignInPage.jsx`, `features/auth/pages/SignUpPage.jsx`, `shared/utils/validators.js`, `app/ProtectedRoute.jsx` |
| Current implementation | Custom phone-based user; public register/login; JWT access (1 day) and refresh (7 days) set as HttpOnly cookies; `/authme/`; cookie-clearing logout; frontend context loads current user and redirects by role; client-side password and Nepal phone validation on sign-up. |
| Missing | Token refresh/rotation use, server-side logout/revocation, password reset/change, email verification, rate limiting/lockout, role selection restrictions, server-side password validation, consistent role landing routes. |
| Known issues | Registration accepts `role="admin"`; login ignores `status`/`is_verified`; unauthenticated public logout; three duplicate cookie authenticator classes; `AUTH_COOKIE_SECURE=False`; SignIn and Header send careseekers to non-existent `/careseeker-dashboard`; logout handlers navigate to non-existent `/login`. |
| Dependencies | User model, cookies, Axios credentials, `ProtectedRoute`, frontend routing. |
| Recommended next steps | Restrict registerable roles; enforce password validation; add refresh endpoint and interceptor retry or adopt session auth consistently; secure cookies; align redirects; add auth tests. |

## 2. Role-based authorization and route protection

**Status:** Partially implemented

| Aspect | Detail |
|---|---|
| Related files | `vacancy/permissions.py`, `accounts/views.py`, `caretakers/permissions.py`, `documents/permissions.py`; `frontend/src/app/ProtectedRoute.jsx`, `frontend/src/app/App.jsx`, `shared/constants/navigation.js` |
| Current implementation | `ProtectedRoute` checks auth loading, authentication, and role for `/careseeker` and `/admin`. Backend uses per-view DRF permissions and queryset scoping. Admin profile endpoints check `role == "admin"`. |
| Missing | Guards on `/caretaker/profile`; role checks on application submission and agreement generation; consistent admin gate on pending documents; consistent API authorization model. |
| Known issues | Public `/find-careseekers` triggers authenticated-only requests; pending-document GET is allowed for any authenticated user; disputes require session auth that the SPA does not establish. |
| Dependencies | Authentication implementation. |
| Recommended next steps | Define an authorization matrix, enforce it in backend permissions/querysets, and align frontend guards with it. |

## 3. Careseeker vacancy management

**Status:** Partially implemented

| Aspect | Detail |
|---|---|
| Related files | `frontend/src/features/careseeker/pages/` (`CareSeekerDashboardPage.jsx`, `CreateVacancyPage.jsx`, `EditVacancyPage.jsx`, `ManageVacanciesPage.jsx`), `features/careseeker/components/VacancyForm.jsx`, `features/vacancies/services/vacancyService.js`, `shared/components/layout/AppLayout.jsx`, `shared/constants/navigation.js`; `vacancy/` backend |
| Current implementation | Careseeker sign-in and protected `/careseeker` shell; sidebar Dashboard and Create Post links; `CreatePost` posts a vacancy with title, description, location, salary, and requirements. Backend supports list (own for careseeker), retrieve, create, update, and delete. |
| Missing | UI to list/manage own vacancies, edit/delete, view vacancy details, close/change status; navigation links for the other careseeker routes. |
| Known issues | Backend restrict list to owner for careseeker; UI never reads it. CreatePost does not expose `work_type` or `status` (defaults apply). SignIn redirects careseeker to a missing route. |
| Dependencies | Auth, `DashboardLayout`, vacancy API. |
| Recommended next steps | Implement careseeker vacancy list/detail/edit using existing API; add sidebar entries; fix redirect and route guard; test role-based querysets. |

## 4. Caretaker vacancy browsing and applications

**Status:** Partially implemented

| Aspect | Detail |
|---|---|
| Related files | `frontend/src/features/caretaker/pages/` (`CaretakerDashboardPage.jsx`, `FindJobsPage.jsx`, `MyApplicationsPage.jsx`), `features/vacancies/services/vacancyService.js`, `features/applications/services/applicationService.js`; `vacancy/views.py`; `applications/views.py`, `applications/serializers.py` |
| Current implementation | Public caretaker dashboard route fetches vacancies and displays cards with Apply; applying posts the vacancy ID; `MyApplications` fetches and displays own applications with statuses. Backend prevents duplicate applications per user/vacancy and provides delete. |
| Missing | Caretaker role restriction on apply; job detail integration; filtering/search UI; application delete UI; view-vacancy navigation; proper loading/error states; refresh after apply. |
| Known issues | Service GET/POST paths omit trailing slash; apply success checks `200` while API returns `201`; dashboard shows demo stats/earnings and inert buttons; `/find-careseekers` is public so unauthenticated `my-applications` returns `401`; any authenticated role can apply. |
| Dependencies | Auth, vacancy API, application API, React Query. |
| Recommended next steps | Enforce caretaker role on backend, fix URLs and success handling, invalidate queries after mutations, replace demo dashboard data with real endpoints or remove it. |

## 5. Application review and acceptance

**Status:** Partially implemented (core paths broken)

| Aspect | Detail |
|---|---|
| Related files | `applications/views.py`, `applications/urls.py`, `agreement/models.py` |
| Current implementation | API classes exist for listing applications by careseeker vacancy, accepting, and rejecting. Reject logic is otherwise straightforward; accept intends to create an agreement. |
| Missing | Working careseeker applicant UI; any functional list/accept/reject path. |
| Known issues | `Vacancy` has no `careseeker` field; accept passes invalid fields to `Agreement` and omits required ones; no notification to applicant; no uniqueness link from accepted application to agreement. |
| Dependencies | Vacancy, UserProfile, Agreement. |
| Recommended next steps | Decide the ownership field (`Vacancy.posted_by`), rewrite querysets and checks against actual models, define agreement creation inputs, add tests, then build `/careseeker/applicants` UI. |

## 6. Agreements

**Status:** Partially implemented (generation broken)

| Aspect | Detail |
|---|---|
| Related files | `agreement/models.py`, `serializers.py`, `views.py`, `urls.py`; `reviews/service/review_eligibility.py` (consumer) |
| Current implementation | `AgreementTemplate` and `Agreement` models; generate endpoint that formats a template body and creates an agreement; caretaker accept endpoint that sets `active`; serializer with read-only status fields. |
| Missing | Working generation path, agreement listing/detail, careseeker acceptance/countersignature, completion/termination, dates and terms persistence, template management API, frontend. |
| Known issues | `UserProfile.caretaker_id` does not exist; template formatting is unvalidated; start/end dates not stored; no ownership check on generation; accepted application does not create a valid agreement. |
| Dependencies | Vacancy, UserProfile, applications, templates, reviews. |
| Recommended next steps | Redesign agreement fields and creation source, add state-transition rules, and align reviews with the final agreement schema. |

## 7. Caretaker profile

**Status:** Partially implemented (broken)

| Aspect | Detail |
|---|---|
| Related files | `caretakers/models.py`, `serializers.py`, `views.py`, `urls.py`; `frontend/src/features/caretaker/pages/CaretakerProfilePage.jsx`, `features/profile/services/profileService.js`; `frontend/src/app/App.jsx` |
| Current implementation | `UserProfile` stores experience, certifications, bio, hourly rate, average rating/count, verification status, and location FK. API exposes me/public/admin views. Frontend renders a two-step personal/verification form. |
| Missing | Functional profile editor, profile picture handling, document upload from profile, API integration in the form, profile display in dashboard, proper route guard, automatic profile creation on registration. |
| Known issues | No code creates `UserProfile` for new users; frontend form has no submit handler or API calls; API update serializer declares non-existent fields; GET views access `Location.name`; profile update cannot set most real fields; `hourly_rate` required with no default. |
| Dependencies | Location, User, Documents, Auth. |
| Recommended next steps | Define the editable profile contract, rewrite serializer and views to actual fields, connect the form and document upload, and guard the route. |

## 8. Location and caretaker search

**Status:** Partially implemented (search broken)

| Aspect | Detail |
|---|---|
| Related files | `location/models.py`, `serializers.py`, `views.py`, `utils.py`, `urls.py`; `search/views.py`, `filters.py`, `utils.py`, `serializers.py`, `urls.py`; nested `search/services/` |
| Current implementation | Authenticated location upsert; search endpoint checks requester location, applies rate/availability filters, computes Haversine distance, sorts and serializes results. |
| Missing | Frontend location capture/search UI; search tests; consistent Location model; profile/availability management; pagination. |
| Known issues | Two Location models; search accesses missing `UserProfile.caretaker_id` and `rating`; rating filter uses `rating` not `avg_rating`; search does not limit to caretaker role; invalid params raise uncaught errors; profile views read wrong Location fields. |
| Dependencies | UserProfile, Availability, Auth. |
| Recommended next steps | Choose one Location model and migrate/remove the other; fix field names; add parameter validation; add search and distance tests; then build UI. |

## 9. Document verification

**Status:** Partially implemented

| Aspect | Detail |
|---|---|
| Related files | `documents/models.py`, `views/user_views.py`, `views/admin_views.py`, `urls.py`, `utils/cloudinaryService.py`; `frontend/src/features/admin/pages/DocumentReviewPage.jsx`, `features/caretaker/pages/CaretakerProfilePage.jsx`, `features/profile/services/profileService.js`, `shared/services/apiEndpoints.js` |
| Current implementation | Upload, reupload, delete via Cloudinary; one document per user/type; admin pending list; admin approve/reject with UI cards, preview, and toast; unused OpenCV quality helpers. |
| Missing | Caretaker-facing upload UI; reviewer metadata/rejection reason capture; propagation to user/profile verification status; pagination/filtering server-side; document listing for users; file validation. |
| Known issues | Pending-list permission allows any authenticated user; verify updates only status; upload duplicate type returns generic 500; no file size/type checks; `DocumentSerializer` invalid and unused; dashboard buttons for uploading documents are inert. |
| Dependencies | Auth, Cloudinary, UserProfile, Admin UI. |
| Recommended next steps | Fix pending-list permission, validate file constraints, record reviewer metadata, propagate verification status, add user-facing upload and status UI, and add storage/API tests. |

## 10. Admin user management

**Status:** Partially implemented

| Aspect | Detail |
|---|---|
| Related files | `caretakers/views.py`, `caretakers/urls.py`; `frontend/src/features/admin/pages/ManageUsersPage.jsx`, `UserDetailPage.jsx`, `features/admin/services/adminService.js` |
| Current implementation | Admin-only user list and single user detail; live data; role filter; client-side pagination; link to individual profile with professional info, rating, location, certifications, bio, and document section. |
| Missing | User verification/suspension actions, editing, search, server-side pagination, working document section (API does not return `document`), handling of fetch failure. |
| Known issues | Profile endpoints raise `AttributeError` when a profile has a location because they read `location.name`; location API returns `address` instead of name; total count reads missing `total`; several nav links missing. |
| Dependencies | Auth, UserProfile, Location, Documents, admin routes. |
| Recommended next steps | Fix profile serialization against a defined response schema, include documents if needed, add account actions, and correct admin navigation. |

## 11. Admin dashboard

**Status:** Partially implemented (demo presentation only)

| Aspect | Detail |
|---|---|
| Related files | `frontend/src/features/admin/pages/AdminDashboardPage.jsx`, `features/admin/services/adminService.js`, `features/vacancies/services/vacancyService.js` |
| Current implementation | Composed dashboard page with a period-switchable Recharts line chart and three summary lists. |
| Missing | Any real aggregation API or data source. |
| Known issues | All displayed values are local demo constants and are not labeled as demo in the UI. |
| Dependencies | None beyond Recharts and UI. |
| Recommended next steps | Replace with real metrics once list/detail APIs exist, or clearly mark as demo and remove before release. |

## 12. Reviews and ratings

**Status:** Partially implemented / not exposed

| Aspect | Detail |
|---|---|
| Related files | `reviews/models.py`, `serializers.py`, `views.py`, `urls.py`, `permission.py`, `constants.py`, `service/*.py`; `caretakers/models.py` |
| Current implementation | Review and Message models; eligibility, visibility, and rating aggregation services; CRUD, list, detail, and visibility views; serializer with self-review check. |
| Missing | Root URL include; working eligibility and completion lifecycle; frontend UI; scheduled visibility update; tests. |
| Known issues | URLs commented out; services reference non-existent Agreement fields/relations; `get_or_create` profile can fail; visibility update view not routed; rating update assumes every reviewed user has a `UserProfile`. |
| Dependencies | Agreement (final schema), Vacancy, UserProfile, Auth, scheduler. |
| Recommended next steps | Align services with agreement model or revise review eligibility to match actual workflow, mount URLs, add scheduled/admin-triggered visibility, build review UI, test. |

## 13. Disputes

**Status:** Partially implemented (auth and ownership mismatches)

| Aspect | Detail |
|---|---|
| Related files | `disputes/models.py`, `views.py`, `urls.py` |
| Current implementation | Model; list/create/detail/update/delete/admin-update function views; staff can update status/resolution; owner checks for careseeker and admin paths work structurally. |
| Missing | Frontend, DRF/JWT authentication, serializer validation, status transition validation, admin UI, notifications. |
| Known issues | Session-only auth unusable from JWT SPA; caretaker ownership compares UserProfile to User; double `disputes` path segment; no status-choice validation; uncaught malformed JSON. |
| Dependencies | Agreement, User, session auth. |
| Recommended next steps | Convert to DRF endpoints using active JWT auth, compare caretaker via `.user`, validate inputs, add UI and tests. |

## 14. Payments and escrow

**Status:** Not implemented

| Aspect | Detail |
|---|---|
| Related files | `payments/models.py`, `views.py` (empty), `tests.py` (empty) |
| Current implementation | `EscrowTransaction` and `Payment` models only. |
| Missing | Views, URLs, provider integration, state transitions, permissions, frontend, tests. |
| Known issues | Dashboard "Recent Earnings" and "This Month" are demo data. No real payment logic exists. |
| Dependencies | Agreements, external payment provider (not selected in code). |
| Recommended next steps | Define payment requirements and provider before implementing; do not present as an existing capability. |

## 15. Notifications and messaging

**Status:** Not implemented

| Aspect | Detail |
|---|---|
| Related files | `notifications/models.py`, `views.py` (empty); `reviews/models.py` (`Message`) |
| Current implementation | `Notification` and `Message` models only. |
| Missing | Endpoints, creation triggers, read state, real-time delivery, UI, tests. |
| Known issues | Dashboard bell and message icons use hard-coded badges and have no handlers. |
| Dependencies | Auth, domain events (applications, documents, disputes). |
| Recommended next steps | Prioritize in-app notifications after core workflows are fixed; decide polling vs websockets. |

## 16. Care requests and availability

**Status:** Not implemented as features

| Aspect | Detail |
|---|---|
| Related files | `accounts/models.py` (`CareRequest`, `Availability`), `accounts/migrations/`; the old frontend placeholder care-request screens were removed in the frontend rebuild |
| Current implementation | `CareRequest` and `Availability` models; placeholder careseeker pages; static care request detail; search reads availability. |
| Missing | CareRequest views/serializers/routes; availability management endpoints/UI; real careseeker request flows; linkage to vacancies. |
| Known issues | CareRequest concept overlaps with Vacancy; neither API nor UI connects them. No endpoint writes Availability. |
| Dependencies | Auth, UserProfile, Vacancy design decision. |
| Recommended next steps | Decide whether CareRequest remains or is replaced by Vacancy; remove or implement it consistently; add availability management if search is to be usable. |

## 17. Engineering quality and delivery

**Status:** Not implemented / Needs Investigation

| Aspect | Detail |
|---|---|
| Related files | All `tests.py` stubs; `.github/`; `requirements.txt`; README files |
| Current implementation | Empty Django test stubs; no frontend tests; no CI workflows; no deployment config; default Vite README; one-line root README. |
| Missing | Tests, CI, lint gate, env template, reliable dependency install, deployment configuration, monitoring/logging setup. |
| Known issues | Requirements file malformed; `"services"` app has no source; duplicate/dead frontend components; no runtime verification possible from repository alone. |
| Recommended next steps | See [Roadmap](../project-status/roadmap.md): fix buildability and test foundations before feature expansion. |
