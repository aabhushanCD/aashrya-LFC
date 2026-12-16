# Aashrya Documentation

This directory documents the **Aashrya** care marketplace codebase as it exists in the repository, not as it was originally intended to work. The repository name uses "Aashrya"; the frontend title is "Ashrya", and the UI also uses the names "Aashram", "CareConnect", and "CaringHands".

## Documentation map

| Document | Purpose |
|---|---|
| [Project overview](project-overview.md) | What the application is, who it serves, and its current state |
| [Architecture](architecture.md) | System structure, module responsibilities, and data flow |
| [Directory structure](directory-structure.md) | Annotated repository tree |
| [Technology stack](technology-stack.md) | Languages, frameworks, libraries, and tooling |
| [Setup and installation](setup-and-installation.md) | Prerequisites and available run/build commands, including current blockers |
| [Environment variables](environment-variables.md) | Backend configuration read from the environment and frontend configuration gaps |
| [Database overview](database/database-overview.md) | Database engine, Django apps, and migration state |
| [Schema and relationships](database/schema-and-relationships.md) | Models, fields, keys, constraints, and relationships |
| [Data flow](database/data-flow.md) | How records move through the main workflows |
| [Backend overview](backend/backend-overview.md) | Django project structure and cross-cutting backend behavior |
| [API reference](backend/api-reference.md) | Mounted HTTP endpoints, permissions, payloads, and known defects |
| [Authentication and authorization](backend/authentication-and-authorization.md) | Custom user, cookie JWT, permissions, and access-control gaps |
| [Business logic](backend/business-logic.md) | Rules implemented in services, views, and serializers |
| [Frontend overview](frontend/frontend-overview.md) | React application structure and runtime |
| [Routing and navigation](frontend/routing-and-navigation.md) | Declared routes, navigation targets, and broken links |
| [Components](frontend/components.md) | Page, layout, feature, and UI components |
| [State management](frontend/state-management.md) | Authentication state, server state, and local state |
| [Module documentation](modules/module-documentation.md) | Feature-by-feature implementation and gap analysis |
| [Coding conventions](development/coding-conventions.md) | Patterns observed in the existing code |
| [Development workflow](development/development-workflow.md) | Local workflow and repository practices |
| [Testing](development/testing.md) | Existing test setup and coverage gaps |
| [Deployment guide](deployment/deployment-guide.md) | Current build configuration and missing production setup |
| [Implementation status](project-status/implementation-status.md) | Feature classification with evidence |
| [Known issues](project-status/known-issues.md) | Confirmed defects and risks found by static analysis |
| [Missing features](project-status/missing-features.md) | Confirmed absent functionality and incomplete flows |
| [Roadmap](project-status/roadmap.md) | Prioritized development plan based on the gaps |
| [Changelog](CHANGELOG.md) | Documentation baseline and observed repository history |

## Status labels

| Label | Meaning |
|---|---|
| **Implemented** | The code path is complete enough to trace from entry point through data access. Runtime behavior was not necessarily executed against a database. |
| **Partially implemented** | Code exists for part of the feature, but wiring, a required UI, protection, or a correct data path is missing. |
| **Not implemented** | No implementation was found in the source. |
| **Needs Investigation** | Static reading is not enough to decide; it requires a configured database, external service, or runtime check. |

Additional qualifiers used throughout the documentation:

- **Static** — established by reading source, migrations, or configuration.
- **Runtime unverified** — the code was not executed against a configured PostgreSQL database or Cloudinary account.
- **Broken at source level** — a static inconsistency (missing field, wrong model attribute, missing URL, or unwired UI) will prevent the flow from completing even though related files exist.

## Evidence baseline

- Original baseline commit inspected: `65a2af9`.
- Subsequent frontend rebuild and backend compatibility pass: 2026-12-16. Backend Python syntax checks pass; frontend `npm run lint` and `npm run build` pass.
- Backend runtime remains unverified because no PostgreSQL database or Cloudinary credentials were available, and the backend dependency manifest still needs cleanup.
- Backend findings not explicitly marked as resolved remain from static source inspection.

## Current frontend flow

The frontend now provides role-based flows from sign-up onward:

- Public landing, sign-up (with role selection), phone/password sign-in, and 404 page.
- Careseeker: dashboard, publish/edit/delete vacancies, review/accept/decline applicants.
- Caretaker: dashboard, search/filter/apply to jobs, application tracking and withdrawal, professional profile + location + document uploads.
- Admin: live overview, user search/list/detail, pending document approval/rejection with reason.
- Shared account/location settings page and consistent loading, empty, error, and modal states.

See the [changelog](CHANGELOG.md) for the implementation summary.

## Most important remaining findings

1. Reviews are still not exposed (root URL include commented out) and their eligibility services do not match the Agreement model.
2. Disputes still use session-authenticated Django views, incompatible with the JWT SPA.
3. Payments, notifications, messaging, availability management, and search remain incomplete; search still references missing model fields.
4. Two unrelated `Location` models remain, and the separate `search.services` app is still stale.
5. Backend `requirements.txt` remains malformed and duplicated; clean backend install/startup and migrations are unverified.
6. No automated tests, CI workflow, container configuration, or production deployment configuration exist.
7. Production settings remain development-oriented (`DEBUG=True`, permissive CORS, non-secure cookies).
