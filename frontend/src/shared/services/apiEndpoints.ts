const configuredBase = import.meta.env.VITE_API_BASE_URL || "http://localhost:8000/api/";
export const API_BASE = configuredBase.endsWith("/") ? configuredBase : `${configuredBase}/`;

export const API_PATHS = {
  AUTH: {
    REGISTER: "auth/register/",
    LOGIN: "auth/login/",
    LOGOUT: "auth/logout/",
    REFRESH: "auth/refresh/",
    ME: "auth/authme/",
    VERIFY_EMAIL: "auth/verify-email/",
    RESEND_VERIFICATION: "auth/resend-verification/",
    PASSWORD_RESET: "auth/password-reset/",
    PASSWORD_RESET_CONFIRM: "auth/password-reset/confirm/",
    CHANGE_PASSWORD: "auth/change-password/",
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
    AVATAR: "profile/avatar/",
    AVAILABILITY: "profile/availability/",
  },
  SEARCH: {
    CARETAKERS: "search/caretakers/",
  },
  AGREEMENTS: "agreement/",
  DISPUTES: "disputes/",
  REVIEWS: {
    BASE: "reviews/",
    MINE: "reviews/mine/",
  },
  NOTIFICATIONS: {
    BASE: "notifications/",
    UNREAD_COUNT: "notifications/unread-count/",
    READ_ALL: "notifications/read-all/",
  },
  MESSAGES: {
    AGREEMENT: "messages/agreement/",
  },
  PAYMENTS: {
    BASE: "payments/",
    GATEWAYS: "payments/gateways/",
    INITIATE: "payments/initiate/",
    AGREEMENT: "payments/agreement/",
    EARNINGS: "payments/earnings/",
    PAYOUTS: "payments/payouts/",
    ADMIN_OVERVIEW: "payments/admin/overview/",
    ADMIN_PAYOUTS: "payments/admin/payouts/",
  },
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
    TEMPLATES: "agreement/templates/",
    PENDING_DOCUMENTS: "document/admin/documents/pending/",
    VERIFY_DOCUMENT: "document/admin/documents/",
  },
} as const;

export default API_PATHS;
