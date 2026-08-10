import { createContext, useContext, useEffect, useState, ReactNode } from "react";
import axios from "axios";
import { api, setAccessToken } from "@/lib/api";
import type { UserDto } from "@/types";

interface AuthState {
  user: UserDto | null;
  loading: boolean;
  organizationName: string | null;
  login: (email: string, password: string) => Promise<void>;
  logout: () => Promise<void>;
  refreshMe: () => Promise<void>;
}

const AuthContext = createContext<AuthState | undefined>(undefined);

export function AuthProvider({ children }: { children: ReactNode }) {
  const [user, setUser] = useState<UserDto | null>(null);
  const [organizationName, setOrganizationName] = useState<string | null>(null);
  const [loading, setLoading] = useState(true);

  const refreshMe = async () => {
    try {
      const r = await api.get<UserDto>("/users/me");
      setUser(r.data);
    } catch {
      setUser(null);
    }
  };

  const bootstrap = async () => {
    try {
      // 1. If a recent registration wrote a bootstrap token, use it directly.
      const bootstrapRaw = localStorage.getItem("maintix-bootstrap");
      if (bootstrapRaw) {
        const b = JSON.parse(bootstrapRaw);
        if (b?.accessToken) {
          setAccessToken(b.accessToken);
          if (b.user) setUser(b.user);
          if (b.organization?.name) setOrganizationName(b.organization.name);
          localStorage.removeItem("maintix-bootstrap");
          setLoading(false);
          return;
        }
      }
      // 2. Standard refresh-cookie flow.
      const r = await axios.post("/api/auth/refresh", {}, { withCredentials: true });
      const tok = r.data?.accessToken;
      if (tok) {
        setAccessToken(tok);
        await refreshMe();
        // Also fetch current organization
        try {
          const o = (await api.get("/organizations/current")).data;
          if (o?.name) setOrganizationName(o.name);
        } catch { /* ignore */ }
      }
    } catch { /* not logged in */ }
    setLoading(false);
  };

  useEffect(() => { bootstrap(); }, []);

  const login = async (email: string, password: string) => {
    const r = await api.post("/auth/login", { email, password }, { withCredentials: true });
    setAccessToken(r.data.accessToken);
    setUser(r.data.user);
  };

  const logout = async () => {
    try { await api.post("/auth/logout"); } catch { /* ignore */ }
    setAccessToken(null);
    setUser(null);
  };

  return (
    <AuthContext.Provider value={{ user, loading, organizationName, login, logout, refreshMe }}>
      {children}
    </AuthContext.Provider>
  );
}

export function useAuth() {
  const ctx = useContext(AuthContext);
  if (!ctx) throw new Error("useAuth must be used inside AuthProvider");
  return ctx;
}