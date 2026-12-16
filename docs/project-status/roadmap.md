# Roadmap

This roadmap is derived from the confirmed gaps in the current code. It does not assume a release date or product owner. Items are ordered by the priorities requested: critical issues, incomplete core functionality, missing integrations, security/reliability, testing, UI/UX, and performance.

## Priority 1 — Critical issues and buildability

These items block everything else or create immediate security exposure.

1. **Make the project installable and startable**
   - Correct the malformed and duplicated lines in `requirements.txt` (KI-10).
   - Resolve the `"services"` app entry and the stale/nested `search.services` code (KI-12).
   - Add a `.env.example` and document the Cloudinary credential mechanism (KI-11, environment docs).
   - Verify migrations on a fresh PostgreSQL database and run `manage.py check`.
2. **Close critical authorization holes**
   - Remove `admin` from publicly selectable registration roles (KI-01).
   - Enforce admin-only access on the pending-document list (KI-02).
   - Add role/ownership checks to application submission and agreement generation (KI-19).
   - Decide and enforce guards for `/find-careseekers` and `/caretaker/profile` (KI-18, KI-20).
3. **Resolve foundational model contradictions**
   - Choose one `Location` model and migrate/remove the other (KI-13).
   - Decide whether `CareRequest` is replaced by `Vacancy`; remove or implement consistently.
   - Decide whether `search.Caretaker` or `UserProfile` is the caretaker profile source (use `UserProfile` consistently).

## Priority 2 — Complete core marketplace functionality

1. **Fix application review and acceptance**
   - Replace `Vacancy.careseeker` references with the actual owner field (KI-03).
   - Redesign agreement creation from an accepted application with valid required fields and a link to the application (KI-04).
   - Add tests for duplicate prevention, ownership, and status transitions.
2. **Complete the agreement lifecycle**
   - Fix profile lookup and template rendering in agreement generation (KI-05).
   - Define and persist dates, terms, and price; add listing/detail and completion/termination.
   - Implement careseeker acceptance/countersignature or adjust the model to actual business rules.
3. **Repair profile, location, and search**
   - Rewrite profile serializer/views against real `UserProfile` fields and `location.Location.address` (KI-06, KI-14).
   - Fix search field names (`avg_rating`, `id`), restrict to caretakers, validate query parameters (KI-07, KI-30).
   - Add availability write API/UI if search availability filtering is to be used.
4. **Expose and fix reviews**
   - Align review eligibility with the final agreement/completion model; mount URLs; add scheduled/manual visibility processing; fix rating profile creation (KI-08, KI-23).
5. **Build missing careseeker UI**
   - Vacancy list/detail/edit, applicant list with accept/reject, agreement view.
   - Replace placeholder `CareRequestForm`, `ManageCareRequest`, `ApplicationViewer` or remove them.
6. **Connect caretaker profile and document upload UI**
   - Make `Proile.jsx` fetch/save real profile data and upload documents (KI-15).

## Priority 3 — Missing integrations

1. **Authentication end-to-end:** refresh endpoint and interceptor, token revocation or session strategy, password reset/change, email verification.
2. **Convert disputes to the active API authentication model**, fix caretaker comparisons, validate statuses, and add frontend.
3. **Notifications:** create notifications on application, document, and agreement events; add list/read endpoints and UI. Add messaging only if it is a confirmed requirement.
4. **Payments/escrow:** only after product requirements and a provider are chosen; implement state transitions, permissions, audit, and UI.
5. **Verification propagation:** document approval updates user/profile verification flags and reviewer metadata.
6. **Admin analytics:** replace demo chart/lists with real aggregations once data model is stable.

## Priority 4 — Security and reliability

1. Make settings environment-aware: `DEBUG`, hosts, CORS origin allowlist, secure cookies (KI-11).
2. Consolidate the three cookie authenticators and add consistent error responses.
3. Add password validation on registration, rate limiting on login/upload, and upload constraints (size/type/content).
4. Replace broad `except Exception` handlers that expose internal errors; add structured logging.
5. Wrap multi-step state changes (application accept → agreement, document review) in transactions.
6. Add database constraints that match business rules (duplicate applications, agreement application link) where appropriate.
7. Add CI checks once tests exist.

## Priority 5 — Testing

1. Add backend API tests for auth/permissions, vacancies, applications, profiles, search, documents (mock Cloudinary), and each fixed flow.
2. Add frontend tests for auth/guard/navigation behavior, forms, admin verification, and error states.
3. Test migrations on a clean PostgreSQL instance in CI.
4. Establish minimum coverage targets and a documented test command.

## Priority 6 — UI/UX

1. Fix broken route targets (`/careseeker-dashboard`, `/login`, admin links) and add a not-found page (KI-16, KI-17, KI-36).
2. Replace or clearly label demo dashboard/marketing content (KI-35).
3. Add mobile admin navigation and accessible controls/labels.
4. Normalize branding and page titles.
5. Improve loading, empty, and error states; show user-friendly messages instead of raw error objects/`alert()`.
6. Remove dead components and duplicate layouts.

## Priority 7 — Performance and optimization

Do not optimize before the core flows work. Once functional:

1. Add pagination/filtering to list endpoints (vacancies, users, documents, reviews, disputes) and stop client-side slicing of full result sets.
2. Replace per-result location queries in search with `select_related`/annotations or a database distance strategy.
3. Add indexes based on real query patterns (vacancy status/location, application status, agreement status).
4. Batch auth bootstrap/refetch behavior and configure React Query caching/stale times intentionally.
5. Split frontend routes with code splitting if bundle size warrants it.

## Suggested sequencing

```mermaid
flowchart LR
    P1["P1 Buildability + security holes + model decisions"] --> P2["P2 Core flows: applications, agreements, profiles, search, reviews"]
    P2 --> P3["P3 Integrations: auth completion, disputes, notifications, payments"]
    P2 --> P5["P5 Tests alongside each fix"]
    P1 --> P4["P4 Hardening"]
    P2 --> P6["P6 UX cleanup"]
    P6 --> P7["P7 Performance"]
```

Testing and security work should proceed alongside feature repairs rather than only after them, because the current flows have multiple cross-module inconsistencies.
