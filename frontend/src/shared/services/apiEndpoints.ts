const configuredBase = import.meta.env.VITE_API_BASE_URL || "http://localhost:8000/api/";
export const API_BASE = configuredBase.endsWith("/") ? configuredBase : `${configuredBase}/`;

export const API_PATHS = {
  AUTH: {
    REGISTER: "auth/register/",
    LOGIN: "auth/login/",
    LOGOUT: "auth/logout/",
    ME: "auth/authme/",
  },
  VACANCIES: "vacancy/vacancies/",
  APPLICATIONS: {
    APPLY: "application/apply/",
    MINE: "application/my-applications/",
    FOR_MY_VACANCIES: "application/vacancy-applications/",
  },
  PROFILE: {
    ME: "profile/me/",
    UPDATE: "profile/update/",
  },
  AGREEMENTS: "agreement/",
  DISPUTES: "disputes/",
  LOCATION: {
    SET: "location/set/",
    RESOLVE: "location/resolve/",
  },
  DOCUMENTS: {
    MINE: "document/my/",
    UPLOAD: "document/upload/",
    REUPLOAD: "document/reupload/",
    DELETE: "document/delete/",
  },
  ADMIN: {
    USERS: "admin/users/profiles/",
    USER: "admin/users/profile/",
    PENDING_DOCUMENTS: "document/admin/documents/pending/",
    VERIFY_DOCUMENT: "document/admin/documents/",
  },
} as const;

export default API_PATHS;
