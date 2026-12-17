# API Reference

Base URL used by the frontend: `http://localhost:8000/api/`. The root path `/` and Django admin `/admin/` are not part of the API prefix. Paths below are absolute from the server root.

## Conventions and verification status

- **Content type:** JSON unless marked multipart.
- **Pagination:** No DRF pagination is configured. List endpoints return plain arrays except the custom admin document and admin profile endpoints, which return wrapper objects.
- **Authentication:** Most protected endpoints use the global cookie JWT authenticator (`access_token` cookie). Caretaker views use a local duplicate authenticator; document admin views use another duplicate; disputes use Django session auth.
- **Access notation:** `Public` = no permission requirement; `Auth` = authenticated user; `Admin` = authenticated user with role `admin`; `Session` = Django session login required.
- **Verification:** No endpoint was executed against a live database. “Static” means the request/response path is coherent in source; “Broken” means reading the code reveals missing model fields, missing routes, or impossible serializer configuration.

Common DRF error responses:

| Condition | Typical response |
|---|---|
| Missing/invalid credentials for a DRF `IsAuthenticated` view | `401` or `403` depending on authenticator; cookie JWT classes generally raise `401` for invalid tokens |
| Permission denied by DRF permission class | `403` with DRF `detail` |
| Serializer validation failure | `400` with field-keyed error object |
| Object not found in filtered queryset / `get_object_or_404` | `404` |
| Uncaught Python exception in a view | `500` HTML/JSON depending on Django debug handling; not consistently JSON |

## Endpoint summary

| Module | Method and path | Access | Status |
|---|---|---|---|
| Root | `GET /` | Public | Static |
| Auth | `POST /api/auth/register/` | Public | Static; only caretaker/careseeker roles accepted |
| Auth | `POST /api/auth/login/` | Public | Static |
| Auth | `POST /api/auth/logout/` | Public | Static; does not blacklist tokens |
| Auth | `GET /api/auth/authme/` | Auth | Static |
| Vacancy | `GET /api/vacancy/vacancies/` | Public | Static |
| Vacancy | `POST /api/vacancy/vacancies/` | Careseeker/Admin | Static |
| Vacancy | `GET /api/vacancy/vacancies/<int:pk>/` | Public, scoped | Static |
| Vacancy | `PUT/PATCH/DELETE /api/vacancy/vacancies/<int:pk>/` | Admin or owning careseeker | Static |
| Applications | `POST /api/application/apply/` | Auth | Static |
| Applications | `GET /api/application/my-applications/` | Auth | Static |
| Applications | `GET /api/application/vacancy-applications/` | Auth (vacancy owner) | Static |
| Applications | `POST /api/application/<int:pk>/accept/` | Auth (vacancy owner) | Static |
| Applications | `POST /api/application/<int:pk>/reject/` | Auth (vacancy owner) | Static |
| Applications | `DELETE /api/application/<int:pk>/delete/` | Auth | Static |
| Agreements | `GET /api/agreement/` | Auth | Static |
| Agreements | `POST /api/agreement/generate/` | Auth | **Broken** |
| Agreements | `POST /api/agreement/accept/<uuid:agreement_id>/` | Auth (caretaker owner) | Static |
| Documents | `GET /api/document/my/` | Auth | Static |
| Documents | `POST /api/document/upload/` | Auth | Static (Cloudinary dependency) |
| Documents | `PUT /api/document/reupload/` | Auth | Static (Cloudinary dependency) |
| Documents | `DELETE /api/document/delete/<uuid:document_id>/` | Auth | Static (Cloudinary dependency) |
| Documents | `GET /api/document/admin/documents/pending/` | Admin | Static |
| Documents | `PATCH /api/document/admin/documents/<str:document_id>/verify/` | Admin | Static |
| Profiles | `PUT /api/profile/update/` | Auth | Static |
| Profiles | `GET /api/profile/me/` | Auth | Static |
| Profiles | `GET /api/profile/<int:user_id>/` | Auth | Static |
| Profiles | `GET /api/admin/users/profiles/` | Admin | Static |
| Profiles | `GET /api/admin/users/profile/<int:user_id>/` | Admin | Static |
| Location | `GET /api/location/resolve/` | Auth | Static; calls OpenStreetMap Nominatim |
| Location | `POST /api/location/set/` | Auth | Static |
| Search | `GET /api/search/caretakers/` | Auth | **Broken** |
| Disputes | `GET /api/disputes/disputes/` | Session | Broken for non-staff |
| Disputes | `POST /api/disputes/disputes/create/` | Session | Broken for caretakers |
| Disputes | `GET /api/disputes/disputes/<str:dispute_id>/` | Session | Static |
| Disputes | `PUT /api/disputes/disputes/<str:dispute_id>/update/` | Session (owner) | Broken for caretakers |
| Disputes | `DELETE /api/disputes/disputes/<str:dispute_id>/delete/` | Session (owner) | Broken for caretakers |
| Disputes | `PATCH /api/disputes/disputes/<str:dispute_id>/admin/` | Session + `is_staff` | Broken for caretakers |
| Reviews | See [Unmounted review endpoints](#unmounted-review-endpoints) | — | Not routed |

## Root and admin

### `GET /`

- **Purpose:** Health-style plain-text response.
- **Auth:** Public.
- **Response:** `200`, `text/html` content `Welcome to the Caretaking API!`.
- **Source:** `djangoserver/views.py`, `djangoserver/urls.py`.

### `/admin/`

Django admin site. No app models or custom `User` are registered; built-in group administration is the only domain-relevant registered default. Uses Django session login and `is_staff`/`is_superuser` flags.

## Authentication — `/api/auth/`

Source: `accounts/views.py`, `accounts/urls.py`.

### `POST /api/auth/register/`

- **Purpose:** Create a user and issue JWT cookies.
- **Auth:** Public.
- **Request body (JSON):**

| Field | Type | Required | Rules |
|---|---|---|---|
| `phone` | string | Yes | Non-empty; unique in `users` |
| `email` | string | Yes | Non-empty; unique; normalized via Django email normalizer; format not validated by the view |
| `name` | string | Yes | Non-empty |
| `password` | string | Yes | Passed to `set_password`; no strength validation in view |
| `role` | string | No | Default `careseeker`; must be `caretaker` or `careseeker` |

- **Success response:** `201 {"message": "User created successfully"}` with `Set-Cookie` for `access_token` and `refresh_token`.
- **Error responses:** `400 {"error": "All fields are required"}`, `400 {"error": "Invalid role"}`, `400 {"error": "Phone already exists"}`, `400 {"error": "Email already exists"}`.
- **Notes:** Public registration rejects `role="admin"`. When `role="caretaker"`, a `UserProfile` is created with `hourly_rate=0` so the caretaker can edit it immediately. Admin accounts must be provisioned outside public registration.

### `POST /api/auth/login/`

- **Purpose:** Authenticate by phone and password and issue JWT cookies.
- **Auth:** Public.
- **Request body:** `{"phone": "...", "password": "..."}`. Both absent values fail authentication.
- **Success response:** `200`

```json
{
  "message": "Login successful",
  "user": {
    "id": 1,
    "name": "Example User",
    "phone": "9800000000",
    "email": "user@example.com",
    "role": "careseeker"
  }
}
```

`Set-Cookie` headers set the access and refresh cookies.

- **Errors:** `401 {"error": "Invalid credentials"}` for bad credentials or inactive user.

### `POST /api/auth/logout/`

- **Purpose:** Clear authentication cookies.
- **Auth:** Public (no permission class).
- **Request body:** None required.
- **Success response:** `200 {"message": "Logged out successfully"}` and deletion of both cookies.

### `GET /api/auth/authme/`

- **Purpose:** Return the currently authenticated user.
- **Auth:** Auth.
- **Success response:** `200 {"id", "role", "phone", "email", "name"}`.
- **Errors:** Unauthenticated request is rejected by `IsAuthenticated`.

## Vacancy — `/api/vacancy/`

Source: `vacancy/views.py`, `vacancy/serializers.py`, `vacancy/urls.py`.

### `GET /api/vacancy/vacancies/`

- **Purpose:** List vacancies visible to the caller.
- **Auth:** Public.
- **Query parameters:** None.
- **Visibility:** Anonymous, `caretaker`, and `admin` receive all vacancies; `careseeker` receives only `posted_by=request.user`; any other role receives all because the code falls through to `Vacancy.objects.all()`.
- **Success response:** `200` array of vacancy objects with fields `id`, `title`, `description`, `requirements`, `location`, `salary`, `posted_by`, `posted_by_name`, `created_at`, `status`, `work_type`.
- **Errors:** Standard authentication/permission errors only.

### `POST /api/vacancy/vacancies/`

- **Purpose:** Create a vacancy.
- **Auth:** Auth; `VacancyGroupPermission` requires role `careseeker` or `admin`.
- **Request body:**

| Field | Type | Required | Notes |
|---|---|---|---|
| `title` | string (max 200) | Yes | |
| `description` | string | Yes | |
| `requirements` | array of strings | No | Defaults to `[]`; empty list allowed |
| `location` | string (max 100) | Yes | Plain text |
| `salary` | integer | Yes | No minimum or currency validation |
| `status` | string (max 50) | No | Default `open`; any string accepted |
| `work_type` | string (max 50) | No | Default `full-time`; any string accepted |

`posted_by` and `created_at` are read-only; `posted_by` is set to the requester.

- **Success response:** `201` created vacancy object.
- **Errors:** `400` field validation errors; `403` for authenticated users with role `caretaker`; unauthenticated requests fail permission.

### `GET /api/vacancy/vacancies/<int:pk>/`

- **Purpose:** Retrieve one vacancy.
- **Auth:** Public, with queryset scoping identical to the list endpoint. A careseeker requesting another user's vacancy receives `404`.
- **Success response:** `200` vacancy object.
- **Errors:** `404` if not in the caller's queryset.

### `PUT`, `PATCH`, `DELETE /api/vacancy/vacancies/<int:pk>/`

- **Purpose:** Update or delete a vacancy.
- **Auth:** Auth. Object permission allows `admin`, or a `careseeker` who owns the vacancy. Caretakers always fail object permission.
- **Request body:** Same writable fields as create. `PUT` requires all required fields; `PATCH` allows partial updates via DRF generics.
- **Success responses:** `200` updated vacancy for PUT/PATCH; `204` no content for DELETE.
- **Errors:** `403`/`404` depending on whether the object is visible and permitted; `400` validation errors.

## Applications — `/api/application/`

Source: `applications/views.py`, `applications/serializers.py`, `applications/urls.py`.

Serialized fields: `id`, `vacancy`, `vacancy_title`, `caretaker`, `caretaker_name`, `caretaker_email`, `caretaker_phone`, `caretaker_details`, `message`, `status`, `applied_at`.
`caretaker_details` is `null` or an object with `experience_years`, `certifications`, `bio`, `hourly_rate`, `avg_rating`, `rating_count`, `verification_status`, and `location` (address string).

### `POST /api/application/apply/`

- **Purpose:** Apply to a vacancy.
- **Auth:** Auth; requires role `caretaker`.
- **Request body:** `vacancy` (integer ID, required), `message` (string, optional/blank). `caretaker`, `status`, `applied_at` are read-only.
- **Behavior:** Looks up the vacancy; rejects non-open vacancies; rejects duplicates for the same user/vacancy with HTTP 400; ensures a `UserProfile` exists; saves with `caretaker=request.user`.
- **Success response:** `201` application object with status `pending`.
- **Errors:** `403` for non-caretaker; `404` for unknown vacancy; `400` for closed vacancy or duplicate application; serializer field errors `400`.
- **Frontend note:** The caretaker UI treats any 2xx response as success and refreshes the `my-applications` query.

### `GET /api/application/my-applications/`

- **Purpose:** List the caller's applications.
- **Auth:** Auth.
- **Query parameters:** None.
- **Response:** `200` array ordered by `-applied_at`, including caretaker profile details.

### `GET /api/application/vacancy-applications/`

- **Purpose:** List applications for vacancies posted by the requesting careseeker.
- **Auth:** Auth.
- **Query parameters:** Optional `vacancy` (vacancy ID) to filter to one vacancy.
- **Behaviour:** Filters `vacancy__posted_by=request.user`, so only applications to the caller's own vacancies are returned, newest first.
- **Response:** `200` array of application objects.

### `POST /api/application/<int:pk>/accept/`

- **Purpose:** Accept a pending application and create an agreement.
- **Auth:** Auth; requires `application.vacancy.posted_by == request.user`.
- **Request body (optional):** `agreed_price` (number; defaults to the vacancy salary).
- **Behaviour:** Validates ownership and pending status; gets or creates the applicant's `UserProfile`; in a transaction sets status to `accepted` and creates an `Agreement` with `vacancy`, `caretaker=profile`, `careseeker=request.user`, `template=null`, generated `final_text`, `agreed_price`, status `pending`.
- **Responses:** `200 {"message": "Application accepted & agreement created."}`; `400 {"error": "Application already processed."}` or invalid price; `403 {"error": "Not authorized."}`; `404`.

### `POST /api/application/<int:pk>/reject/`

- **Purpose:** Reject a pending application.
- **Auth:** Auth; requires `application.vacancy.posted_by == request.user`.
- **Request body:** None.
- **Responses:** `200 {"message": "Application rejected."}`; `400 {"error": "Application already processed."}`; `403 {"error": "Not authorized."}`; `404`.

### `DELETE /api/application/<int:pk>/delete/`

- **Purpose:** Delete one of the caller's own applications.
- **Auth:** Auth.
- **Queryset:** Applications with `caretaker=request.user`.
- **Success response:** `204` no content.
- **Errors:** `404` if the application does not exist or belongs to someone else.

## Agreements — `/api/agreement/`

Source: `agreement/models.py`, `agreement/serializers.py`, `agreement/views.py`, `agreement/urls.py`, `agreement/services.py`.

Agreement statuses: `pending`, `active`, `completion_requested`, `completed`, `terminated`. Agreement detail includes terms, generated document text (`final_text`), lifecycle timestamps, related disputes, and vacancy/party summary. List/detail are visible to participants; admins can view all. Admin cannot change agreement state.

### `GET /api/agreement/`

- **Auth:** Auth. Careseekers see agreements they created; caretakers see agreements linked to their profile; admins see all.
- **Response:** `200` array with agreement/vacancy IDs and titles, parties, agreed price, start/end dates, schedule, status label, open dispute count, timestamps.

### `GET /api/agreement/<uuid:agreement_id>/`

- **Auth:** Participant or admin.
- **Response:** `200` full agreement: list fields plus `final_text`, `tasks`, `special_terms`, `accepted_at`, `completion_requested_at`, `completed_at`, `terminated_at`, `termination_reason`, and `disputes` array. `403` for non-participants.

### `POST /api/agreement/<uuid:agreement_id>/accept/`

- **Auth:** Caretaker participant only; status must be `pending`.
- **Behaviour:** Sets `caretaker_accepted=True`, status `active`, and `accepted_at`. Work can begin.
- **Responses:** `200 {"message", "agreement"}`; `400` wrong status; `403` wrong user.

### `POST /api/agreement/<uuid:agreement_id>/request-completion/`

- **Auth:** Caretaker participant only; status must be `active`.
- **Behaviour:** Status → `completion_requested`, records `completion_requested_at`.

### `POST /api/agreement/<uuid:agreement_id>/confirm-completion/`

- **Auth:** Careseeker participant only; status must be `completion_requested`.
- **Behaviour:** Status → `completed`, records `completed_at`.

### `POST /api/agreement/<uuid:agreement_id>/terminate/`

- **Auth:** Either participant; status must be `pending`, `active`, or `completion_requested`.
- **Body:** `reason` (minimum 5 characters).
- **Behaviour:** Status → `terminated`, records `terminated_at` and `termination_reason`.

### Legacy endpoints

- `POST /api/agreement/accept/<uuid:agreement_id>/` aliases caretaker acceptance.
- `POST /api/agreement/generate/` returns `410 Gone`; agreements are now generated when a careseeker accepts an application.

### Agreement generation on application acceptance

`POST /api/application/<id>/accept/` now requires: `agreed_price`, `start_date`, `end_date` (YYYY-MM-DD), `work_schedule`, and `tasks`; `special_terms` is optional. It creates the accepted application's one-to-one `Agreement` in a transaction with generated `final_text` (using an active template if present, otherwise a built-in agreement layout) and returns `{"message", "agreement_id"}`. Duplicate agreements and invalid dates/price are rejected with `400`.

## Documents — `/api/document/`

Source: `documents/views/user_views.py`, `documents/views/admin_views.py`, `documents/urls.py`.

Document types: `id_proof`, `address_proof`, `certificate`, `other`.

### `GET /api/document/my/`

- **Purpose:** List the caller's uploaded documents.
- **Auth:** Auth.
- **Success response:** `200 {"count", "documents": [{"document_id", "document_type", "document_type_label", "file_url", "status", "uploaded_at", "rejection_reason"}]}`, newest first.

### `POST /api/document/upload/`

- **Purpose:** Upload one identity/certification document to Cloudinary.
- **Auth:** Auth.
- **Content type:** `multipart/form-data` (`MultiPartParser`, `FormParser`).
- **Request fields:** `document_type` (required, valid choice), `file` (required uploaded file).
- **Validation:** `document_type` must be a valid choice; `file` is required; file size must be ≤ 10 MB; content type must be `application/pdf`, `image/jpeg`, or `image/png`. A user may have only one document per type; a second upload of the same type is rejected before calling Cloudinary.
- **Behavior:** Uploads to Cloudinary folder `documents`, resource type `raw`; creates a `Document` with status `pending` and `file_url` set to the secure URL.
- **Success response:** `201`

```json
{
  "success": true,
  "message": "Document uploaded successfully",
  "document": {
    "document_id": "<uuid>",
    "document_type": "id_proof",
    "file_url": "<cloudinary secure url>",
    "status": "pending"
  }
}
```

- **Errors:** `400 {"error": "document_type is required" | "Invalid document_type" | "file is required" | "File must be 10 MB or smaller" | "Only PDF, JPG, and PNG files are supported" | "You already uploaded this document type. Re-upload it instead."}`; `401` unauthenticated; `500 {"error": "<exception text>"}` for Cloudinary/storage errors.
- **Notes:** No image-quality (blur/brightness/contrast) validation is applied; the OpenCV helpers remain unused.

### `PUT /api/document/reupload/`

- **Purpose:** Replace an existing document of the same type.
- **Auth:** Auth.
- **Content type:** `multipart/form-data`.
- **Request fields:** `document_type`, `file` (same size/type validation as upload).
- **Behavior:** Finds the caller's existing document of that type; deletes the old Cloudinary object if a public ID can be extracted; uploads the new file; resets status to `pending`, clears `reviewed_at`, `reviewed_by`, `rejection_reason`.
- **Success response:** `200` with the same document wrapper shape as upload and message `Document reuploaded successfully`.
- **Errors:** `400` for missing/invalid fields; `404 {"error": "Document does not exist. Upload first."}`; `500` for Cloudinary/storage errors.

### `DELETE /api/document/delete/<uuid:document_id>/`

- **Purpose:** Delete one of the caller's documents.
- **Auth:** Auth. Scoped to `document_id` and `user=request.user`.
- **Success response:** `200 {"success": true, "message": "Document deleted successfully"}`.
- **Errors:** `404 {"error": "Document not found"}` if not found or owned by another user; `500` if Cloudinary deletion fails.

### `GET /api/document/admin/documents/pending/`

- **Purpose:** List pending documents for admin review.
- **Auth:** `IsAuthenticated` + `documents.permissions.IsAdminUserOnly`, which now requires the `admin` role for every request method.
- **Query parameters:** None.
- **Success response:** `200`

```json
{
  "count": 1,
  "documents": [
    {
      "document": {
        "id": "<uuid>",
        "type": {"value": "id_proof", "label": "ID Proof"},
        "file_url": "<url>",
        "status": "pending",
        "uploaded_at": "<datetime>"
      },
      "user": {
        "id": 1,
        "name": "...",
        "email": "...",
        "phone": "...",
        "role": "caretaker",
        "account_status": "pending",
        "is_verified": false,
        "joined_at": "<datetime>"
      },
      "review": {
        "reviewed_at": null,
        "reviewed_by": null,
        "rejection_reason": null
      },
      "actions": {"can_approve": true, "can_reject": true, "can_view": true}
    }
  ]
}
```

### `PATCH /api/document/admin/documents/<str:document_id>/verify/`

- **Purpose:** Set a document's review status.
- **Auth:** Admin (authenticated + role `admin`; local documents cookie authenticator).
- **Request body:** `{"status": "approved" | "rejected", "rejection_reason": "optional text"}`. `rejection_reason` is stored only for rejected documents.
- **Success response:** `200 {"success": true, "document_id": "<uuid>", "status": "approved" | "rejected"}`.
- **Errors:** `400 {"error": "Invalid status. Use 'approved' or 'rejected'"}`; `404` for unknown document.
- **Notes:** The view stores `status`, `reviewed_at`, `reviewed_by`, and `rejection_reason`. It also ensures a `UserProfile` exists. Approving a document sets `User.is_verified=True` and `UserProfile.verification_status="verified"`. Rejecting sets both to unverified/rejected only when the user has no other approved document.

## Caretaker profiles - mounted under `/api/`

Source: `caretakers/views.py`, `caretakers/serializers.py`, `caretakers/urls.py`.

Profile payload shape used by these endpoints (`null` when no profile exists):

```json
{
  "experience_years": 3,
  "certifications": "First aid, elderly care",
  "bio": "...",
  "hourly_rate": "500.00",
  "avg_rating": 0.0,
  "rating_count": 0,
  "verification_status": "pending",
  "location": { "address": "Kathmandu", "latitude": 27.7172, "longitude": 85.324 }
}
```

`location` is `null` until the user sets one through `/api/location/set/`.

### `PUT /api/profile/update/`

- **Purpose:** Partially update the caller's `UserProfile`; creates the profile with `hourly_rate=0` if it does not exist.
- **Auth:** Auth (local caretaker cookie authenticator).
- **Request body (all optional for partial update):** `experience_years` (integer ≥ 0), `certifications` (string or null), `bio` (string or null, max 1000 characters), `hourly_rate` (decimal ≥ 0). `verification_status` is read-only.
- **Success response:** `200 {"message": "Profile updated successfully", "profile": <profile payload>}`.
- **Errors:** `400` serializer field errors.

### `GET /api/profile/me/`

- **Purpose:** Return the caller's account summary and profile data.
- **Auth:** Auth.
- **Response shape:** `200 {"user_id", "name", "email", "phone", "role", "status", "is_verified", "profile": <profile payload or null>}`.

### `GET /api/profile/<int:user_id>/`

- **Purpose:** Return a user's public detail profile for the shared user detail page.
- **Auth:** Auth.
- **Response shape:** `200 {"user_id", "name", "role", "joined_at", "is_own_profile", "email", "phone", "profile": <profile payload or null>, "location": null | {"address", "latitude", "longitude"}, "stats": {...}}`.
- **Visibility:** `email` and `phone` are returned only to the same user or an admin; otherwise both are `null`. `location` is the user's saved `location.Location` (or the profile location fallback).
- **Role-specific stats:** Careseekers receive `vacancies_posted`, `open_vacancies`, `applications_received`; caretakers receive `applications_submitted`, `applications_accepted`; admins receive `{}`.
- **Errors:** `404 {"error": "User not found"}`.

### `GET /api/admin/users/profiles/`

- **Purpose:** List all users and profile summaries for admins, newest accounts first.
- **Auth:** Admin (authenticated + role `admin`).
- **Response shape:** `200 {"count", "total", "users": [{"user_id", "name", "email", "role", "phone", "status", "is_verified", "is_active", "joined_at", "profile": <profile payload or null>}]}`.

### `GET /api/admin/users/profile/<int:user_id>/`

- **Purpose:** Admin view of one user's full details.
- **Auth:** Admin.
- **Success response shape:** `200 {"message": "User profile fetched successfully", "data": {"user": {"id", "name", "email", "phone", "role", "status", "is_verified", "is_active", "joined_at"}, "profile": <profile payload or null>}}`.
- **Errors:** `404 {"error": "User not found"}`.

## Location — `/api/location/`

Source: `location/views.py`, `location/geocoding.py`, `location/serializers.py`, `location/urls.py`.

### `GET /api/location/resolve/`

- **Purpose:** Reverse-geocode latitude/longitude into a readable area/city/address using OpenStreetMap Nominatim via the server.
- **Auth:** Auth.
- **Query parameters:** `latitude` (required, −90 to 90), `longitude` (required, −180 to 180).
- **Success response:** `200 {"latitude", "longitude", "address", "area", "city", "district", "state", "display_name"}`. `address` is a concise join of area/city/district/state or the provider display name.
- **Errors:** `400 {"error": "..."}` for invalid or out-of-range coordinates; `502 {"error": "Address lookup service is unavailable." | "No address was found for these coordinates."}` when the provider fails or finds nothing.
- **Runtime behaviour:** provider URL and User-Agent are configurable through `GEOCODING_API_URL` and `GEOCODING_USER_AGENT`. Requests time out after 6 seconds.

### `POST /api/location/set/`

- **Purpose:** Create or update the caller's single location.
- **Auth:** Auth.
- **Request body:** `latitude` (number, required), `longitude` (number, required), `address` (string, optional; may be blank). No range validation beyond DRF float field parsing.
- **Behavior:** Validates request data with `LocationSerializer` first. If `address` is missing or blank, the server attempts reverse geocoding and fills it automatically; if resolution fails, the coordinates are still saved. Then `update_or_create` runs for the authenticated user's single location. For caretakers it also ensures a `UserProfile` exists and links `UserProfile.location` to the saved location. Both create and update return the same `200` response.
- **Success response:** `200 {"latitude", "longitude", "address"}` (`LocationSerializer` fields).
- **Errors:** `400` serializer validation errors. No standalone GET endpoint exists; the saved location is returned inside profile responses.

## Search — `/api/search/`

Source: `search/views.py`, `search/filters.py`, `search/serializers.py`, `search/urls.py`.

### `GET /api/search/caretakers/`

- **Purpose (intended):** Find caretaker profiles by distance, rate, rating, and availability.
- **Auth:** Auth.
- **Query parameters:**

| Parameter | Type | Default | Filter |
|---|---|---|---|
| `radius` | float (km) | `20` | Maximum Haversine distance from requester location |
| `min_rate` | decimal | none | `UserProfile.hourly_rate >= min_rate` |
| `max_rate` | decimal | none | `UserProfile.hourly_rate <= max_rate` |
| `min_rating` | decimal | none | Intended rating threshold; code filters non-existent `rating` field |
| `day` | string | current day name lowercased | Availability day |
| `time` | `HH:MM` | none | Availability start ≤ time ≤ end |

- **Success response (intended):** `200` array of objects with `caretaker_id`, `name`, `rating`, `hourly_rate`, `distance_km`, `address`, sorted by distance ascending.
- **Known errors:** `400 {"error": "Please set your location first"}` if the requester has no location; invalid numeric/time inputs raise uncaught conversion errors.
- **Current status:** **Broken.** Filters may reference `rating` (missing on `UserProfile`), and result construction reads `caretaker.caretaker_id` and `caretaker.rating` (both absent). The serializer also requires those fields.

## Disputes — `/api/disputes/`

Source: `disputes/models.py`, `disputes/serializers.py`, `disputes/views.py`, `disputes/urls.py`. DRF endpoints using the global cookie JWT authentication. There is no hard-delete endpoint; reporters can withdraw open disputes and admins resolve or close them.

Dispute fields include `dispute_id`, `agreement`, `opened_by`, `category` (`payment`, `care_quality`, `safety`, `schedule`, `conduct`, `other`), `priority` (`low`, `medium`, `high`), `issue_description`, `status` (`open`, `under_review`, `resolved`, `closed`), `resolution`, `resolved_by`, `resolved_at`, `created_at`, `updated_at`, plus read-only vacancy/party/opener labels.

### `GET /api/disputes/`

- **Access:** Auth. Participants see disputes on agreements they belong to; admins see all.
- **Filters:** optional query params `status`, `category`, `priority`, `agreement` (agreement UUID).
- **Response:** `200` array newest first.

### `POST /api/disputes/`

- **Access:** Auth; must be the careseeker or caretaker on the agreement.
- **Body:** `agreement_id` (UUID), `category`, `priority`, `issue_description` (10–3000 characters after trimming).
- **Rules:** Only one active (`open` or `under_review`) dispute per agreement per reporter. The agreement must be `active`, `completion_requested`, `completed`, or `terminated`; pending agreements cannot be disputed. Creating a dispute writes a `Notification` for each admin.
- **Responses:** `201` dispute; `400` validation or duplicate active dispute; `403` not an agreement participant; `404` unknown agreement.

### `GET /api/disputes/<dispute_id>/`

- **Access:** Agreement participant or admin.
- **Responses:** `200` dispute; `403` forbidden; `404` not found.

### `PATCH /api/disputes/<dispute_id>/`

- **Access:** The reporter (`opened_by`) only, and only while status is `open`.
- **Body:** optional `category`, `priority`, `issue_description` (10–3000 characters).
- **Responses:** `200` updated dispute; `400` not editable; `403` not reporter.

### `POST /api/disputes/<dispute_id>/withdraw/`

- **Access:** Reporter only, status `open`.
- **Behaviour:** Sets status `closed`, resolution `Withdrawn by reporter.`, and records resolver/timestamp.
- **Responses:** `200` updated dispute; `400` not open; `403` not reporter.

### `PATCH /api/disputes/<dispute_id>/admin/`

- **Access:** Admin (`role == "admin"` or `is_staff`).
- **Body:** `status` (`under_review`, `resolved`, `closed`), optional `resolution` (required for `resolved`/`closed`).
- **Rules:** Finalised disputes (`resolved`/`closed`) cannot be changed; an `open` dispute can move to `under_review`, `resolved`, or `closed`; `under_review` can move to `resolved` or `closed`. Resolving/closing records `resolved_by`, `resolved_at`, and an `AdminActionLog` entry (`action_type="dispute_resolve"`).
- **Responses:** `200` updated dispute; `400` invalid transition or missing resolution; `403` not admin.

## Unmounted review endpoints

`reviews/urls.py` defines the following under a would-be `/api/reviews/` prefix, but the root `include('reviews.urls')` is commented out. They are **not reachable**. The code also has source-level model/service mismatches documented in [Business logic](business-logic.md#7-review-rules-implemented-in-code-not-exposed).

| Method and path (if mounted) | View | Access | Current issues |
|---|---|---|---|
| `POST /api/reviews/reviews/` | `ReviewCreateAPIView` | Auth | Eligibility service queries missing `Agreement.status`, `application__vacancy`, `completed_at` |
| `PUT /api/reviews/reviews/<int:pk>/update` (no trailing slash) | `ReviewUpdateAPIView` | Auth + reviewer/admin | 24-hour edit window; service issues on rating update |
| `DELETE /api/reviews/reviews/<int:pk>/delete/` | `ReviewDeleteAPIView` | Auth + reviewer/admin | Rating update may fail if profile missing |
| `GET /api/reviews/reviews/user/<int:user_id>/` | `ReviewListAPIView` | Auth | Returns visible reviews to non-admin, all to admin |
| `GET /api/reviews/reviews/<int:pk>/` | `ReviewDetailAPIView` | Auth | Hidden review returns `403` to non-admin |
| `POST` (no URL configured) | `ReviewVisibilityUpdateAPIView` | Admin (`IsAdminUser`) | View exists but is not added to `reviews/urls.py` |

## Endpoints that do not exist

There are no mounted endpoints for:

- Care requests (`accounts.CareRequest`)
- Availability management
- Payments or escrow
- Notifications
- Messages/chat
- Agreement listing, completion, or termination
- Manual user suspension/role-management endpoints (verification status is changed indirectly by document approval/rejection)
- Token refresh

Any frontend feature that implies these must be treated as planned or missing, not as a documented API capability.

## OpenAPI schema and interactive docs

- OpenAPI schema: `GET /api/schema/`
- Swagger UI: `GET /api/schema/swagger-ui/`
- ReDoc: `GET /api/schema/redoc/`

Configuration lives in `SPECTACULAR_SETTINGS` in `djangoserver/settings.py` using `drf-spectacular`. Cookie JWT authentication is documented as the `cookieAuth` (`access_token` cookie) security scheme. Views without serializer metadata are documented as free-form objects via `accounts.schema.AashryaAutoSchema`; annotate specific endpoints with `@extend_schema` to provide richer request/response definitions.

Validate and export the schema locally:

```bash
python manage.py spectacular --file schema.yml --validate
```

CI runs the same validation step on every push/PR.
