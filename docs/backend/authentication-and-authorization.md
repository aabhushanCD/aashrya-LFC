# Authentication and Authorization

## User model and registration

The custom user model is `accounts.User` (`AUTH_USER_MODEL = 'accounts.User'`). It is phone-based:

- `USERNAME_FIELD = 'phone'`
- `REQUIRED_FIELDS = ['email', 'name']`
- Roles: `caretaker`, `careseeker`, `admin`
- Account status: `active`, `inactive`, `suspended`, `pending` (default `pending`)
- `is_verified` defaults to `False`
- Django flags: `is_active=True`, `is_staff=False`

Registration (`POST /api/auth/register/`) reads `phone`, `email`, `name`, `password`, and optional `role` (default `careseeker`). It checks that phone, email, name, and password are present, that the role is one of `ROLE_CHOICES`, and that phone and email are unused. It does not call Django's password validators even though `AUTH_PASSWORD_VALIDATORS` is configured. It creates the user with `UserManager.create_user` and immediately issues JWT cookies.

Registration now accepts only `caretaker` or `careseeker`; `role="admin"` is rejected with HTTP 400. Admin accounts must be provisioned by an administrator. When a caretaker registers, the view creates a `UserProfile` with `hourly_rate=0` so profile editing and applications work immediately.

## Login, logout, and session bootstrap

| Action | Endpoint | Behavior |
|---|---|---|
| Register | `POST /api/auth/register/` | Creates user, returns `201`, sets cookies |
| Login | `POST /api/auth/login/` | `authenticate(phone=phone, password=password)`; returns user summary and sets cookies |
| Current user | `GET /api/auth/authme/` | Requires authentication; returns `id`, `role`, `phone`, `email`, `name` |
| Logout | `POST /api/auth/logout/` | No authentication required; returns success and deletes both cookies |

Login uses Django's default authentication backend, which checks `is_active`. It does not check `User.status` or `is_verified`; a `pending`, `suspended`, or unverified user with a valid password can log in.

`UserManager.create_superuser` now sets `role="admin"` by default in addition to `is_staff`, `is_superuser`, and `is_verified`, so CLI-created superusers satisfy custom admin role checks.

Logout does not validate a token, does not blacklist the refresh token, and would succeed for an unauthenticated caller. Because JWTs are stateless and the refresh token is not used, a copied access token would remain valid until its 1-day expiry after logout.

## JWT and cookie mechanism

`SIMPLE_JWT` configuration:

| Setting | Value |
|---|---|
| Access token lifetime | 1 day |
| Refresh token lifetime | 7 days |
| Rotate refresh tokens | `True` |
| Blacklist after rotation | `True` |
| Access cookie | `access_token` |
| Refresh cookie | `refresh_token` |
| Cookie `HttpOnly` | `True` |
| Cookie `Secure` | `False` |
| Cookie `SameSite` | `Lax` |
| Cookie path | `/` |

Tokens are created with `RefreshToken.for_user(user)` in `set_jwt_cookies`. The access cookie holds `refresh.access_token`, the refresh cookie holds the refresh token. No custom JWT claims are added; role and user ID come from the user lookup during authentication.

There is **no refresh endpoint** and no frontend code that calls one. `rest_framework_simplejwt.token_blacklist` is not in `INSTALLED_APPS`, so the blacklist settings have no effect.

### Cookie authentication implementations

| Location | Class | Behavior | Used by |
|---|---|---|---|
| `accounts/authentication.py` | `CookieJWTAuthentication(JWTAuthentication)` | Reads `access_token` cookie; if present, writes it into `request.META['HTTP_AUTHORIZATION']` and delegates to `JWTAuthentication.authenticate` | Global `DEFAULT_AUTHENTICATION_CLASSES`; `AuthMeView` |
| `caretakers/authentication.py` | `CookieJWTAuthentication(BaseAuthentication)` | Reads configured cookie name, validates token via `JWTAuthentication`, raises `AuthenticationFailed` on invalid/expired token | All caretaker profile views |
| `documents/authentication.py` | `CookieJWTAuthentication(JWTAuthentication)` | Prefers an `Authorization` header, falls back to `access_token` cookie, validates token | Admin document views |

Differences between these implementations can produce inconsistent behavior for malformed headers, expired tokens, and tests. There is no logging or token revocation layer.

### Frontend handling

- `axiosInstance` sets `withCredentials: true`; `AuthContext` calls `/authme/` on mount and stores the returned user object.
- There is no CSRF token header configuration in Axios. DRF's JWT authentication is not session-based, so Django's CSRF middleware does not enforce a CSRF token for these views. Cookies with `SameSite=Lax` are not sent on most cross-site POST requests, but this is a browser-level mitigation, not an application-level CSRF defense.
- `AUTH_COOKIE_SECURE` is `False`. Cookies will be sent over plain HTTP if the backend is served without TLS.
- On login and registration, the SPA redirects by role to `/admin`, `/caretaker`, or `/careseeker` via `roleHome()`. Wrong-role access to a protected area redirects to the user's own role home.
- Logout clears cookies and local user state, then returns to `/`. If Axios receives a 401, it emits `auth:expired`; `AuthContext` clears the user and `ProtectedRoute` redirects to `/sign-in`.
- Legacy paths `/login`, `/careseeker-dashboard`, and `/find-careseekers` redirect to their canonical routes.

## Permission model

### Custom permission classes

| Permission | File | Rules |
|---|---|---|
| `IsAdminUserOnly` (caretakers) | `caretakers/permissions.py` | Requires authenticated user with `role == "admin"` |
| `IsAdminUserOnly` (documents) | `documents/permissions.py` | Requires an authenticated user with `role == "admin"` for every request method and object operation. |
| `VacancyGroupPermission` | `vacancy/permissions.py` | Safe methods allowed anonymously. Unsafe methods require authentication. `POST` allowed for `careseeker` or `admin`. Object-level: admin can modify anything; careseeker can modify only own vacancy; caretaker denied. |
| `IsReviewerPermission` | `reviews/permission.py` | Objects may be updated/deleted by admins or the reviewer. Used only by unmounted review views. |

### Endpoint authorization summary

Access notation: **Public** = no DRF permission requirement; **Auth** = `IsAuthenticated` with cookie JWT; **Admin** = authenticated and role `admin`; **Django session** = `@login_required` (session cookie, not JWT).

| Endpoint group | Required access | Additional scoping / notes |
|---|---|---|
| `POST /api/auth/register/`, `/login/`, `/logout/` | Public | Registration accepts only `caretaker` or `careseeker` |
| `GET /api/auth/authme/` | Auth | Returns current user |
| `GET /api/vacancy/vacancies/`, `GET /api/vacancy/vacancies/<pk>/` | Public | Careseekers see only own vacancies when authenticated |
| `POST /api/vacancy/vacancies/` | Auth + role `careseeker` or `admin` | `posted_by` forced to request user |
| `PUT/PATCH/DELETE /api/vacancy/vacancies/<pk>/` | Auth + object permission | Only admin or owning careseeker |
| `POST /api/application/apply/`, `GET my-applications/`, `DELETE /<pk>/delete/` | Auth | Applying requires role `caretaker`; own applications only for list/delete |
| `GET /api/application/vacancy-applications/` | Auth | Intended careseeker view; broken query |
| `POST /api/application/<pk>/accept/`, `/reject/` | Auth | Intended vacancy owner check; broken field reference |
| `POST /api/agreement/generate/` | Auth | No role or ownership check; any authenticated user can attempt |
| `POST /api/agreement/accept/<uuid>/` | Auth | Must be the agreement's caretaker user |
| `POST/PUT/DELETE /api/document/...` | Auth | Upload/reupload/delete scoped to own documents |
| `GET /api/document/admin/documents/pending/` | Admin | `IsAuthenticated` + admin-only `IsAdminUserOnly` |
| `PATCH /api/document/admin/documents/<id>/verify/` | Admin | `IsAuthenticated` + admin-only `IsAdminUserOnly` |
| `GET /api/document/my/`, `POST/PUT/DELETE` document routes | Auth | Own documents only |
| `POST /api/location/set/` | Auth | Own location only |
| `GET /api/search/caretakers/` | Auth | Searches all `UserProfile` rows, no role filter on profiles |
| `PUT /api/profile/update/`, `GET /api/profile/me/`, `GET /api/profile/<id>/` | Auth | Own profile for update/me; any authenticated user can view another user's limited profile |
| `GET /api/admin/users/profiles/`, `/api/admin/users/profile/<id>/` | Admin | Role-based check |
| `/api/disputes/*` | Auth + participant/admin | Participants limited to their agreements; reporter-only edit/withdraw; admin-only status transitions |
| `GET /api/agreement/` | Auth | Participants see own agreements; admins see all |
| Reviews | Not mounted | Code uses `IsAuthenticated`/`IsReviewerPermission`/`IsAdminUser` |

## Authorization gaps and risks

Resolved in the latest backend/frontend pass: admin self-registration is rejected; caretaker registration creates a profile; applications require the caretaker role; pending documents and verification are admin-only; superusers receive `role="admin"`; all role workspaces are guarded.

Remaining risks:

Disputes now use DRF cookie JWT authentication with participant/admin permission checks, resolving the previous session-auth mismatch.
2. **Agreement generation lacks ownership checks:** Any authenticated user can attempt to generate an agreement for any vacancy/template/caretaker if they can supply valid IDs. It sets `careseeker=request.user` without confirming ownership of the vacancy.
3. **Profile visibility:** Any authenticated user can fetch any user's profile summary; email is hidden only when not the owner. Admin endpoints return full contact details.
4. **Search scope:** Search does not restrict candidates to users with role `caretaker`; any `UserProfile` with a location can appear, and the search code still has field-name mismatches.
5. **Frontend guards are not the only security boundary:** `ProtectedRoute` is a UX guard; backend permissions must continue to enforce every rule.
6. **Deployment configuration:** settings are environment-driven with secure defaults (`DEBUG=False`, secure cookies, restricted CORS), but each production environment must set `ALLOWED_HOSTS`, `CORS_ALLOWED_ORIGINS`, `CSRF_TRUSTED_ORIGINS`, HTTPS, and secret values correctly. Local `.env.example` intentionally documents insecure local overrides.
7. **No throttling, lockout, email verification, password reset, or token refresh:** None are configured for authentication endpoints.

## Email verification, password reset/change, and rate limiting

- New self-registered users are created with `email_verified=False` and must verify their email before signing in.
- Verification and password-reset emails are delivered through Resend (`RESEND_API_KEY`, `EMAIL_FROM`, `RESEND_API_URL`); in DEBUG without an API key, email contents are logged to the backend console.
- Endpoints:
  - `POST /api/auth/verify-email/` (`token`)
  - `POST /api/auth/resend-verification/` (`email`)
  - `POST /api/auth/password-reset/` (`email`)
  - `POST /api/auth/password-reset/confirm/` (`uid`, `token`, `new_password`)
  - `POST /api/auth/change-password/` (authenticated; `current_password`, `new_password`)
- Password reset/change increments `User.password_version`; existing access/refresh tokens are invalidated (blacklist + `pwd_ver` token claim check).
- DRF throttling scopes protect login, registration, password reset, resend verification, and email verification. Failed logins are locked out per phone using Django cache after `LOGIN_MAX_FAILED_ATTEMPTS` failures for `LOGIN_LOCKOUT_SECONDS`.
- Cache configuration: LocMemCache by default; set `REDIS_URL` for a shared Redis cache in multi-worker production.

### Resend sender setup

- Production requires a verified sending domain in Resend and `EMAIL_FROM` on that domain.
- Before verifying a domain, Resend's `onboarding@resend.dev` sender can only deliver to the email address on the Resend account.
- When `DEBUG=True`, email delivery failures (missing key, network error, or provider rejection) are logged to the backend console including the email body/link so local verification and reset flows still work.
