
import { createContext, useContext, useState } from "react";
import axiosInstance from "../utils/axiosInstance";

export const AuthContext = createContext(null);

export const AuthContextProvider = ({ children }) => {
  const [currentUser, setCurrentUser] = useState(() => {
    const user = localStorage.getItem("currentUser");
    return user ? JSON.parse(user) : null;
  });

  const login = async (data) => {
    const res = await axiosInstance.post("/auth/login", data);
    setCurrentUser(res.data.user);
    localStorage.setItem("currentUser", JSON.stringify(res.data.user));

    return res.data;
  };

  const signup = async (data) => {
    const res = await axiosInstance.post("/auth/register", data);
    setCurrentUser(res.data.user);
    localStorage.setItem("currentUser", JSON.stringify(res.data.user));

    return res.data;
  };

  const logout = async () => {
    await axiosInstance.post("/auth/logout");
    setCurrentUser(null);
    localStorage.removeItem("currentUser");
  };
  const me = async () => {
    try {
      const res = await axiosInstance.get("/auth/me");
      setCurrentUser(res.data);
      localStorage.setItem("currentUser", JSON.stringify(res.data));
      return res.data;
    } catch (err) {
      setCurrentUser(null);
      localStorage.removeItem("currentUser");
      return null;
    }
  };
  return (
    <>
      <AuthContext.Provider value={{ currentUser, login, signup, logout, me }}>
        {children}
      </AuthContext.Provider>
    </>
  );
};

export const useAuth = () => {
  return useContext(AuthContext);
};
