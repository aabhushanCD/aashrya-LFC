import { useState } from "react";
import authService from "../services/authService";
import { AuthContext } from "../context/AuthContext";

// const AuthContext = createContext(null);

export const AuthContextProvider = ({ children }) => {
  const [currentUser, setCurrentUser] = useState(() => {
    const user = localStorage.getItem("currentUser");
    return user ? JSON.parse(user) : null;
  });

  const login = async (phone, password) => {
    const res = await authService.signin(phone, password);
    setCurrentUser(res.user);
    localStorage.setItem("currentUser", JSON.stringify(res.user));
    return res.data;
  };

  const signup = async (phone, name, email, password, role = "caretaker") => {
    const data = await authService.signup(phone, name, email, password, role);
    setCurrentUser(data.user);
    localStorage.setItem("currentUser", JSON.stringify(data.user));
    return data;
  };

  const logout = async () => {
    const data = await authService.logout();
    console.log(data);
    setCurrentUser(null);
    localStorage.removeItem("currentUser");
  };

  const me = async () => {
    try {
      // Optional: call backend /me endpoint
      const res = await authService.me(); // if you have a me function
      setCurrentUser(res.user);
      localStorage.setItem("currentUser", JSON.stringify(res.user));
      return res;
    } catch (err) {
      setCurrentUser(null);
      localStorage.removeItem("currentUser");
      console.error(err);
      return null;
    }
  };

  return (
    <AuthContext.Provider value={{ currentUser, login, signup, logout, me }}>
      {children}
    </AuthContext.Provider>
  );
};

// export const useAuth = () => useContext(AuthContext);
