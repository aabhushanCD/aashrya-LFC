# Changelog

This changelog records documentation baselines and notable repository states. It is not a product release history; no version tags or release artifacts were found in the repository.

## 2026-12-17 — Feature-owned TypeScript types

### Changed

- Moved domain/API types out of `src/shared/types` into feature folders:
  - `features/auth/types/auth.ts`
  - `features/profile/types/profile.ts`
  - `features/location/types/location.ts`
  - `features/vacancies/types/vacancy.ts`
  - `features/applications/types/application.ts`
  - `features/agreements/types/agreement.ts`
  - `features/disputes/types/dispute.ts`
  - `features/documents/types/document.ts`
  - `features/admin/types/admin.ts`
- Kept only generic API primitives (`ApiErrorData`, `ApiFieldErrors`, `NumericValue`) in `shared/types/api.ts`.
- Updated all feature/shared imports; removed the old shared type barrel and domain files.
- Updated README and frontend/coding docs to describe feature-owned types.

### Verified

- `npm run typecheck`, `npm run lint`, `npm test` (6 tests), and `npm run build` pass.

## 2026-12-17 — Frontend TypeScript migration

### Changed

- Converted all frontend source and tests from `.js/.jsx` to `.ts/.tsx`; no JavaScript source files remain under `frontend/src`.
- Added TypeScript tooling: `typescript`, `@types/node`, `typescript-eslint`.
- Replaced minimal `tsconfig.json` with project references: `tsconfig.app.json` (strict, `noUncheckedIndexedAccess`, `verbatimModuleSyntax`, `noUnusedLocals/Parameters`) and `tsconfig.node.json`.
- Added `npm run typecheck` (`tsc -b`); `npm run build` now runs `tsc -b && vite build`.
- Added typed API/domain models under `src/shared/types` for auth, profiles/locations, vacancies, applications, agreements, disputes, documents, and admin users.
- Typed all feature services with request/response generics, typed shared UI props, typed auth context, form/event handlers, React Query data guards, and route params.
- Renamed Vite config to `vite.config.ts`; Vitest setup/tests converted to TypeScript.
- Updated ESLint for TypeScript, CI frontend job now runs typecheck, and docs updated.

### Verified

- `npm run typecheck`, `npm run lint`, `npm test` (6 tests), and `npm run build` pass.

## 2026-12-16 — CI/CD foundation

### Added

- `.github/workflows/ci.yml`: PostgreSQL-backed Django check/migration check/collectstatic/tests; frontend npm ci, lint, Vitest tests, build and artifact; dependency audits.
- `.github/workflows/cd.yml`: GHCR backend/frontend image builds, optional Render deploy hooks, health smoke check, production environment.
- `.github/workflows/codeql.yml`, `.github/dependabot.yml`, `.github/CODEOWNERS`, PR template.
- Backend and frontend Dockerfiles, Nginx SPA config, `.dockerignore` files, and `.env.example` templates.
- `/healthz/` database health endpoint.
- Environment-driven settings for DEBUG, hosts, CORS, CSRF trust, cookies, and DB SSL; WhiteNoise static serving; static root.
- Baseline backend tests for registration role guard, application→agreement→work→dispute flow, admin actions/notifications, and health check.
- Vitest setup and baseline tests for error helpers, validators, and StatusBadge.
- Cleaned/deduplicated `requirements.txt`, added gunicorn/whitenoise and `requirements-dev.txt`.

### Verified

- Backend `manage.py check` and 3 API tests pass.
- Frontend 6 Vitest tests, lint, and build pass.
- Local credentials file `.env` removed from Git tracking (local file preserved) and replaced by `.env.example`.

## 2026-12-16 — Agreement lifecycle after application acceptance

### Added

- Agreement fields: application link, dates, work schedule, tasks, special terms, lifecycle timestamps, termination reason; status `completion_requested`; migration `agreement/0002`.
- Agreement acceptance form modal capturing terms when a careseeker accepts an applicant; backend generates agreement text from template or built-in layout.
- Agreement APIs: detail, caretaker accept/start, request completion, careseeker confirm completion, terminate with reason; legacy generate returns 410.
- Agreements pages for careseeker/caretaker and shared agreement detail page with document, lifecycle, actions, related disputes, and raise-dispute link.
- Dispute creation limited to active/completion_requested/completed/terminated agreements; admin notifications created on new disputes.
- Admin dashboard active dispute stat and recent list.
- Seed data: 3 agreements (pending, active, completed) with full terms and linked applications.

### Verified

- `agreement/0002` migration applied; `manage.py check` passes.
- API lifecycle tested: pending dispute blocked (400), caretaker accept → active, request completion → completion_requested, caretaker confirm blocked (403), careseeker confirm → completed with timestamp.
- Application acceptance with terms generated pending agreement with dates/schedule and final text including special terms.
- `npm run lint` and `npm run build` pass (build reports only a non-blocking chunk-size warning).

## 2026-12-16 — Dispute resolution backend and UI

### Backend

- Replaced session-authenticated function views with DRF cookie-JWT API under `/api/disputes/` (removed double `disputes/` path).
- Fixed participant checks for caretakers via `agreement.caretaker.user`; added reporter/admin permission rules.
- Extended `Dispute` model: `opened_by`, `category`, `priority`, `created_at`, `updated_at`, `resolved_by`, `resolved_at`; migration `disputes/0002` applied.
- Added serializers for list/detail/create/update/admin transitions and validation.
- Added create, list/filter, detail, reporter edit, withdraw (no hard delete), and admin review/resolve/close transitions with required resolution and `AdminActionLog` entries.
- Added `GET /api/agreement/` participant/admin scoped agreement list.
- Updated seed data: second accepted application/agreement, 3 disputes (open, under_review, resolved).

### Frontend

- Added `features/disputes` pages/components/services and `features/agreements` service.
- Added Disputes navigation for careseeker, caretaker, and admin.
- Added list page with stats/search/status filters and Raise a dispute flow using agreement selection, category, priority, and validated description.
- Added shared detail page with lifecycle steps, agreement summary, resolution panel, reporter edit/withdraw, and admin start-review/resolve/close modals.
- Added `under_review`/`resolved` badge styles.

### Verified

- Migration applied and `manage.py check` passes.
- API checks passed: create (201), duplicate active dispute blocked (400), edit, non-participant blocked (403), withdraw closed, admin under_review, missing resolution blocked (400), resolve with resolver recorded.
- `npm run lint` and `npm run build` pass.

## 2026-12-16 — Automatic address detection for current location

### Added

- `GET /api/location/resolve/` authenticated reverse-geocoding endpoint backed by OpenStreetMap Nominatim (`location/geocoding.py`), returning concise `address`, `area`, `city`, `district`, `state`, and display name.
- Optional `GEOCODING_API_URL` and `GEOCODING_USER_AGENT` environment settings.
- Shared `features/location/LocationForm` and `locationService`, now used by both Account and Caretaker Profile pages.
- "Use current location" now fills latitude/longitude and automatically populates the address/city/area, with loading state and editable result.
- `/api/location/set/` auto-resolves a missing/blank address server-side; coordinates are still saved if provider lookup fails.
- Location serializer accepts blank address for geocoding fallback.

### Verified

- `python manage.py check` passes; backend restarted with the new endpoint.
- Resolve test at Kathmandu coordinates returned `Kamalpokhari, Kathmandu Metropolitan City, Kathmandu, Bagamati Province`.
- Invalid latitude returned HTTP 400 with a clear message.
- Saving blank address with coordinates auto-filled `Itapukhu, Lalitpur, Bagamati Province`.
- `npm run lint` and `npm run build` pass.

## 2026-12-16 — Careseeker vacancy detail and clickable applicant navigation

### Added

- `/careseeker/vacancies/:id` vacancy detail page with open/close toggle, delete confirmation, applicant counts, applicant cards with profile links, contact info, and accept/decline actions.
- Vacancy cards, dashboard rows, applicant vacancy titles, and vacancy-selector flows link to the careseeker vacancy detail page.
- Applicant avatars, names, and rows are clickable links to `/users/:id`; careseeker dashboard latest applicants rows navigate to profiles.

## 2026-12-16 — User profile and vacancy detail pages

### Added

- Shared `/users/:userId` route with `UserProfilePage` for caretakers, careseekers, and own profile viewing.
- `/caretaker/jobs/:id` route with `VacancyDetailPage`: full role details, poster summary with stats, link to poster profile, apply modal, and applied status.
- Profile entry points from the account menu, caretaker profile page, account page, vacancy cards, vacancy detail, and applicant cards.
- Admin document review now links to the applicant's admin user detail page.
- `/api/profile/<id>/` now returns role, join date, own-profile flag, contact details for self/admin only, unified location, and role-specific stats.
- Saving a location as a caretaker now links the saved `location.Location` to `UserProfile.location`.

### Verified

- `python manage.py check` passes.
- `npm run lint` and `npm run build` pass.
- API checks: careseeker vacancy poster profile returns role/stats; caretaker public profile returns ratings, verified status, location, and hidden contact details for non-owners.

## 2026-12-16 — Demo data seeding command

### Added

- `accounts/management/commands/seed_data.py`: idempotent `python manage.py seed_data` command.
- Seeds 5 demo accounts (1 admin, 2 careseekers, 2 caretakers), 2 caretaker profiles, 2 profile locations, 4 vacancies, 4 applications, 1 agreement, and 4 verification documents.
- Seeded verification states include approved, pending, and rejected-with-reason documents so caretaker document UI and admin review queue have data.
- Added seed credentials and behavior to `docs/setup-and-installation.md` and `docs/development/development-workflow.md`.

### Verified

- Ran the command twice with no duplicate seeded records.
- Logged in as seeded admin, careseeker, and caretaker through the running API.
- Careseeker sees 2 owned vacancies and 3 applications; caretaker sees 2 own applications; admin sees 1 pending document.
- Existing non-seeded users and records are left untouched.

## 2026-12-16 — Feature-based frontend restructure

### Changed

- Reorganized `frontend/src/` into feature modules under `src/features/`:
  - `landing`, `auth`, `account`, `careseeker`, `caretaker`, `admin`
  - shared domain services for `vacancies`, `applications`, `profile`, and `auth`
- Moved routing/bootstrap concerns to `src/app/` (`App.jsx`, `ProtectedRoute.jsx`, `NotFoundPage.jsx`); `src/main.jsx` remains the entry point.
- Moved cross-feature UI, layout, constants, API plumbing, and utilities to `src/shared/`:
  - `shared/components/layout/AppLayout.jsx`
  - `shared/components/ui/*` (one component per file + barrel `index.js`)
  - `shared/constants/navigation.js`
  - `shared/services/apiClient.js`, `apiEndpoints.js`
  - `shared/utils/errors.js`, `format.js`, `validators.js`
- Standardized feature page filenames with the `Page.jsx` suffix and updated component function names to match.
- Removed the old `src/pages`, `src/components`, `src/context`, `src/layouts`, `src/routes`, `src/services`, and `src/utils` folders.
- Updated documentation: frontend overview, directory structure, architecture, components, routing, state management, coding conventions, development workflow, module references, and changelog.

### Verified

- `npm run lint` passes.
- `npm run build` passes.
- Vite dev server restarted successfully with the new paths at `http://localhost:5173/`.

## 2026-12-16 — Frontend flow rebuild and backend compatibility fixes

### Frontend

- Rebuilt the public landing page and auth screens with role-aware CTAs, validation, inline errors, auto-login after sign-up, password visibility, and role-based redirects.
- Added a shared responsive `AppLayout` for careseeker, caretaker, and admin workspaces with role navigation, mobile drawer, account menu, and sign-out.
- Added `ProtectedRoute` behavior for all role paths, legacy-path redirects, scroll-to-top, and a catch-all 404 page.
- Replaced demo careseeker screens with live dashboard, vacancy create/edit/close/delete, applicant filters, accept-with-price (agreement creation), and decline flows.
- Replaced demo caretaker screens with live dashboard, job search/filter/apply, application tracking/withdrawal, professional profile, location, and document upload/replace/delete with status/rejection feedback.
- Replaced admin demo screens with live overview, user search/filter/list/detail, and pending document review with image/PDF preview, approval, and rejection reason.
- Added shared loading, error/retry, empty, modal, status-badge, form-field, stat-card, and avatar components.
- Added a centralized service layer and error parser; added `VITE_API_BASE_URL` support with localhost fallback; added 401 event handling in `AuthContext`.
- Removed unused demo components, duplicate layouts, local UI primitives, and unused dependencies (`@radix-ui/*`, `@headlessui/react`, `class-variance-authority`, `clsx`, `tailwind-merge`, `framer-motion`, `react-icons`, `recharts`, `tanstack`, direct `react-router`).
- Verified `npm run lint` and `npm run build` pass.

### Backend

- Registration now rejects `admin` role and auto-creates a caretaker `UserProfile`.
- Superusers now default to `role="admin"`.
- Fixed profile serializer/views to use real model fields and location address/coordinates.
- Fixed location upsert to validate before writing.
- Applications now require caretaker role, reject closed vacancies, support careseeker applicant listing by vacancy, and accept/reject using `Vacancy.posted_by`.
- Accepting an application now creates a valid `Agreement` transactionally using the agreed price.
- Added `GET /api/document/my/`, upload size/type checks, duplicate-type handling before Cloudinary upload, reviewer metadata/reason, verification propagation to user/profile, and admin-only pending-document access.
- Added `posted_by_name` to vacancy serialization and caretaker contact/profile details to application serialization.
- Backend Python syntax compilation passes; runtime against PostgreSQL/Cloudinary remains unverified.

### Still open

- Agreement generation endpoint, reviews, disputes authentication, payments, notifications, search field mismatches, duplicate Location models, requirement-file cleanup, tests, CI, and production deployment hardening.

## 2026-12-16 — Documentation baseline

### Added

- Initial project documentation under `docs/`, describing the codebase at commit `65a2af9`.
- Project overview, architecture, directory structure, technology stack, setup/installation, and environment variable references.
- Database overview, model/schema reference, and data-flow documentation.
- Backend overview, API reference, authentication/authorization analysis, and business-logic rules.
- Frontend overview, routing/navigation, component inventory, and state-management documentation.
- Per-module implementation documentation, development conventions/workflow/testing guides, and deployment guide.
- Implementation status report, known issues register, missing-features list, and prioritized roadmap.

### Recorded findings

- Frontend: React 19 + Vite 7 SPA with role-specific routes and a hard-coded localhost API base.
- Backend: Django 6 + DRF API with cookie JWT authentication and PostgreSQL via `DATABASE_URL`.
- Most developed static flows: authentication, vacancy creation/browsing, caretaker application submission, and admin document review.
- Core gaps: broken application/agreement field references, broken profile/search field access, unmounted reviews, session-based disputes, no payments/notifications, no tests, and no deployment configuration.

### Not changed

- No application source code, configuration, migrations, or dependencies were modified.

## Repository history snapshot (before documentation)

Recent commit subjects visible in Git history at the time of analysis (not a complete project history):

| Date | Commit subject |
|---|---|
| 2026-03-18 | `admin can view individual user profile` |
| 2026-03-18 | `fixed careseeker dashboard` |
| 2026-03-18 | `fixed createpost both for requirement addition` |
| 2026-03-17 | `solving application bugs and imporving application` |
| 2026-03-17 | `modular getting and improving agreement` |
| 2026-03-17 | `fixing crete post` |
| 2026-03-17 | `application fixed` |
| 2026-03-17 | `frontend view vaccancy post added` |
| 2026-02-23 | `application created and vaccancy post backend and front end fixed and admin folder structure managed` |
| 2026-02-03 | `admin sidebar modified and bugs fix` |

No release versions or deployment milestones are documented in the repository.
