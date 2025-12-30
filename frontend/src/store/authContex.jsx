import { createContext, useContext, useState } from "react";

export const AuthContext = createContext(null);

export const AuthContextProvider = ({ children }) => {
  const [currentUser, setCurrentUser] = useState(() => {
    const user = localStorage.getItem("currentUser");
    return user ? JSON.parse(user) : null;
  });

  const login = async (userData) => {};
  const signup = async (userData) => {};
  const logout = async (userData) => {};
  const me = async () => {
    return currentUser;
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
