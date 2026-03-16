import React, { createContext, useContext } from 'react';

const AuthContext = createContext({ user: { role: 'Admin' } });

export const useAuth = () => useContext(AuthContext);

export const AuthProvider = ({ children }) => {
  return (
    <AuthContext.Provider value={{ user: { role: 'Admin' } }}>
      {children}
    </AuthContext.Provider>
  );
};