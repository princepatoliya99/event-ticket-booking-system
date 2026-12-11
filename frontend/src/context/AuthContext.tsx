import { createContext, useContext, useState, useEffect, ReactNode } from "react";
import type { PublicUser } from "../types/auth";
interface AuthState { user: PublicUser | null; token: string | null; login: (token: string, user: PublicUser) => void; logout: (msg?: string) => void; }
const Ctx = createContext<AuthState>({ user: null, token: null, login: () => {}, logout: () => {} });
export const useAuth = () => useContext(Ctx);
export function AuthProvider({ children }: { children: ReactNode }) {
  const [user, setUser] = useState<PublicUser | null>(() => {
    try { return JSON.parse(localStorage.getItem("user") || "null"); } catch { return null; }
  });
  const [token, setToken] = useState<string | null>(() => localStorage.getItem("token"));
  useEffect(() => {
    const onLogout = () => { setUser(null); setToken(null); };
    window.addEventListener("auth:logout", onLogout);
    return () => window.removeEventListener("auth:logout", onLogout);
  }, []);
  const login = (t: string, u: PublicUser) => {
    localStorage.setItem("token", t); localStorage.setItem("user", JSON.stringify(u));
    setToken(t); setUser(u);
  };
  const logout = () => {
    localStorage.removeItem("token"); localStorage.removeItem("user");
    setToken(null); setUser(null);
  };
  return <Ctx.Provider value={{ user, token, login, logout }}>{children}</Ctx.Provider>;
}
