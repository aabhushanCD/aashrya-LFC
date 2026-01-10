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

const authService = {
  signin,
  signup,
};

export default authService;
