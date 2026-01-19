const API_BASE = "http://localhost:8000/api/";

export const API_PATHS = {
  AUTH: {
    REGISTER: `${API_BASE}auth/register/`,
    LOGIN: `${API_BASE}auth/login/`,
    LOGOUT: `${API_BASE}auth/logout/`,
    ME: `${API_BASE}auth/authme/`,
  },
};

export default API_PATHS;
