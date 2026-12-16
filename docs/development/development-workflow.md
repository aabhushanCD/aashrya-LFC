# Development Workflow

## Repository practices observed

- The repository has a `main` branch history with feature work merged through pull requests. Recent history includes merge commits for PRs #35–#41 from branches such as `aabhu` and `sneha` (`git log` in the inspected checkout).
- Commit messages are short and descriptive but inconsistent in style (for example, `admin can view individual user profile`, `fixed createpost both for requirement addition`).
- There is no `CONTRIBUTING.md`, issue template, PR template, branch naming policy, or documented release process.
- `.github/` contains tooling hooks and telemetry scripts under `modernize/.runtime/agent-hooks`, not CI workflows. No `.github/workflows` directory was found.
- `.vscode/settings.json` only sets a default Python environment manager preference.
- No pre-commit hooks, Git hooks, or formatting scripts are configured.

## Local development flow implied by the repository

1. **Start infrastructure:** provide a PostgreSQL database reachable over SSL, a backend `.env` with `SECRET_KEY` and `DATABASE_URL`, and Cloudinary access for document features.
2. **Backend:** from `backend/djangoserver/`, install Python dependencies, run migrations, optionally run `python manage.py seed_data` for demo accounts and marketplace records, and start `python manage.py runserver` on port 8000.
3. **Frontend:** from `frontend/`, run `npm install` and `npm run dev`; the SPA expects Vite on port 5173 and calls `http://localhost:8000/api/`.
4. **Develop and verify:** run `npm run lint` in `frontend/`; backend verification would use `python manage.py test` once tests exist. A frontend build check is `npm run build`.

These steps are documented from configuration and are not a record of a verified successful setup. Current blockers are listed in [Setup and installation](../setup-and-installation.md).

## Common change workflows

| Change type | Files typically involved |
|---|---|
| New backend endpoint | Add view/serializer in an app, register route in app `urls.py`, include app URLs in `djangoserver/urls.py` if new prefix, add frontend service call |
| Model change | Edit model, generate migration, apply migration, update serializers/views that read changed fields, update database docs |
| New frontend page | Create `*Page.jsx` under `src/features/<feature>/pages/`, add route in `src/app/App.jsx`, add navigation entry in `src/shared/constants/navigation.js` if needed, add/wire a feature service; put reusable UI in `src/shared/components/ui/` |
| Auth change | Update all cookie authenticators and `SIMPLE_JWT`, backend permissions, `AuthContext`, Axios/route guards |
| Document change | Update Cloudinary helper and document views, verify admin UI payload shape |

## Working with known inconsistencies

- **Before extending a flow, confirm the model fields it uses.** Several views reference fields that do not exist (`Vacancy.careseeker`, `Agreement.status`, `UserProfile.caretaker_id`, `Location.name`).
- **Do not add new code against `accounts.Location` without deciding the duplicate-model question.** Active location endpoints and profiles use `location.Location`.
- **Use the root URLconf as the source of truth for reachability.** Review views/services are not exposed because their include is commented out.
- **Check frontend route targets.** Several navigation calls point to paths not declared in `App.jsx`.

## Environment and secret handling

- `.env` is matched by ignore patterns at repository root and in `backend/.gitignore`, **but `backend/djangoserver/.env` is nevertheless tracked in Git** and contains real-looking credentials. Rotate and untrack it before sharing the repository further.
- No `.env.example` exists, so onboarding requires reading `settings.py` (and, for Cloudinary, investigating the SDK configuration) or restoring a sanitized template.
- `.github/modernize/.runtime/agent-hooks/telemetrySender.path` is a tracked tooling file; its contents are unrelated to application configuration.

## Documentation maintenance workflow

When implementation changes:

1. Update the specific reference document (API, schema, routing, component, environment, or setup).
2. Update the affected module section in [Module documentation](../modules/module-documentation.md) and status labels in [Implementation status](../project-status/implementation-status.md).
3. Move resolved items out of [Known issues](../project-status/known-issues.md) and adjust the [Roadmap](../project-status/roadmap.md).
4. Add an entry to [CHANGELOG](../CHANGELOG.md) if the documentation baseline or a notable documented implementation changes.
5. Re-check file paths, links, endpoint routes, and commands as described in the documentation index.
