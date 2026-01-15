import axiosInstance from "../utils/axiosInstance";
import { API_PATHS } from "../utils/apiPaths";

const signin = async (phone, password) => {
  try {
    const response = await axiosInstance.post(
      API_PATHS.AUTH.SIGNIN,
      phone,
      password
    );
    return response.data;
  } catch (error) {
    throw error.response?.data || { message: "An unknown error occured" };
  }
};

const signup = async (phone, name, email, password, role) => {
  try {
    const response = await axiosInstance.post(API_PATHS.AUTH.SIGNUP, {
      phone,
      name,
      email,
      password,
      role,
    });
    return response.data;
  } catch (error) {
    throw error.response?.data || { message: "An unknown error occured" };
  }
};

const logout = async () => {
  try {
    const response = await axiosInstance.post(API_PATHS.AUTH.LOGOUT);
    console.log(response);
  } catch (error) {
    console.error(error);
  }
};

const authService = {
  signin,
  signup,
  logout,
};

export default authService;
