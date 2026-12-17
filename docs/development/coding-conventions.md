# Coding Conventions

No formatter, linter configuration for Python, style guide, or contributor guide is committed. The conventions below are patterns observed in the existing source; they are descriptive, not enforced standards.

## Backend conventions

- **Project layout:** One Django app per domain under `backend/djangoserver/`. Each app uses conventional modules: `models.py`, `views.py`, `serializers.py`, `urls.py`, `permissions.py`, `tests.py`, and `migrations/`.
- **Views:**
  - Simple resource lists/details use DRF generic views (`ListCreateAPIView`, `RetrieveUpdateDestroyAPIView`, `ListAPIView`, `CreateAPIView`, `DestroyAPIView`).
  - Custom workflows use `APIView` with explicit `get`/`post`/`put`/`patch`/`delete` methods.
  - Disputes use plain Django function views with `JsonResponse` and `@csrf_exempt`.
- **Serialization:** DRF `ModelSerializer` subclasses. Several views bypass serializers and build response dictionaries manually (profiles, documents, disputes).
- **Authentication:** `authentication_classes` is usually omitted in favor of the global cookie JWT class. Some views explicitly import app-local or duplicate authenticator classes.
- **Permissions:** Each view declares `permission_classes`; some also scope querysets by request user/role. No global permission default is configured.
- **Naming:**
  - Models use singular PascalCase, fields use snake_case.
  - Related names are plural for collections (`vacancies`, `applications`, `availabilities`) and singular for one-to-one (`user_profile`).
  - URL names are kebab-case (`vacancy-list-create`, `review-create`).
  - Some conventions are inconsistent: `User_Profile` table name, `Proile.jsx` filename typo, `postVaccancy` and `handelVaccancyApply` frontend identifiers, `service` singular directory under reviews.
- **Comments and section markers:** Views and models use long `# ==================== SECTION ====================` banners and commented-out legacy model definitions. Some old code remains commented rather than removed.
- **Errors:** Manual checks usually return `Response({"error": "message"}, status=...)`. DRF serializer errors are returned directly in some manual views.
- **Imports:** Absolute imports from project apps (`from vacancy.models import Vacancy`) are used; relative imports appear in auth and document serializers. Model references sometimes import concrete classes instead of using string references or `settings.AUTH_USER_MODEL`.
- **Transactions:** Only review services use `@transaction.atomic`. Application acceptance and document metadata updates are not wrapped in explicit transactions.
- **Formatting:** No `black`, `ruff`, `flake8`, or `isort` configuration was found. Code generally uses 4-space indentation in Python.

## Frontend conventions

- **Language:** All frontend source and tests are TypeScript (`.tsx` for components/pages, `.ts` for services/utilities/types). Feature-owned domain/API types live in `src/features/<feature>/types/`; only generic API primitives live in `src/shared/types/api.ts`. `npm run typecheck` runs `tsc -b`; no `any` or `@ts-ignore` should be introduced without justification.
- **Components:** Function components with arrow functions or `function` declarations; default exports at file bottom. Hooks are called at component top level.
- **Styling:** Tailwind utility classes inline, with occasional template literals for conditional styles. Shared UI variants use `class-variance-authority`; conditional class merging uses `cn` from `@/lib/utils`.
- **Imports:** Mix of relative paths (`../../utils/...`) and the `@/` alias. Both `react-router` and `react-router-dom` are imported in different files.
- **State:** Local `useState` is the default. `useEffect` is used for data fetching in admin screens. React Query hooks live beside the caretaker feature.
- **API calls:** Shared Axios instance with `withCredentials`. Auth and caretaker features wrap calls in service modules; admin and careseeker creation call `axiosInstance` directly in components.
- **Naming:** PascalCase component files, lowercase dot-separated service/hook files (`caretaker.service.js`, `caretaker.hooks.js`). File names are mostly consistent except `Proile.jsx`.
- **Validation:** Manual validation functions in components and `frontend/src/shared/utils/validators.js`; inputs use HTML `required` on the vacancy form. No schema validation library.
- **Frontend structure:** Feature code lives in `src/features/<feature>/` (`pages/`, `components/`, `services/`, `context/`); cross-feature UI, layout, constants, API plumbing, and utilities live in `src/shared/`; routing/bootstrap live in `src/app/` and `src/main.jsx`. Page files use the `*Page.jsx` suffix.
- **Formatting:** 2-space indentation, double quotes in JSX/JS, semicolons mostly present. ESLint with recommended JS, React Hooks, and React Refresh rules is configured.
- **Comments:** Sparse; several JSX comments mark sections, and commented-out code (e.g., fallback route) remains.

## Cross-cutting observations

- **Brand naming is inconsistent:** "Aashrya" in the repository/task name, "Ashrya" in `index.html`, "Aashram" in landing/dashboard UI, "CareConnect" in caretaker dashboard, "CaringHands" in unused admin sidebar, and "Care Admin" in admin navbar.
- **Duplicate concepts:** Two `Location` models, `Caretaker` vs `UserProfile`, `CareRequest` vs `Vacancy`, and multiple auth/permission classes named the same.
- **Documentation in code:** Some docstrings describe intended behavior that no longer matches the fields (e.g., review eligibility and visibility services).
- **No enforced conventions:** The project has ESLint for JS/JSX only. There is no Python formatter/linter config, pre-commit hook, or CI check.

## Guidance for future contributions

Until conventions are formalized, match the nearest existing module structure and naming, but avoid propagating known mismatches. New work should prefer the actual model fields and the single chosen auth/location implementation. Any change to a documented implementation detail should update the corresponding file under `docs/`.
