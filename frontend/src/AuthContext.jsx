import React, { createContext, useCallback, useContext, useState } from 'react';
const AuthContext = createContext(null);
const empty = { customer: null, token: null, role: null };

export function AuthProvider({ children }) {
  const [auth, setAuth] = useState(() => {
    try {
      return JSON.parse(sessionStorage.getItem('swiftparcel-auth')) ?? empty;
    } catch {
      return empty;
    }
  });
  function login(session) {
    sessionStorage.setItem('swiftparcel-auth', JSON.stringify(session));
    setAuth(session);
  }
  const logout = useCallback(() => {
    sessionStorage.removeItem('swiftparcel-auth');
    setAuth(empty);
  }, []);
  return <AuthContext.Provider value={{ ...auth, login, logout }}>{children}</AuthContext.Provider>;
}
export const useAuth = () => useContext(AuthContext);
