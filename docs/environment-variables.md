# Environment Variables

## Backend

`backend/djangoserver/djangoserver/settings.py` calls `load_dotenv(BASE_DIR / ".env")`, so a backend `.env` file is read from `backend/djangoserver/.env`.

**Security issue:** `backend/djangoserver/.env` exists and is tracked in Git even though `.gitignore` patterns list `.env`. Its values are not reproduced here. The file contains real-looking connection strings and keys, including names `SECRET_KEY`, `DATABASE_URL`, `CLOUDINARY_NAME`, `API_KEY`, `API_SECRET`, and `KEY_NAME`. Treat the committed credentials as exposed: rotate them, untrack the file, and provide an `.env.example` with placeholders only. No `.env.example` exists.

| Variable | Required | Read by | Behavior when missing | Notes |
|---|---|---|---|---|
| `SECRET_KEY` | Yes | `settings.py` | Raises `ValueError("SECRET_KEY not set in .env file!")` during settings import | Used by Django and SimpleJWT token signing. No default value. |
| `DATABASE_URL` | Yes | `settings.py` | Raises `ValueError("DATABASE_URL not set in .env file!")` during settings import | Parsed with `dj_database_url.parse(DATABASE_URL, conn_max_age=600, ssl_require=True)`. SSL is always required; connection reuse is 600 seconds. |
| Cloudinary credentials | Yes for document upload/delete | Not referenced in `settings.py` | Upload/delete calls rely on Cloudinary SDK configuration, but no explicit configuration code exists | **Needs Investigation.** `utils/cloudinaryService.py` calls `cloudinary.uploader` directly. Credential-like names (`CLOUDINARY_NAME`, `API_KEY`, `API_SECRET`, `KEY_NAME`) exist in the tracked `.env`, but no code calls `cloudinary.config(...)` and no `CLOUDINARY_URL` usage was found. Confirm in the deployment runtime which configuration the SDK picks up. |
| `DJANGO_SETTINGS_MODULE` | No for `manage.py`/WSGI/ASGI | `manage.py`, `wsgi.py`, `asgi.py` | Defaults to `djangoserver.settings` via `os.environ.setdefault` | Only needed if overriding the settings module. |

## Reverse-geocoding settings (optional)

| Variable | Default | Read by | Purpose |
|---|---|---|---|
| `GEOCODING_API_URL` | `https://nominatim.openstreetmap.org/reverse` | `location/geocoding.py` | Provider endpoint for reverse geocoding |
| `GEOCODING_USER_AGENT` | `AashryaCareMarketplace/1.0 (local development)` | `location/geocoding.py` | User-Agent sent to the provider; set a descriptive contact/app identifier in production |

The public Nominatim service has usage limits. For production traffic, configure a paid provider or self-hosted instance through `GEOCODING_API_URL`, or replace the provider function behind the backend proxy.

## Settings that are hard-coded rather than environment-driven

These values affect deployment and security but cannot currently be changed with environment variables:

| Setting | Current value | File |
|---|---|---|
| `DEBUG` | `True` | `djangoserver/settings.py` |
| `ALLOWED_HOSTS` | `['127.0.0.1', 'localhost']` | `djangoserver/settings.py` |
| `CORS_ALLOW_ALL_ORIGINS` | `True` | `djangoserver/settings.py` |
| `CORS_ALLOWED_ORIGINS` | `['http://localhost:5173']` | `djangoserver/settings.py` |
| `CORS_ALLOW_CREDENTIALS` | `True` | `djangoserver/settings.py` |
| JWT access lifetime | 1 day | `SIMPLE_JWT` |
| JWT refresh lifetime | 7 days | `SIMPLE_JWT` |
| `AUTH_COOKIE_SECURE` | `False` | `SIMPLE_JWT` |
| `AUTH_COOKIE_HTTP_ONLY` | `True` | `SIMPLE_JWT` |
| `AUTH_COOKIE_PATH` | `/` | `SIMPLE_JWT` |
| Cookie names | `access_token`, `refresh_token` | `SIMPLE_JWT` |
| `TIME_ZONE` | `UTC` | Django settings |

These values are now environment-driven: `DEBUG`, `ALLOWED_HOSTS`, `CORS_ALLOWED_ORIGINS`, `CORS_ALLOW_ALL_ORIGINS`, `CSRF_TRUSTED_ORIGINS`, cookie security flags, and `DATABASE_SSL_REQUIRE` are read from environment variables/defaults rather than hard-coded for production. Local defaults allow localhost; production must set explicit domains, HTTPS, and secure cookies.

## Frontend

| Variable | Required | Read by | Default / behavior |
|---|---|---|---|
| `VITE_API_BASE_URL` | No | `frontend/src/shared/services/apiEndpoints.ts` via `import.meta.env.VITE_API_BASE_URL` | Defaults to `http://localhost:8000/api/`; a trailing slash is appended automatically if missing. Include the `/api/` path. |

- Vite exposes only `VITE_`-prefixed variables to client code.
- No frontend `.env` file is committed. `frontend/.gitignore` includes `*.local`, so a local override such as `frontend/.env.local` is ignored.
- `frontend/src/shared/services/apiEndpoints.ts` centralizes all endpoint paths relative to the API base.

## Authentication cookies

The backend sets two HttpOnly cookies on registration and login:

| Cookie | Contents | Lifetime setting | Flags from source |
|---|---|---|---|
| `access_token` | JWT access token | `ACCESS_TOKEN_LIFETIME = 1 day` | `HttpOnly`, `SameSite=Lax`, `Secure=False`, `Path=/` |
| `refresh_token` | JWT refresh token | `REFRESH_TOKEN_LIFETIME = 7 days` | `HttpOnly`, `SameSite=Lax`, `Secure=False`, `Path=/` |

`ROTATE_REFRESH_TOKENS = True` and `BLACKLIST_AFTER_ROTATION = True` are configured in `SIMPLE_JWT`, but there is no refresh endpoint, no token blacklist app installed, and no code that reads the refresh cookie. Logout only deletes cookies.
