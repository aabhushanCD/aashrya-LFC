# Known Issues

These defects and risks were identified by static source inspection. Severity reflects impact on completion, security, and reliability. None were reproduced at runtime.

## Resolved in the 2026-12-16 frontend/backend pass

The following issues from the original baseline have been addressed in source:

| ID | Resolution |
|---|---|
| KI-01 | Public registration rejects the `admin` role; only caretaker/careseeker can self-register |
| KI-02 | `documents.permissions.IsAdminUserOnly` now requires the admin role for all methods |
| KI-03, KI-04 | Application listing, accept, and reject use `Vacancy.posted_by`; acceptance creates a valid Agreement in a transaction |
| KI-05 | Agreement generation was not changed; `caretaker_id` lookup still needs fixing |
| KI-06 | Profile endpoints serialize actual `UserProfile` fields and location `address`/coordinates |
| KI-09 | Disputes rebuilt as DRF cookie-JWT endpoints with correct caretaker participant checks, validation, edit/withdraw, and admin resolution flow |
| KI-10 | Not resolved; backend requirements file still needs cleanup |
| KI-14 | `UserProfileSerializer` now exposes real fields (`experience_years`, `certifications`, `bio`, `hourly_rate`, read-only verification) |
| KI-15 | Caretaker profile UI now loads/saves profile, location, and documents via API |
| KI-16, KI-17 | Frontend routes, role redirects, nav links, and legacy-path redirects are rebuilt; no dead links remain |
| KI-18, KI-20 | All role workspaces are behind `ProtectedRoute`; public legacy caretaker URL redirects to guarded `/caretaker` |
| KI-19 | Applying requires role `caretaker`; agreement generation ownership check still open |
| KI-21 | Not resolved; no refresh/revocation flow yet |
| KI-22 | Document decisions now store reviewer metadata/reason and update user + profile verification state |
| KI-23 | Not resolved; rating update service unchanged |
| KI-24, KI-25, KI-26 | Frontend uses canonical trailing-slash URLs, handles all 2xx responses, and invalidates queries after mutations |
| KI-28 | Old admin verification UI was replaced with `DocumentReview` using query invalidation |
| KI-33 | Unused invalid `DocumentSerializer` remains in backend |
| KI-34 | Old admin profile UI was replaced; `UserDetail` no longer expects a non-existent document field |
| KI-35 | Routed demo dashboards, charts, tables, and landing stats were removed; screens use live API data |
| KI-36 | Catch-all 404 route and working action handlers added |
| KI-39, KI-40 | Dead components removed; UI branding normalized to Aashrya in active screens |
| KI-45 | Caretaker registration creates a `UserProfile`; apply/profile/document flows ensure profiles with defaults |
| KI-46 | `create_superuser` sets `role="admin"` by default |

Remaining issues below still apply unless noted in the table above.

### Newly confirmed critical issue

| ID | Issue | Evidence | Impact |
|---|---|---|---|
| KI-47 | Tracked backend `.env` contains real-looking credentials | `backend/djangoserver/.env` is tracked in Git despite ignore rules and contains `SECRET_KEY`, `DATABASE_URL`, and Cloudinary-related keys | Database and storage credentials may be exposed to anyone with repository access; rotate credentials, purge from history as appropriate, untrack the file, and commit only a placeholder `.env.example` |

## Critical

| ID | Issue | Evidence | Impact |
|---|---|---|---|
| KI-01 | Public registration allows creating an `admin` account | `accounts/views.py` `RegisterView` accepts any role in `User.ROLE_CHOICES`; `accounts/models.py` includes `admin` | Privilege escalation: anyone can register as platform admin and access admin endpoints |
| KI-02 | Pending-document list is not admin-only | `documents/permissions.py` `IsAdminUserOnly.has_permission` returns `True` for all `SAFE_METHODS`; view also requires `IsAuthenticated` only | Any authenticated user can read other users' pending documents and contact details |
| KI-03 | Application acceptance and applicant listing reference missing fields | `applications/views.py`: `vacancy.careseeker` used in `VacancyApplicationsView`, `AcceptApplicationView`, `RejectApplicationView`; `Vacancy` has `posted_by` | Applicant listing, accept, and reject cannot execute |
| KI-04 | Accepting an application creates an `Agreement` with invalid fields | `applications/views.py` passes `start_date`, `end_date`; `Agreement` has neither and requires `final_text`, `agreed_price`; passes `User` where `UserProfile` is required | Accepted-application agreement creation fails even if ownership check is fixed |
| KI-05 | Agreement generation looks up a non-existent `UserProfile.caretaker_id` | `agreement/views.py`: `get_object_or_404(UserProfile, caretaker_id=...)`; model PK is `id` | Agreement generation endpoint fails |
| KI-06 | Profile and admin profile reads crash when a location exists | `caretakers/views.py` accesses `profile.location.name`; `location.Location` has `address`, not `name` | Profile me/public/admin list/admin detail endpoints raise `AttributeError` for users with a location |
| KI-07 | Caretaker search cannot return results | `search/views.py` reads `caretaker.caretaker_id`, `caretaker.rating`; `filters.py` filters `rating`; `UserProfile` has `id`, `avg_rating` | Search endpoint fails at query/result construction; no working caretaker search |
| KI-08 | Reviews are not reachable and their services are incompatible with models | Root URLconf comments out `reviews.urls`; `review_eligibility.py` uses `Agreement.status`, `application__vacancy`, `completed_at` | Review feature unavailable; enabling routes alone is insufficient |
| KI-09 | Disputes use session auth while API uses JWT, and caretaker ownership check is invalid | `disputes/views.py` `@login_required`; `agreement.caretaker == user` compares `UserProfile` with `User`; queryset filters `agreement__caretaker=request.user` | SPA cannot authenticate to disputes; caretaker access fails; non-staff listing fails |
| KI-10 | Dependency installation is broken | `requirements.txt` line 11 `tzdata==2025.3asgiref==3.11.0`; duplicate pins throughout | Clean backend install from the manifest fails |
| KI-11 | Production settings are unsafe and not environment-configurable | `settings.py`: `DEBUG=True`, `CORS_ALLOW_ALL_ORIGINS=True`, `CORS_ALLOW_CREDENTIALS=True`, `ALLOWED_HOSTS` localhost, `AUTH_COOKIE_SECURE=False` | Not deployable securely; cross-origin exposure and insecure cookies over HTTP |

## High

| ID | Issue | Evidence | Impact |
|---|---|---|---|
| KI-12 | `"services"` app has no source package | `INSTALLED_APPS` includes `"services"`; top-level `services/` only contains stale `__pycache__`; `search/services/apps.py` is nested and not importable as top-level `services` | Django may fail to load apps; startup unverified |
| KI-13 | Two unrelated `Location` models | `accounts.Location` (`locations`, Decimal, radius) vs `location.Location` (`location_location`, Float, address) | Profile, location API, search, and unused services disagree on the model; data split and wrong field access |
| KI-14 | Caretaker profile update serializer declares fields not on the model | `caretakers/serializers.py`: `document`, `latitude`, `longitude`; `UserProfile` fields are different | `PUT /api/profile/update/` fails serializer construction; profile cannot be edited through API |
| KI-15 | Frontend profile form is non-functional | `Proile.jsx` has local state only, no API calls, no submit handler, no initial fetch | Caretaker cannot manage profile or upload verification documents |
| KI-16 | Careseeker redirects and logout links target non-existent routes | `SignIn.jsx`, `Header.jsx` → `/careseeker-dashboard`; `DashboardLayout.jsx`, `NavBar.jsx`, `ProfileDropdown.jsx` → `/login` | Careseeker login/dashboard navigation lands on blank route; admin/careseeker logout navigation fails visually |
| KI-17 | Admin navigation links target undeclared routes | `NavBar.jsx`: `/admin/dashboard`, `care-seekers`, `services`, `/admin/profile`; `App.jsx` declares only index, document-requests, manage-user, view-user/:id | Blank pages; admin mobile has no navigation at all |
| KI-18 | Caretaker dashboard route is public while it makes authenticated queries | `/find-careseekers` has no guard; `useVacancyApplications` calls `my-applications` requiring auth | Anonymous visitor sees error state for My Applications and authenticated-only features; demo content misleads |
| KI-19 | No role check on application submission or agreement generation | `ApplyVacancyView` only `IsAuthenticated`; `GenerateAgreementView` only `IsAuthenticated` and no ownership checks | Any authenticated user can apply; any authenticated user can attempt agreement generation for arbitrary IDs |
| KI-20 | `/caretaker/profile` is unguarded and lacks a layout | `App.jsx` declares `/caretaker` with child `profile` and no `ProtectedRoute` or element | Public access to an authenticated-profile screen; inconsistent shell |
| KI-21 | Logout does not revoke tokens and refresh flow is absent | `LogoutView` deletes cookies only; no refresh endpoint, no token blacklist app installed | Stolen access tokens remain valid up to 1 day; 7-day refresh settings unused; session expiry not handled by Axios |
| KI-22 | Document verification does not update user/profile verification or review metadata | `AdminVerifyDocumentView` saves only `status`; no writes to `reviewed_at`, `reviewed_by`, `User.is_verified`, `UserProfile.verification_status` | Approval does not change verification standing; audit fields stay empty |
| KI-23 | `UserProfile.objects.get_or_create(user=...)` in review rating update omits required fields | `reviews/service/rating_update.py`; `hourly_rate` is required with no default | Rating update fails when profile does not exist |
| KI-45 | No code path creates a `UserProfile` | Registration, profile views, and admin flows do not create profiles; no signals exist; only the review rating service attempts `get_or_create` and fails on required fields | New users have no profile; profile update returns 404, profile reads return nulls, and agreement generation has no profile to reference |
| KI-46 | Django superusers default to `role="careseeker"` | `accounts/models.py` `create_superuser` sets `is_staff`/`is_superuser`/`is_verified` but not `role`; `role` defaults to `careseeker` | Custom role-based admin endpoints deny CLI-created superusers until `role` is manually set to `admin` |

## Medium

| ID | Issue | Evidence | Impact |
|---|---|---|---|
| KI-24 | Frontend caretaker service URLs omit trailing slashes | `caretaker.service.js`: `/vacancy/vacancies` for GET/POST; backend routes end with `/` | GET may rely on redirect; POST can fail under `APPEND_SLASH` semantics |
| KI-25 | Application success check expects HTTP 200 | `VacancyCard.jsx` checks `res.status === 200`; DRF create returns `201` | Successful application shows no success toast |
| KI-26 | No query invalidation after applying | `VacancyCard` calls `postApply` directly; no `invalidateQueries` | My Applications list does not refresh immediately |
| KI-27 | Duplicate and inconsistent cookie authenticators | `accounts/authentication.py`, `caretakers/authentication.py`, `documents/authentication.py` | Divergent token handling; harder security review and testing |
| KI-28 | Admin pending document UI filter/state synchronization is fragile | `UserRequestVerify` copies `data` prop into state once; parent filters props by status | Filtering may not update displayed cards as expected; needs runtime confirmation |
| KI-29 | `GetUserProfile` exposes profile summaries to any authenticated user | No ownership or role restriction beyond `IsAuthenticated` | Broad profile discovery; email is hidden but other profile fields are visible |
| KI-30 | Search does not restrict candidates to caretaker role; invalid params uncaught | `search/views.py` starts from all `UserProfile`; `float()`, `strptime()` unwrapped | Non-caretaker profiles can appear (once search works); malformed query values cause 500 |
| KI-31 | Dispute inputs are weakly validated | `disputes/views.py` accepts arbitrary `status`; `json.loads` uncaught; double `disputes` path segment | Invalid statuses stored; malformed JSON 500; awkward API path |
| KI-32 | Upload duplicate-type and Cloudinary errors leak exception text | `documents/views/user_views.py` catches broad `Exception` and returns `str(e)` with 500 | Information disclosure and poor client error handling |
| KI-33 | Unused/invalid `DocumentSerializer` | `documents/serializers.py` imports `accounts.models.Document` (commented out) and field `file_path` (model has `file_url`) | Importing it raises errors; dead code misleads |
| KI-34 | Admin profile page expects non-existent document field | `IndividualProfile.jsx` uses `profile.document`; endpoint never returns it | Document section always shows "No document uploaded" |
| KI-35 | Dashboard and landing display demo data as if real | caretaker stats/requests/earnings/performance, care request detail, admin chart/top lists, hero stats | Misrepresents platform state to users |
| KI-36 | No catch-all frontend route and many inert buttons | `App.jsx` fallback commented out; dashboard buttons lack handlers | Blank pages on unknown URLs; controls appear broken |
| KI-37 | `search.Caretaker.__str__` references missing `user.username` | `search/models.py`; custom `User` has no `username` | String representation raises `AttributeError` |
| KI-38 | Django admin has no domain model registrations | All app `admin.py` files are placeholders | Admins cannot manage templates, users, vacancies, or other domain data through Django admin |

## Low / maintainability

| ID | Issue | Evidence |
|---|---|---|
| KI-39 | Duplicate layout components and dead/demo components | `pages/admin/AdminLayout.jsx` and `components/AdminLayout.jsx`; unused `AsideBar`, `ReqTable`, `ProfileDropdown` props |
| KI-40 | Inconsistent branding | Aashrya / Ashrya / Aashram / CareConnect / CaringHands / Care Admin |
| KI-41 | Default template READMEs and no contributor guidance | Root README has one line; `frontend/README.md` is default Vite text |
| KI-42 | Unused OpenCV helpers with duplicate implementations and unlisted dependency | `documents/Opencv/photoQuality.py`, `middleware/documentValidation.py`; no `cv2` in requirements |
| KI-43 | Stale nested `search/services` app | `apps.py` declares `name='services'`, empty modules, unused `geo.py` importing wrong Location; no migrations |
| KI-44 | Potential circular import between `accounts.models` and `caretakers.models` | `accounts/models.py` imports `UserProfile`; `caretakers/models.py` imports `Location` and uses `settings.AUTH_USER_MODEL` |

## Needs investigation (not confirmed defects)

- Whether Django can start with the `"services"` app entry and the current stale directory.
- Whether all migrations apply cleanly to a fresh PostgreSQL database.
- How Cloudinary credentials are expected to be supplied; no settings keys exist.
- Whether Django's `APPEND_SLASH` behavior breaks the no-trailing-slash POST paths in the current browser/axios setup.
- Whether `UserRequestVerify` local state fails to reflect parent filter changes in practice.
- Actual browser behavior and lint/build errors, because dependencies were not installed.
