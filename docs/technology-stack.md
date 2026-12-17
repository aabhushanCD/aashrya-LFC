# Technology Stack

Versions below are those declared in the repository manifests. No lockfile exists for Python; `frontend/package-lock.json` exists for npm.

## Backend

| Technology | Declared version | Use in repository |
|---|---|---|
| Python | Not declared | Runtime for Django; no `pyproject.toml`, `Pipfile`, or runtime version file |
| Django | `6.0` | Web framework, ORM, admin, migrations |
| Django REST Framework | `3.16.1` | JSON APIs, serializers, authentication and permission classes |
| djangorestframework-simplejwt | `5.5.1` | JWT creation and validation; custom cookie authentication wrappers |
| PostgreSQL driver | `psycopg2-binary==2.9.11` | Database adapter |
| dj-database-url | `3.1.0` | Parses `DATABASE_URL` into Django database settings |
| python-dotenv | `1.2.1` | Loads `backend/djangoserver/.env` |
| django-cors-headers | `4.9.0` | CORS middleware and origin settings |
| Cloudinary | `1.44.1` | File upload/delete through `cloudinary.uploader` |
| django-cloudinary-storage | `0.3.0` | Listed in requirements and `INSTALLED_APPS` as `cloudinary_storage`; no storage configuration found in settings |
| requests, urllib3, certifi, charset-normalizer, idna | Pinned transitively | No direct application imports found; likely transitive HTTP dependencies |

`backend/djangoserver/requirements.txt` has important packaging defects:

- Line 11 is `tzdata==2025.3asgiref==3.11.0`, which concatenates two requirements.
- Several packages are listed twice (`dj-database-url`, Django, django-cors-headers, DRF, simplejwt, psycopg2-binary, PyJWT, python-dotenv, sqlparse).
- OpenCV is not listed even though two files import/use `cv2`-style validation logic; those files are currently unimported.

A clean `pip install -r requirements.txt` is therefore expected to fail at the malformed line. The file's exact contents are documented in [Setup and installation](setup-and-installation.md).

## Frontend

| Technology | Declared version | Use in repository |
|---|---|---|
| TypeScript | `^5.9.3` | Static typing across all frontend source, tests, and Vite config (`strict`, `noUncheckedIndexedAccess`, `verbatimModuleSyntax`) |
| React | `^19.2.0` | UI runtime and components |
| React DOM | `^19.2.0` | Browser rendering |
| Vite | `^7.2.4` | Dev server and production build |
| `@vitejs/plugin-react` | `^5.1.1` | React JSX transform / Fast Refresh |
| React Router (`react-router`, `react-router-dom`) | `^7.11.0`, `^7.12.0` | Client-side routing, links, navigation, route params |
| TanStack React Query | `^5.90.21` | Query provider and caretaker vacancy/application queries |
| Axios | `^1.13.2` | HTTP client with a shared credentialed instance and 401 event dispatch |
| Tailwind CSS | `^4.1.18` | Utility styling via `@tailwindcss/vite`, CSS import, and component classes in `index.css` |
| `tw-animate-css` | `^1.4.0` | Animation utilities imported from `index.css` |
| lucide-react | `^0.562.0` | Icons across the app |
| React Toastify | `^11.0.5` | Toast notifications |
| ESLint + plugins | `^9.39.1` etc. | Linting configured for JS/JSX via `eslint.config.js` |

Dependencies used only by the removed demo/shadcn code (`@radix-ui/*`, `@headlessui/react`, `class-variance-authority`, `clsx`, `tailwind-merge`, `framer-motion`, `react-icons`, `recharts`, the unrelated `tanstack` package, and direct `react-router`) were removed from `package.json` and the lockfile. `components.json` and `tw-animate-css` remain as leftover styling configuration.

Additional frontend observations:

- All active frontend source and tests are TypeScript (`.ts`/`.tsx`). `tsconfig.json` references `tsconfig.app.json` (browser source) and `tsconfig.node.json` (Vite config). Scripts include `typecheck` (`tsc -b`) and `build` (`tsc -b && vite build`). ESLint uses `typescript-eslint` alongside React Hooks and Refresh rules.
- `frontend/README.md` is still the unmodified Vite React template README and does not describe this project.
- No frontend test framework or test script is declared.
- `npm run lint` and `npm run build` pass in the current workspace.

## Platform and tooling

| Concern | Current state |
|---|---|
| Database | PostgreSQL via `DATABASE_URL`; SSL is forced by `ssl_require=True` |
| File storage | Cloudinary SDK over HTTPS; no explicit settings keys |
| Authentication | Phone + password; SimpleJWT HS256 default signing with `SECRET_KEY` |
| API style | REST/JSON, DRF generic and `APIView` classes, plus exception-style Django function views for disputes |
| API documentation tooling | None (no drf-spectacular, Swagger, or OpenAPI config) |
| Task queue / scheduler | None |
| Real-time transport | None |
| Containerization | None (no Dockerfile or Compose file) |
| CI/CD | None found; `.github/` contains tooling hooks, not workflows |
| Package managers | npm (lockfile present); pip requirements file (no lock/hash file) |
