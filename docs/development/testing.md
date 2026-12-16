# Testing

> **Update:** CI now runs backend tests against PostgreSQL 16, frontend Vitest tests, lint, build, and dependency audits. Baseline tests live in `backend/djangoserver/accounts/tests.py` and `frontend/src/**/*.test.*` (error helpers, validators, status badge). Run backend tests locally with SQLite/CI env or PostgreSQL: `python manage.py test`. Frontend: `npm test`.

## Original baseline backend testing state

Django test modules exist for every app but contain only generated placeholders:

```python
from django.test import TestCase

# Create your tests here.
```

Files found:

- `backend/djangoserver/accounts/tests.py`
- `agreement/tests.py`, `applications/tests.py`, `caretakers/tests.py`, `disputes/tests.py`, `documents/tests.py`, `location/tests.py`, `notifications/tests.py`, `payments/tests.py`, `reviews/tests.py`, `vacancy/tests.py`
- `search/tests.py` and nested `search/services/tests.py`

No test classes, test methods, factories, fixtures, API client usage, or test data exist. No `pytest.ini`, `pyproject.toml`, `conftest.py`, coverage config, or custom test settings file was found.

The standard Django command, implied by `manage.py`, would be:

```powershell
python manage.py test
```

It was not executed. Because the test modules are empty, it would discover zero meaningful tests. Whether Django's test runner can even initialize the project depends on the unresolved `"services"` app entry and the test database URL/SSL configuration; this is **Needs Investigation**.

## Current frontend testing state

- No test script in `frontend/package.json`.
- No Vitest, Jest, React Testing Library, Playwright, Cypress, or other test dependencies.
- No `*.test.*` or `*.spec.*` files under `frontend/src`.
- Only quality command available is `npm run lint` (`eslint .`), which checks JS/JSX style and React Hooks rules, not behavior. It was not run because dependencies were not installed.

## Untested and unverified behavior

Because there are no tests and no configured runtime was available, none of the following is verified by execution:

- Installation from `requirements.txt` (expected to fail at the malformed line).
- Django project startup with the `"services"` app entry.
- Migration application to a fresh PostgreSQL database.
- Every API endpoint’s runtime response, including paths marked Static in the API reference.
- Cloudinary upload, delete, and public-ID extraction.
- React build, lint, runtime rendering, and browser interactions.
- Role-based navigation and guards.

## Highest-priority tests to add

1. **Authentication and authorization**
   - Registration rejects missing fields, duplicates, and (after fix) admin self-registration.
   - Login sets HttpOnly cookies; `/authme/` requires a valid token.
   - Pending document list requires admin role.
   - Caretaker/owner scoping on vacancies, applications, and profiles.
2. **Vacancy and application rules**
   - Careseeker sees only own vacancies; caretaker sees all; anonymous sees all.
   - Only careseeker/admin can create; only owner/admin can update or delete.
   - Duplicate application is rejected; own-applications list is scoped; delete is owner-only.
   - Applicant list, accept, and reject after model mismatches are fixed.
3. **Agreement lifecycle**
   - Generation validation, template rendering, ownership checks, accept authorization, state transitions.
4. **Documents**
   - Type/file validation, duplicate-type handling, ownership on delete, admin-only pending list, verify status validation and metadata updates. Cloudinary calls should be mocked.
5. **Location, profile, and search**
   - Location upsert validation; profile serialization with and without location; all search filters and distance sorting using a single Location model.
6. **Reviews**
   - Role and self-review checks, eligibility against completed work, visibility rules, edit window, rating aggregation, and admin-only visibility update. These require fixing the eligibility code first.
7. **Disputes**
   - Once moved to DRF/JWT: participant access, caretaker ownership, admin status updates, validation.
8. **Frontend**
   - Route guard redirects and role landing paths.
   - Sign-in/sign-up validation and error rendering.
   - Vacancy creation payload and success/failure UI.
   - Application submit success handling and query invalidation.
   - Admin document verification state updates.
   - Navigation link targets and not-found handling.

## Testing constraints to plan for

- `DATABASE_URL` is mandatory with `ssl_require=True`; test settings or CI must provide a PostgreSQL test database that supports SSL, or settings must be refactored to allow an override.
- Cloudinary must be mocked or given test credentials; unit tests should not call real upload APIs.
- The duplicate authentication classes should be consolidated or covered separately so token behavior is consistent.
- No test coverage target or reporting tool is configured.
