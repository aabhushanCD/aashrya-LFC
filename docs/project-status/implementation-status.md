# Implementation Status

This report originally classified the codebase as inspected at commit `65a2af9`. All findings were from static source analysis; no backend runtime environment was configured. Status definitions are in the [documentation index](../README.md).

> **Update — 2026-12-16:** A frontend rebuild and targeted backend compatibility pass implemented the main marketplace flows. Frontend `npm run lint` and `npm run build` pass; backend Python files compile. Backend runtime remains unverified.
>
> | Area | Updated status |
> |---|---|
> | Sign-up/sign-in/role flows | **Implemented** in frontend; public admin registration removed, caretaker profile auto-created, role redirects fixed, auto-login after sign-up added |
> | Role guards & navigation | **Implemented** for all role workspaces with shared responsive `AppLayout` and 404/legacy redirects |
> | Careseeker dashboard, vacancy create/edit/open-close/delete | **Implemented** |
> | Careseeker applicants, accept (creates agreement), decline | **Implemented** |
> | Caretaker dashboard, job search/filter/apply, applications/withdraw | **Implemented** |
> | Caretaker profile, location, document upload/replace/delete | **Implemented** (Cloudinary credentials required at runtime) |
> | Admin dashboard/user list/user detail/document review | **Implemented** with live data; reject reason and verification propagation added |
> | Pending document access, application role checks, reviewer metadata | **Fixed** |
> | Agreement generation, reviews, disputes, payments, notifications, search, availability | **Still incomplete/broken** as described below |
> | Backend install/startup/migrations, tests, CI, deployment | **Still open/unverified** |
>
> The matrix below describes the original baseline; use this table and the [known issues](known-issues.md#resolved-in-the-2026-12-16-frontendbackend-pass) resolution table for current status.

## Summary

| Status | Count | Areas |
|---|---|---|
| **Implemented** (static path) | 5 | Sign-up/sign-in, vacancy creation, caretaker vacancy browsing, caretaker application submission/list, admin document review UI |
| **Partially implemented** | 10 | Authorization, vacancy management, application review, agreements, profiles, search/location, document workflow, admin user management, reviews, disputes |
| **Not implemented** | 3 | Payments/escrow, notifications/messages, automated testing/CI/deployment |
| **Needs Investigation** | 2 | Cloudinary credential loading; clean install/startup and migration validity |

No area was runtime-verified. “Implemented” below means a coherent source path exists from entry point to data access, not that it has been tested.

## Feature status matrix

| # | Feature | Status | Evidence / current implementation | Missing or blocking | Detailed reference |
|---|---|---|---|---|---|
| 1 | Phone/password registration and login | **Implemented** (static) | `accounts/views.py` register/login; `AuthContext`, `SignIn`, `SignUp`; JWT cookies | Security/flow gaps: admin self-registration, no refresh, redirect bug for careseeker; no tests | [Module 1](../modules/module-documentation.md#1-authentication-and-registration) |
| 2 | Session bootstrap, logout, role redirects | **Partially implemented** | `/authme/`, `AuthContext`, `ProtectedRoute`; logout clears cookies | Missing `/careseeker-dashboard` and `/login` routes; no refresh/revocation; auth expiry not handled globally | [Authentication](../backend/authentication-and-authorization.md) |
| 3 | Role-based route protection and API authorization | **Partially implemented** | `ProtectedRoute`; per-view permissions; admin profile role checks | Unguarded `/caretaker/profile`; public caretaker API dashboard; pending docs readable by any authenticated user; missing role checks on apply/generate; disputes use session auth | [Module 2](../modules/module-documentation.md#2-role-based-authorization-and-route-protection) |
| 4 | Careseeker vacancy creation | **Implemented** (static) | `CreatePost.jsx` posts to `/vacancy/vacancies/`; `VacancyListCreateAPIView` saves `posted_by=request.user` | No UI for `work_type`/`status`; create UI route reachable after login only if user manually lands on `/careseeker` or via Hero | [Module 3](../modules/module-documentation.md#3-careseeker-vacancy-management) |
| 5 | Careseeker vacancy list, detail, edit, delete UI | **Not implemented** in frontend | Backend CRUD exists for owner/admin; careseeker queryset scoped to own vacancies | No careseeker page calls these APIs | [Module 3](../modules/module-documentation.md#3-careseeker-vacancy-management) |
| 6 | Caretaker vacancy browsing | **Implemented** (static) | `useVacancy` → GET `/vacancy/vacancies`; `VacancyCard` | Missing trailing slash in service URL; no filters or working View Details; dashboard is public | [Module 4](../modules/module-documentation.md#4-caretaker-vacancy-browsing-and-applications) |
| 7 | Caretaker application submission, own list, delete | **Implemented** (static) | `postApply`, `myApplications`, `MyApplications`; backend duplicate check, scoping | Success checks 200 not 201; no query invalidation; any role can apply; no delete UI; no role check | [Module 4](../modules/module-documentation.md#4-caretaker-vacancy-browsing-and-applications) |
| 8 | Careseeker application review, accept, reject | **Partially implemented / broken** | `VacancyApplicationsView`, `AcceptApplicationView`, `RejectApplicationView` | Queries/checks use non-existent `Vacancy.careseeker`; accept creates invalid `Agreement`; no frontend applicant UI | [Module 5](../modules/module-documentation.md#5-application-review-and-acceptance) |
| 9 | Agreement generation and acceptance | **Partially implemented / broken** | Models, serializer, generate and accept views; template formatting | `UserProfile.caretaker_id` missing; invalid fields on Agreement creation; no listing/completion; no frontend; reviews depend on non-existent fields | [Module 6](../modules/module-documentation.md#6-agreements) |
| 10 | Caretaker profile API | **Partially implemented / broken** | `UserProfile`, GET/PUT views, admin profile endpoints; frontend two-step form | Serializer uses non-existent fields; GET reads `Location.name`; update cannot edit real profile fields; frontend form has no submit/API | [Module 7](../modules/module-documentation.md#7-caretaker-profile) |
| 11 | Location set and caretaker search | **Partially implemented / broken** | Location upsert endpoint; search view with filters, Haversine, serializer | Two Location models; missing `caretaker_id`/`rating` on UserProfile; rating filter wrong; no role filter; no frontend | [Module 8](../modules/module-documentation.md#8-location-and-caretaker-search) |
| 12 | Document upload/reupload/delete API | **Implemented** (static; Cloudinary unverified) | Multipart views, Cloudinary helpers, Document model with unique per type | No user-facing UI; no file constraints; duplicate upload error becomes 500; Cloudinary config unclear | [Module 9](../modules/module-documentation.md#9-document-verification) |
| 13 | Admin document review | **Partially implemented** | Pending list endpoint, verify endpoint, `DocumentVerificationPage`, `UserRequestVerify` approve/reject | Pending list permission flaw; verify only updates status; UI filter/state sync caveats | [Module 9](../modules/module-documentation.md#9-document-verification) |
| 14 | Admin user list and detail | **Partially implemented / broken with location** | Admin-only endpoints, `ManageUser`, `IndividualProfile`, `UserDataInTable` | Profile views fail when a user has a profile location; document section expects `profile.document` never returned; no user actions | [Module 10](../modules/module-documentation.md#10-admin-user-management) |
| 15 | Admin dashboard analytics | **Partially implemented / demo** | `AdminDashboard`, `CaretakerChart`, top lists and pending list | All data hard-coded; no aggregation API | [Module 11](../modules/module-documentation.md#11-admin-dashboard) |
| 16 | Reviews and ratings | **Partially implemented / not exposed** | Models, eligibility/visibility/rating services, views, URLconf | URL include commented out; services reference missing Agreement fields/relations; no frontend or scheduler | [Module 12](../modules/module-documentation.md#12-reviews-and-ratings) |
| 17 | Disputes | **Partially implemented / broken auth and ownership** | Model and six function views mounted under `/api/disputes/` | Session-only auth incompatible with SPA; caretaker UserProfile/User comparisons fail; no frontend; weak validation | [Module 13](../modules/module-documentation.md#13-disputes) |
| 18 | Payments and escrow | **Not implemented** | Two models only, empty views/tests | No URLs, views, provider, frontend, transitions | [Module 14](../modules/module-documentation.md#14-payments-and-escrow) |
| 19 | Notifications and messaging | **Not implemented** | `Notification` and `Message` models only | No endpoints, creation triggers, real-time, UI | [Module 15](../modules/module-documentation.md#15-notifications-and-messaging) |
| 20 | Care requests and availability | **Not implemented** as features | `CareRequest` and `Availability` models; placeholder careseeker pages; static detail page | No CareRequest APIs; no availability write API/UI; overlaps Vacancy | [Module 16](../modules/module-documentation.md#16-care-requests-and-availability) |
| 21 | Tests, CI, deployment, documentation | **Not implemented** / baseline docs added | Empty test stubs; default Vite README; no CI/container/prod config | No meaningful tests, no pipeline, build blockers; docs now describe current state | [Testing](../development/testing.md), [Deployment](../deployment/deployment-guide.md) |
| 22 | Environment and dependency buildability | **Needs Investigation** | `.env` loading and validation in settings; requirements file malformed; no env template; Cloudinary config absent | Clean install/startup/migrations not executed; `services` app entry has no source | [Setup](../setup-and-installation.md) |

## Interpretation

- **End-to-end core flow today (static):** register or sign in → create vacancy as careseeker → browse as caretaker → apply → view own application. Even this flow has authorization defects and unverified environment assumptions.
- **Broken immediately after that:** reviewing applicants, creating a valid agreement, accepting an agreement from an application, profiles with locations, search, reviews, disputes, and part of admin profile viewing.
- **Only data models exist for:** payments, notifications, messages, care requests, and availability (availability is read by search but has no write path).
- **No confidence in deployability** can be claimed from the repository: build dependencies, startup, and migrations are unverified or defective.

## Dependencies between modules

```mermaid
flowchart TD
    AUTH["Auth + roles"] --> VAC["Vacancy"]
    AUTH --> PROF["UserProfile"]
    AUTH --> DOCS["Documents"]
    AUTH --> LOC["Location"]
    PROF --> LOC
    VAC --> APPS["Applications"]
    APPS --> AGR["Agreements"]
    PROF --> AGR
    AGR --> REV["Reviews"]
    VAC --> REV
    AGR --> DISP["Disputes"]
    AGR --> PAY["Payments"]
    DOCS --> VERIFY["User verification status (not wired)"]
    REV --> RATING["UserProfile.avg_rating"]
```

Fixing agreements requires first fixing the application ownership model; reviews depend on a stable agreement/completion model; disputes depend on agreements and the authentication model; user verification depends on documents and profile/user fields.

See [Known issues](known-issues.md), [Missing features](missing-features.md), and the [Roadmap](roadmap.md) for the prioritized response.
