import React, { createContext, useContext, useEffect, useState } from "react";
import { apiRequest, getStoredAuth, setStoredAuth, type AuthTokens } from "@/lib/api";

interface AuthContextValue {
  user: AuthTokens | null;
  isAuthenticated: boolean;
  login: (email: string, password: string) => Promise<void>;
  register: (email: string, password: string, fullName: string) => Promise<void>;
  logout: () => void;
}

const AuthContext = createContext<AuthContextValue | undefined>(undefined);

export const AuthProvider: React.FC<{ children: React.ReactNode }> = ({ children }) => {
  const [user, setUser] = useState<AuthTokens | null>(() => getStoredAuth());

  useEffect(() => {
    const onStorage = () => setUser(getStoredAuth());
    window.addEventListener("storage", onStorage);
    return () => window.removeEventListener("storage", onStorage);
  }, []);

  const login = async (email: string, password: string) => {
    const tokens = await apiRequest<AuthTokens>("/auth/login", {
      method: "POST",
      body: JSON.stringify({ email, password }),
    });
    setStoredAuth(tokens);
    setUser(tokens);
  };

  const register = async (email: string, password: string, fullName: string) => {
    const tokens = await apiRequest<AuthTokens>("/auth/register", {
      method: "POST",
      body: JSON.stringify({ email, password, full_name: fullName }),
    });
    setStoredAuth(tokens);
    setUser(tokens);
  };

  const logout = () => {
    setStoredAuth(null);
    setUser(null);
  };

  return (
    <AuthContext.Provider value={{ user, isAuthenticated: Boolean(user?.access_token), login, register, logout }}>
      {children}
    </AuthContext.Provider>
  );
};

export function useAuth(): AuthContextValue {
  const ctx = useContext(AuthContext);
  if (!ctx) {
    throw new Error("useAuth must be used within AuthProvider");
  }
  return ctx;
}
