# Project Overview

> **Update — 2026-12-16:** The frontend now implements the full role-based marketplace flow for the supported features: sign-up/sign-in, careseeker vacancy management and applicant decisions, caretaker job search/applications/profile/documents, and admin user/document management. The current-state sections below that describe placeholder pages, demo data, broken navigation, or missing applicant/profile flows reflect the original baseline; see [Implementation status](project-status/implementation-status.md) and the [Changelog](CHANGELOG.md) for the updated state.

## What Aashrya is

Aashrya is a web-based care marketplace implemented as two applications in one repository:

- A **React single-page application** in `frontend/` for caretakers, careseekers, and administrators.
- A **Django REST API** in `backend/djangoserver/` that stores users, profiles, vacancies, applications, agreements, documents, reviews, disputes, and related records.

The code and UI describe a service that connects **careseekers** (people or households seeking care) with **caretakers** (people offering care services). A careseeker posts a vacancy, a caretaker applies, and the intended workflow continues through acceptance, an agreement, completed work, reviews, and payments. Only the earlier parts of that workflow are wired end to end.

## Purpose and objectives inferred from the code

The following objectives are visible in source code and UI text:

- Let users register and sign in by phone number as a `caretaker`, `careseeker`, or `admin`.
- Allow careseekers to publish care vacancies with title, description, location, salary, requirements, work type, and status (`CreatePost.jsx`).
- Allow caretakers to browse vacancies and submit applications (`CareTakerDashboard.jsx`, `applications/views.py`).
- Allow careseekers to accept or reject applications, intended to create an agreement (`applications/views.py`, `agreement/`).
- Verify user identity documents through upload and admin approval (`documents/`).
- Let administrators browse users, inspect individual profiles, and review pending documents.
- Search caretakers by availability, rate, rating, and distance (`search/`).
- Support reviews, disputes, escrow payments, notifications, and messaging (models and/or partial code only).

The landing page presents the service as "Trusted, Certified Caretakers For Your Loved Ones" and shows hard-coded marketing figures (`frontend/src/components/landing/Hero.jsx`). Those figures are presentation content, not live platform data.

## Intended users

| Role | Evidence in code | Current capabilities |
|---|---|---|
| **Careseeker** | `User.ROLE_CHOICES`, sign-up role selector, `/careseeker` routes | Register/sign in, open a careseeker shell, create a vacancy. Request management and applicant review are placeholders. |
| **Caretaker** | `User.ROLE_CHOICES`, `/find-careseekers`, caretaker profile models | Register/sign in, browse vacancies, apply, view own applications. Profile screen is a non-functional form. |
| **Admin** | `User.ROLE_CHOICES`, `/admin` routes, role-based permissions | View users and individual profiles, list pending documents and approve/reject them. |
| **Anonymous visitor** | Landing page and public routes | View landing page, sign-up, sign-in, and the public `/find-careseekers` page. |

The UI also labels users "vendor" in some model docstrings (`CareRequest.vendor`) and uses "client" in mock dashboard data. "Careseeker" is the role used consistently by authentication and the current APIs.

## Existing features by area

| Area | What exists | Status |
|---|---|---|
| Authentication | Phone/password registration and login, JWT access and refresh tokens in HttpOnly cookies, `/authme/`, logout cookie deletion | **Partially implemented** — core flow exists; role self-selection allows admin registration; no token refresh; limited authorization checks |
| Careseeker vacancy creation | Form posts a vacancy to `/api/vacancy/vacancies/` | **Implemented** for create; list/detail for the owner exist in the API but have no careseeker UI |
| Vacancy browsing | Caretaker dashboard loads vacancies and displays cards | **Implemented** static path, with URL slash caveats |
| Job applications | Caretakers apply, list own applications, delete own application; API has accept/reject endpoints | **Partially implemented** — applicant list and accept/reject are broken by missing model fields and have no careseeker UI |
| Agreements | Models, serializers, generate and caretaker-accept endpoints | **Partially implemented / broken paths** — generation references fields that do not exist; no frontend |
| Caretaker profile | Profile model and API views; two-step profile form in the frontend | **Partially implemented** — frontend form has no submit logic; API serializer and field access do not match the model |
| Location and caretaker search | Location set endpoint, search endpoint with filters and Haversine distance | **Partially implemented** — search references non-existent model fields; no frontend caller |
| Document verification | Cloudinary upload/reupload/delete, pending list, admin verify | **Partially implemented** — upload and verify APIs exist; admin UI lists and verifies; no caretaker upload UI; several review fields are never written |
| Reviews | Models, eligibility/visibility/rating services, view classes, URL patterns | **Not available at runtime** — `reviews.urls` is commented out in the root URLconf, and services reference non-existent fields |
| Disputes | Model and function-based views | **Partially implemented** — mounted, but uses session `@login_required`/`is_staff` while the API authenticates with JWT cookies; ownership check compares a `User` with a `UserProfile` |
| Payments | Escrow and payment models | **Not implemented** beyond the data model |
| Notifications and messaging | Notification and Message models | **Not implemented** as features; no endpoints or UI |
| Admin dashboard | User list, user detail, pending documents, verification actions | **Partially implemented** — user and document management use live APIs; chart and top lists use demo constants |
| Tests, CI, deployment | Empty Django test stubs and default Vite scaffolding | **Not implemented** |

## Current development status

This is an **early-stage, incomplete application**. The most functional vertical slice is: register/login as a careseeker, create a vacancy, log in as a caretaker, and apply to it. Everything after application submission is incomplete or broken. The admin user and document views are the second most complete area.

The repository history ends with active feature work on applications, agreements, careseeker pages, and admin profiles, which is consistent with the large amount of half-connected code. No release tags or deployment artifacts were found.

See [Implementation status](project-status/implementation-status.md) for the feature-by-feature classification and [Known issues](project-status/known-issues.md) for defects that block these flows.
